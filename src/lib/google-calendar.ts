import { createClient } from '@/lib/supabase/server'
import type { GoogleToken, CalendarioEvento } from '@/lib/types'

const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const API_BASE = 'https://www.googleapis.com/calendar/v3'

type RawGoogleEvent = {
  id: string
  summary?: string | null
  description?: string | null
  status?: string
  start?: { dateTime?: string; date?: string }
  end?: { dateTime?: string; date?: string }
  colorId?: string | null
}

interface ServiceCtx {
  token: GoogleToken
  /** Devolver el refresh token y guardarlo de nuevo en BD si cambia. */
  saveToken: (t: GoogleToken) => Promise<void>
}

/** Obtener un access_token válido, refrescándolo si expiró. */
async function ensureAccessToken(
  client: Awaited<ReturnType<typeof createClient>>,
  token: GoogleToken
): Promise<{ accessToken: string; token: GoogleToken }> {
  const now = Date.now()
  const expires = token.expires_at ? new Date(token.expires_at).getTime() : 0

  if (token.access_token && expires - now > 60_000) {
    return { accessToken: token.access_token, token }
  }

  const clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID || process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CALENDAR_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId!,
      client_secret: clientSecret!,
      refresh_token: token.refresh_token,
      grant_type: 'refresh_token',
    }),
  })
  const data = await res.json()
  if (!data.access_token) {
    throw new Error('google_refresh_failed')
  }

  const updated: GoogleToken = {
    ...token,
    access_token: data.access_token,
    expires_at: new Date(Date.now() + (data.expires_in ?? 3600) * 1000).toISOString(),
    scope: data.scope ?? token.scope,
  }
  await client.from('google_tokens').update({ access_token: updated.access_token, expires_at: updated.expires_at })
  return { accessToken: data.access_token, token: updated }
}

export async function getGoogleTokenForUser(): Promise<ServiceCtx | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: token } = await supabase
    .from('google_tokens')
    .select('*')
    .eq('owner_id', user.id)
    .maybeSingle()

  if (!token) return null

  const ctx: ServiceCtx = {
    token,
    saveToken: async (t) => {
      await supabase.from('google_tokens').update({
        access_token: t.access_token,
        expires_at: t.expires_at,
        scope: t.scope,
      })
    },
  }
  return ctx
}

async function api(
  method: string,
  path: string,
  accessToken: string,
  body?: unknown
): Promise<{ ok: boolean; status: number; data: unknown }> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => null)
  return { ok: res.ok, status: res.status, data }
}

/** Traer todos los eventos desde una fecha de referencia hasta el futuro. */
async function listEvents(client: Awaited<ReturnType<typeof createClient>>, ctx: ServiceCtx, fromIso: string) {
  const { accessToken } = await ensureAccessToken(client, ctx.token)
  const params = new URLSearchParams({
    maxResults: '500',
    singleEvents: 'true',
    orderBy: 'startTime',
    timeMin: fromIso,
  })
  const res = await api('GET', `/calendars/primary/events?${params.toString()}`, accessToken)
  if (!res.ok) throw new Error(`google_list_failed:${res.status}`)
  const items = (res.data as { items?: RawGoogleEvent[] })?.items ?? []
  return items
}

/** Mapear un evento de Google al shape local (sin id primario). */
function toLocalEvent(
  ev: RawGoogleEvent
): Pick<CalendarioEvento, 'titulo' | 'descripcion' | 'fecha_inicio' | 'fecha_fin' | 'todo_dia' | 'google_event_id' | 'color'> {
  const start = ev.start?.dateTime ?? ev.start?.date
  const end = ev.end?.dateTime ?? ev.end?.date
  return {
    titulo: ev.summary?.trim() || 'Evento sin título',
    descripcion: ev.description?.trim() || null,
    fecha_inicio: start ? new Date(start).toISOString() : new Date().toISOString(),
    fecha_fin: end ? new Date(end).toISOString() : new Date().toISOString(),
    todo_dia: !!ev.start?.date && !ev.start?.dateTime,
    google_event_id: ev.id,
    color: ev.colorId ? `#${ev.colorId}` : null,
  }
}

/**
 * Sincroniza en sentido Google → Metrik.
 * Crea eventos de Google que falten y actualiza los que ya existen (vía google_event_id).
 * Devuelve cuántos se crearon/actualizaron.
 */
export async function syncFromGoogle(client: Awaited<ReturnType<typeof createClient>>, ctx: ServiceCtx, ownerId: string) {
  const sixMonthsAgo = new Date(Date.now() - 180 * 24 * 3600_000).toISOString()
  const items = await listEvents(client, ctx, sixMonthsAgo)

  const { data: existing } = await client
    .from('calendario_eventos')
    .select('id, google_event_id, titulo, fecha_inicio, fecha_fin')
    .eq('owner_id', ownerId)
    .not('google_event_id', 'is', null)

  const byGoogleId = new Map<string, CalendarioEvento>()
  for (const e of existing ?? []) {
    if (e.google_event_id) byGoogleId.set(e.google_event_id, e as CalendarioEvento)
  }

  let created = 0
  let updated = 0

  for (const ev of items) {
    const local = toLocalEvent(ev)
    const match = byGoogleId.get(ev.id)
    if (!match) {
      await client.from('calendario_eventos').insert({ ...local, owner_id: ownerId })
      created++
    } else {
      const changed =
        match.titulo !== local.titulo ||
        new Date(match.fecha_inicio).toISOString() !== local.fecha_inicio ||
        new Date(match.fecha_fin).toISOString() !== local.fecha_fin
      if (changed) {
        await client.from('calendario_eventos').update({ titulo: local.titulo, fecha_inicio: local.fecha_inicio, fecha_fin: local.fecha_fin })
          .eq('id', match.id)
          .eq('owner_id', ownerId)
        updated++
      }
    }
  }

  return { created, updated }
}

/**
 * Sincroniza en sentido Metrik → Google.
 * Crea en Google los eventos sin google_event_id y actualiza los modificados.
 */
export async function syncToGoogle(client: Awaited<ReturnType<typeof createClient>>, ctx: ServiceCtx, ownerId: string) {
  const { accessToken } = await ensureAccessToken(client, ctx.token)

  const { data: localEvents } = await client
    .from('calendario_eventos')
    .select('*')
    .eq('owner_id', ownerId)

  let created = 0
  let updated = 0

  for (const ev of localEvents ?? []) {
    const eventBody = {
      summary: ev.titulo,
      description: ev.descripcion ?? undefined,
      start: ev.todo_dia
        ? { date: ev.fecha_inicio.slice(0, 10) }
        : { dateTime: new Date(ev.fecha_inicio).toISOString() },
      end: ev.todo_dia
        ? { date: ev.fecha_fin.slice(0, 10) }
        : { dateTime: new Date(ev.fecha_fin).toISOString() },
    }

    if (!ev.google_event_id) {
      const res = await api('POST', '/calendars/primary/events', accessToken, eventBody)
      if (res.ok) {
        const gid = (res.data as { id?: string })?.id
        if (gid) {
          await client.from('calendario_eventos').update({ google_event_id: gid }).eq('id', ev.id).eq('owner_id', ownerId)
          created++
        }
      }
    } else {
      const res = await api('PATCH', `/calendars/primary/events/${ev.google_event_id}`, accessToken, eventBody)
      if (res.ok) updated++
    }
  }

  return { created, updated }
}

/** Borrar de Google un evento específico (usado en el borrado local). */
export async function deleteFromGoogle(client: Awaited<ReturnType<typeof createClient>>, token: GoogleToken, googleEventId: string) {
  const { accessToken } = await ensureAccessToken(client, token)
  const res = await api('DELETE', `/calendars/primary/events/${encodeURIComponent(googleEventId)}`, accessToken)
  return res
}

/** Subir (crear o actualizar) un evento individual a Google y devolver su google_event_id. */
export async function upsertEventToGoogle(
  client: Awaited<ReturnType<typeof createClient>>,
  token: GoogleToken,
  ev: {
    titulo: string
    descripcion: string | null
    fecha_inicio: string
    fecha_fin: string
    todo_dia: boolean
  },
  googleEventId?: string | null
): Promise<{ google_event_id?: string | null }> {
  const { accessToken } = await ensureAccessToken(client, token)
  const eventBody = {
    summary: ev.titulo,
    description: ev.descripcion ?? undefined,
    start: ev.todo_dia
      ? { date: ev.fecha_inicio.slice(0, 10) }
      : { dateTime: new Date(ev.fecha_inicio).toISOString() },
    end: ev.todo_dia
      ? { date: ev.fecha_fin.slice(0, 10) }
      : { dateTime: new Date(ev.fecha_fin).toISOString() },
  }

  if (!googleEventId) {
    const res = await api('POST', '/calendars/primary/events', accessToken, eventBody)
    if (!res.ok) throw new Error('google_create_failed')
    return { google_event_id: (res.data as { id?: string })?.id }
  }

  const res = await api('PATCH', `/calendars/primary/events/${encodeURIComponent(googleEventId)}`, accessToken, eventBody)
  if (!res.ok) throw new Error('google_update_failed')
  return { google_event_id: googleEventId }
}
