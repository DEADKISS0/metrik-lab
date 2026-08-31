import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getGoogleTokenForUser, upsertEventToGoogle } from '@/lib/google-calendar'

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  let body: { event?: { titulo?: string; descripcion?: string | null; fecha_inicio?: string; fecha_fin?: string; todo_dia?: boolean }; google_event_id?: string | null } = {}
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 })
  }

  const ev = body.event
  if (!ev?.titulo || !ev.fecha_inicio || !ev.fecha_fin) {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 })
  }

  const ctx = await getGoogleTokenForUser()
  if (!ctx) {
    // No conectado: no es error, simplemente no hay nada que sincronizar.
    return NextResponse.json({ ok: true, synced: false })
  }

  try {
    const result = await upsertEventToGoogle(
      supabase,
      ctx.token,
      {
        titulo: ev.titulo,
        descripcion: ev.descripcion ?? null,
        fecha_inicio: new Date(ev.fecha_inicio).toISOString(),
        fecha_fin: new Date(ev.fecha_fin).toISOString(),
        todo_dia: !!ev.todo_dia,
      },
      body.google_event_id ?? null
    )
    return NextResponse.json({ ok: true, synced: true, ...result })
  } catch {
    return NextResponse.json({ error: 'google_sync_failed' }, { status: 502 })
  }
}
