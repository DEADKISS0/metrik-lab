'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { useFetch } from '@/hooks/use-fetch'
import type { CalendarioEvento, Cliente } from '@/lib/types'
import { formatDateTime, toLocalInputValue } from '@/lib/utils'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Calendar, ChevronLeft, ChevronRight, Link as LinkIcon, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { useRouter } from 'next/navigation'
import type { GoogleToken } from '@/lib/types'

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

type FormState = {
  titulo: string
  descripcion: string
  fecha_inicio: string
  fecha_fin: string
  todo_dia: boolean
  cliente_id: string
  color: string
}

const emptyForm = (): FormState => {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0)
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0)
  return {
    titulo: '',
    descripcion: '',
    fecha_inicio: toLocalInputValue(start),
    fecha_fin: toLocalInputValue(end),
    todo_dia: false,
    cliente_id: '',
    color: '#8b5cf6',
  }
}

export default function CalendarioPage() {
  const { t } = useApp()
  const { user } = useAuth()
  const supabase = createClient()

  const today = new Date()
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1))
  const [dialogOpen, setDialogOpen] = useState(false)
  const [form, setForm] = useState<FormState>(emptyForm())
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingGoogleId, setEditingGoogleId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const router = useRouter()
  const [gcToken, setGcToken] = useState<GoogleToken | null>(null)
  const [gcLoading, setGcLoading] = useState(true)
  const [gcErrorHint, setGcErrorHint] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)

  const monthStart = useMemo(
    () => new Date(viewDate.getFullYear(), viewDate.getMonth(), 1),
    [viewDate]
  )
  const monthEnd = useMemo(
    // exclusive: first instant of the next month
    () => new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1),
    [viewDate]
  )

    const uid = user?.id

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const check = async () => {
      if (params.get('gc') === 'connected') toast.success(t.configuracion.conectado)
      if (params.get('gc') === 'error') {
        const msg = params.get('gc_msg')
        toast.error(msg && msg !== 'access_denied' ? `Google: ${msg}` : t.common.error)
        if (msg) setGcErrorHint(msg)
      }
      if (params.get('gc') === 'unconfigured') {
        setGcErrorHint('no-config')
        toast.error('Faltan las credenciales de Google Calendar')
      }
      if (!user?.id) { setGcLoading(false); return }
      const { data, error: tokErr } = await supabase
        .from('google_tokens')
        .select('*')
        .eq('owner_id', user.id)
        .maybeSingle()
      if (!tokErr) setGcToken(data as GoogleToken | null)
      setGcLoading(false)
    }
    check()
  }, [user?.id])  // eslint-disable-line react-hooks/exhaustive-deps

  const connectGoogle = () => router.push('/auth/google-calendar')

  const disconnectGoogle = async () => {
    if (!user?.id) return
    const { error: delErr } = await supabase.from('google_tokens').delete().eq('owner_id', user.id)
    if (delErr) { toast.error(delErr.message); return }
    setGcToken(null)
    toast.success(t.calendario.desconectarGoogle)
  }

const fetcher = useCallback(async () => {
    if (!uid) return { eventos: [] as CalendarioEvento[], eventosHoy: [] as CalendarioEvento[], clientes: [] as Cliente[] }

    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString()

    const [eventosRes, hoyRes, clientesRes] = await Promise.all([
      supabase
        .from('calendario_eventos')
        .select('*')
        .eq('owner_id', uid)
        .gte('fecha_inicio', monthStart.toISOString())
        .lt('fecha_inicio', monthEnd.toISOString())
        .order('fecha_inicio'),
      supabase
        .from('calendario_eventos')
        .select('*')
        .eq('owner_id', uid)
        .gte('fecha_inicio', todayStart)
        .lt('fecha_inicio', todayEnd)
        .order('fecha_inicio'),
      supabase.from('clientes').select('*').eq('owner_id', uid).order('nombre'),
    ])

    if (eventosRes.error) throw new Error(eventosRes.error.message)
    if (hoyRes.error) throw new Error(hoyRes.error.message)
    if (clientesRes.error) throw new Error(clientesRes.error.message)

    return { eventos: eventosRes.data ?? [], eventosHoy: hoyRes.data ?? [], clientes: clientesRes.data ?? [] }
  }, [uid, supabase, monthStart, monthEnd])

  const { data, loading, error, reload } = useFetch(fetcher, [user?.id, viewDate.getMonth(), viewDate.getFullYear()])
  // Memoize so their references are stable across renders (used below as deps).
  const eventos = useMemo(() => data?.eventos ?? [], [data])
  const eventosHoy = useMemo(() => data?.eventosHoy ?? [], [data])
  const clientes = data?.clientes ?? []

  const runSync = useCallback(async (silent = false) => {
    if (syncing) return
    setSyncing(true)
    try {
      const res = await fetch('/api/google-calendar/sync')
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        const msg = data?.error === 'google_refresh_failed'
          ? 'No se pudo refrescar la sesión de Google. Vuelve a conectar.'
          : data?.error === 'google_list_failed'
            ? 'La API de Google Calendar no está habilitada o el permiso caducó.'
            : t.common.error
        if (!silent) toast.error(msg)
        return
      }
      if (!silent) toast.success(`Sincronizado: ${data.downloaded ?? 0} nuevos de Google`)
      reload()
    } catch {
      if (!silent) toast.error(t.common.error)
    } finally {
      setSyncing(false)
    }
  }, [syncing, t, reload])

  // Auto-sincronizar una vez al entrar cuando hay calendario de Google conectado.
  useEffect(() => {
    if (gcToken && !gcLoading) {
      const doSync = async () => { await runSync(true) }
      void doSync()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!gcToken, gcLoading])

  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate()
  const firstDay = (new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay() + 6) % 7
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  const blanks = Array.from({ length: firstDay }, (_, i) => i)

  const eventsByDay = useMemo(() => {
    const map: Record<number, CalendarioEvento[]> = {}
    eventos.forEach((e) => {
      const day = new Date(e.fecha_inicio).getDate()
      if (!map[day]) map[day] = []
      map[day].push(e)
    })
    return map
  }, [eventos])

  const prevMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))
  const nextMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))

  const openCreate = (day?: number) => {
    setEditingId(null)
    setEditingGoogleId(null)
    const f = emptyForm()
    if (day != null) {
      const d = new Date(viewDate.getFullYear(), viewDate.getMonth(), day, 9, 0)
      const e = new Date(viewDate.getFullYear(), viewDate.getMonth(), day, 10, 0)
      f.fecha_inicio = toLocalInputValue(d)
      f.fecha_fin = toLocalInputValue(e)
    }
    setForm(f)
    setDialogOpen(true)
  }

  const openEdit = (event: CalendarioEvento) => {
    setEditingId(event.id)
    setEditingGoogleId(event.google_event_id ?? null)
    setForm({
      titulo: event.titulo,
      descripcion: event.descripcion ?? '',
      fecha_inicio: toLocalInputValue(new Date(event.fecha_inicio)),
      fecha_fin: toLocalInputValue(new Date(event.fecha_fin)),
      todo_dia: event.todo_dia,
      cliente_id: event.cliente_id ?? '',
      color: event.color ?? '#8b5cf6',
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!user?.id || !form.titulo.trim()) return
    setSaving(true)
    try {
      const payload = {
        titulo: form.titulo.trim(),
        descripcion: form.descripcion.trim() || null,
        fecha_inicio: new Date(form.fecha_inicio).toISOString(),
        fecha_fin: new Date(form.fecha_fin).toISOString(),
        todo_dia: form.todo_dia,
        cliente_id: form.cliente_id || null,
        color: form.color,
      }
      let localId = editingId
      if (editingId) {
        const { error: updateError } = await supabase
          .from('calendario_eventos')
          .update(payload)
          .eq('id', editingId)
          .eq('owner_id', user.id)
        if (updateError) throw updateError
        toast.success(t.calendario.eventoActualizado)
      } else {
        const { data, error: insertError } = await supabase
          .from('calendario_eventos')
          .insert({ ...payload, owner_id: user.id })
          .select('id')
          .single()
        if (insertError) throw insertError
        localId = data?.id ?? null
        toast.success(t.calendario.eventoCreado)
      }

      // Reflejar en Google Calendar si está conectado.
      if (gcToken) {
        try {
          const res = await fetch('/api/google-calendar/event', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              event: payload,
              google_event_id: editingGoogleId,
            }),
          })
          const data = await res.json().catch(() => null)
          if (res.ok && data?.synced && localId) {
            await supabase
              .from('calendario_eventos')
              .update({ google_event_id: data.google_event_id })
              .eq('id', localId)
              .eq('owner_id', user.id)
          }
        } catch {
          // No bloqueamos el guardado local si la sincronización falla.
        }
      }

      setDialogOpen(false)
      setEditingId(null)
      setEditingGoogleId(null)
      reload()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t.common.error)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!user?.id || !editingId) return
    if (!window.confirm(t.calendario.confirmarEliminar)) return
    setSaving(true)
    try {
      // Borrar también de Google si el evento es de Google Calendar.
      if (editingGoogleId) {
        try {
          await fetch('/api/google-calendar/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ google_event_id: editingGoogleId }),
          })
        } catch {
          // No bloqueamos la eliminación local.
        }
      }
      const { error } = await supabase
        .from('calendario_eventos')
        .delete()
        .eq('id', editingId)
        .eq('owner_id', user.id)
      if (error) throw error
      toast.success(t.common.exito)
      setDialogOpen(false)
      setEditingId(null)
      setEditingGoogleId(null)
      reload()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t.common.error)
    } finally {
      setSaving(false)
    }
  }

  if (error) {
    return <div className="glass-panel rounded-2xl p-8 text-center text-destructive">{error}</div>
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title={t.calendario.titulo} subtitle={t.calendario.subtitulo}>
        {gcLoading ? (
          <Button variant="outline" className="gap-2" disabled>
            <LinkIcon className="h-4 w-4 animate-pulse" />
            …
          </Button>
        ) : gcToken ? (
          <Button variant="outline" className="gap-2 text-success border-success/30" onClick={disconnectGoogle}>
            <CheckCircle2 className="h-4 w-4" />
            {t.calendario.desconectarGoogle}
            {gcToken.calendar_email ? <span className="text-xs text-muted-foreground">({gcToken.calendar_email})</span> : null}
          </Button>
        ) : (
          <Button variant="outline" className="gap-2" onClick={connectGoogle}>
            <LinkIcon className="h-4 w-4" />
            {t.calendario.conectarGoogle}
          </Button>
        )}
        {gcToken && !gcLoading && (
          <Button variant="outline" className="gap-2" onClick={() => runSync()} disabled={syncing}>
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? t.common.cargando : t.calendario.sincronizar}
          </Button>
        )}
        <Button className="gap-2" onClick={() => openCreate()}>
          {t.calendario.nuevoEvento}
        </Button>
      </PageHeader>

      {gcErrorHint && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.07] p-4 animate-slide-in">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500 mt-0.5" />
            <div className="text-sm">
              {gcErrorHint === 'no-config' ? (
                <>
                  <p className="font-semibold text-amber-700 dark:text-amber-300">Faltan las credenciales de Google Calendar.</p>
                  <p className="mt-1 text-amber-700/90 dark:text-amber-300/90">
                    Agrega <code className="font-mono text-xs">GOOGLE_CALENDAR_CLIENT_ID</code> y{' '}
                    <code className="font-mono text-xs">GOOGLE_CALENDAR_CLIENT_SECRET</code> a las variables de entorno de Vercel.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-semibold text-amber-700 dark:text-amber-300">
                    Google no pudo autorizar la conexión ({gcErrorHint}).
                  </p>
                  <p className="mt-1 text-amber-700/90 dark:text-amber-300/90">
                    En <span className="font-medium">console.cloud.google.com → Credenciales → tu OAuth Client de tipo Web</span>,
                    asegúrate de registrar exactamente esta URI de redirección:
                  </p>
                  <code className="mt-2 inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-white/60 dark:bg-black/20 px-3 py-1.5 font-mono text-xs">
                    {typeof window !== 'undefined' ? `${window.location.origin}/auth/google-calendar/callback` : '/auth/google-calendar/callback'}
                  </code>
                  <p className="mt-2 text-xs text-amber-700/80 dark:text-amber-300/80">
                    Si tu app OAuth está en modo «prueba», los correos deben registrarse como usuarios de prueba, o publica la app a «Producción» para que cualquiera la use sin añadir correos.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">
              {MESES[viewDate.getMonth()]} {viewDate.getFullYear()}
            </h2>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={prevMonth}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={nextMonth}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {loading ? (
            <Skeleton className="h-80" />
          ) : (
            <div className="grid grid-cols-7 gap-px bg-border/50 rounded-xl overflow-hidden">
              {DIAS.map((d) => (
                <div key={d} className="bg-muted/50 p-2 text-center text-xs font-medium text-muted-foreground">
                  {d}
                </div>
              ))}
              {blanks.map((b) => (
                <div key={`blank-${b}`} className="bg-background/50 p-2 min-h-[80px]" />
              ))}
              {days.map((day) => {
                const isToday =
                  day === today.getDate() &&
                  viewDate.getMonth() === today.getMonth() &&
                  viewDate.getFullYear() === today.getFullYear()
                const dayEvents = eventsByDay[day] ?? []
                return (
                  <div
                    key={day}
                    className={`bg-background/50 p-2 min-h-[80px] hover:bg-muted/30 transition-colors cursor-pointer ${
                      isToday ? 'ring-2 ring-primary ring-inset' : ''
                    }`}
                    onClick={() => openCreate(day)}
                  >
                    <span className={`text-xs font-medium ${isToday ? 'text-primary' : ''}`}>{day}</span>
                    <div className="mt-1 space-y-0.5">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className="text-[9px] truncate px-1 py-0.5 rounded text-white hover:opacity-80 transition-opacity"
                          style={{ backgroundColor: ev.color ?? '#8b5cf6' }}
                          onClick={(e) => { e.stopPropagation(); openEdit(ev) }}
                          role="button"
                          tabIndex={0}
                          title={`${t.calendario.editarEvento}: ${ev.titulo}`}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); openEdit(ev) } }}
                        >
                          {ev.titulo}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <span className="text-[9px] text-muted-foreground">+{dayEvents.length - 2}</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
            <Calendar className="h-5 w-5 text-primary" />
            {t.calendario.hoy} — {today.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}
          </h2>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : !eventosHoy.length ? (
            <EmptyState
              icon={Calendar}
              title={t.calendario.sinEventos}
              description={t.dashboard.sinEventosHoy}
              actionLabel={t.calendario.nuevoEvento}
              onAction={() => openCreate()}
              className="p-6"
            />
          ) : (
            <div className="space-y-2">
              {eventosHoy.map((event) => (
                <div
                  key={event.id}
                  className="flex gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => openEdit(event)}
                  role="button"
                  tabIndex={0}
                  title={`${t.calendario.editarEvento}: ${event.titulo}`}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') openEdit(event) }}
                >
                  <div className="h-full w-1 rounded-full shrink-0" style={{ backgroundColor: event.color ?? '#8b5cf6' }} />
                  <div>
                    <p className="text-sm font-medium">{event.titulo}</p>
                    <p className="text-xs text-muted-foreground font-mono mt-1">
                      {event.todo_dia
                        ? 'Todo el día'
                        : `${formatDateTime(event.fecha_inicio)} — ${formatDateTime(event.fecha_fin)}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) { setEditingId(null); setEditingGoogleId(null) } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? t.calendario.editarEvento : t.calendario.nuevoEvento}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{t.calendario.titulo_label}</Label>
              <Input value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>{t.calendario.descripcion}</Label>
              <Textarea value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} rows={2} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t.calendario.fechaInicio}</Label>
                <Input type="datetime-local" value={form.fecha_inicio} onChange={(e) => setForm({ ...form, fecha_inicio: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t.calendario.fechaFin}</Label>
                <Input type="datetime-local" value={form.fecha_fin} onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t.calendario.cliente}</Label>
              <Select value={form.cliente_id || 'none'} onValueChange={(v) => setForm({ ...form, cliente_id: v === 'none' ? '' : v })}>
                <SelectTrigger><SelectValue placeholder={t.calendario.sinCliente} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t.calendario.sinCliente}</SelectItem>
                  {clientes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t.clientes.color}</Label>
              <Input type="color" className="w-14 h-10 p-1 cursor-pointer" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>{t.common.cancelar}</Button>
            {editingId && (
              <Button variant="destructive" onClick={handleDelete} disabled={saving}>
                {saving ? t.common.cargando : t.common.eliminar}
              </Button>
            )}
            <Button onClick={handleSave} disabled={saving || !form.titulo.trim()}>
              {saving ? t.common.cargando : editingId ? t.common.guardar : t.common.crear}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
