'use client'

import { useEffect, useRef, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import type { CalendarioEvento } from '@/lib/types'
import { formatDateTime } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { Bell, Calendar, Bug, CheckCircle2, ChevronRight } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface BugNotification {
  id: string
  descripcion: string
  estado: 'nuevo' | 'en_revision' | 'resuelto' | 'cerrado'
  created_at: string
}

const ESTADO_CHIP: Record<BugNotification['estado'], { label: string; cls: string }> = {
  nuevo: { label: 'Nuevo', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' },
  en_revision: { label: 'En revisión', cls: 'bg-sky-500/15 text-sky-600 dark:text-sky-400' },
  resuelto: { label: 'Resuelto', cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' },
  cerrado: { label: 'Cerrado', cls: 'bg-slate-500/15 text-slate-500 dark:text-slate-400' },
}

export function NotificationsMenu() {
  const { user } = useAuth()
  const supabase = createClient()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const [eventosHoy, setEventosHoy] = useState<CalendarioEvento[]>([])
  const [eventosProximos, setEventosProximos] = useState<CalendarioEvento[]>([])
  const [bugs, setBugs] = useState<BugNotification[]>([])
  const [loading, setLoading] = useState(false)

  // Count badge = unresolved bugs + today's events
  const badgeCount = (bugs.filter((b) => b.estado === 'nuevo' || b.estado === 'en_revision').length) + eventosHoy.length

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  // Fetch data only when the panel is opened (fresh each time).
  useEffect(() => {
    if (!open || !user?.id) return
    let active = true
    void (async () => {
      setLoading(true)
      const now = new Date()
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
      const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString()
      const weekEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7).toISOString()

      const [hoyRes, proxRes, bugsRes] = await Promise.all([
        supabase.from('calendario_eventos').select('*').eq('owner_id', user.id).gte('fecha_inicio', todayStart).lt('fecha_inicio', todayEnd).order('fecha_inicio'),
        supabase.from('calendario_eventos').select('*').eq('owner_id', user.id).gte('fecha_inicio', todayEnd).lt('fecha_inicio', weekEnd).order('fecha_inicio').limit(4),
        supabase.from('bug_reports').select('id, descripcion, estado, created_at').eq('owner_id', user.id).order('created_at', { ascending: false }).limit(5),
      ])

      if (!active) return
      setEventosHoy(hoyRes.data ?? [])
      setEventosProximos(proxRes.data ?? [])
      setBugs((bugsRes.data ?? []) as BugNotification[])
      setLoading(false)
    })()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user?.id])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted/50 transition-colors focus-ring cursor-pointer"
        aria-label="Notificaciones"
        aria-haspopup="true"
      >
        <Bell className="h-4 w-4" />
        {badgeCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 rounded-full bg-destructive text-[10px] font-semibold text-white flex items-center justify-center px-1">
            {badgeCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-[20rem] max-w-[calc(100vw-2rem)] glass-panel rounded-xl shadow-2xl animate-scale-in z-[90] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border/50">
            <p className="text-sm font-semibold">Notificaciones</p>
            <button
              type="button"
              onClick={() => router.push('/dashboard/calendario')}
              className="text-xs text-primary hover:underline inline-flex items-center gap-0.5 cursor-pointer"
            >
              Calendario <ChevronRight className="h-3 w-3" />
            </button>
          </div>

          {loading ? (
            <p className="p-4 text-sm text-muted-foreground">Cargando…</p>
          ) : (
            <div className="max-h-[24rem] overflow-y-auto">
              {/* Today's events */}
              {eventosHoy.length > 0 && (
                <section className="px-4 py-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Calendar className="h-3 w-3 text-primary" /> Hoy
                  </p>
                  <div className="space-y-1.5">
                    {eventosHoy.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => { setOpen(false); router.push('/dashboard/calendario') }}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-muted/50 transition-colors cursor-pointer"
                      >
                        <span className="h-6 w-1 rounded-full shrink-0" style={{ backgroundColor: ev.color ?? '#8b5cf6' }} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{ev.titulo}</span>
                          <span className="block text-[11px] text-muted-foreground font-mono">
                            {ev.todo_dia ? 'Todo el día' : formatDateTime(ev.fecha_inicio)}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Upcoming */}
              {eventosProximos.length > 0 && (
                <section className="px-4 py-3 border-t border-border/50">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Calendar className="h-3 w-3 text-primary" /> Próximos
                  </p>
                  <div className="space-y-1.5">
                    {eventosProximos.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => { setOpen(false); router.push('/dashboard/calendario') }}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-muted/50 transition-colors cursor-pointer"
                      >
                        <span className="h-6 w-1 rounded-full shrink-0" style={{ backgroundColor: ev.color ?? '#8b5cf6' }} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{ev.titulo}</span>
                          <span className="block text-[11px] text-muted-foreground font-mono">
                            {formatDateTime(ev.fecha_inicio)}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Reported bugs */}
              {bugs.length > 0 && (
                <section className="px-4 py-3 border-t border-border/50">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Bug className="h-3 w-3 text-primary" /> Tus incidencias
                  </p>
                  <div className="space-y-1.5">
                    {bugs.map((b) => {
                      const chip = ESTADO_CHIP[b.estado]
                      return (
                        <div key={b.id} className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{b.descripcion}</span>
                            <span className="block text-[11px] text-muted-foreground">
                              {new Date(b.created_at).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}
                            </span>
                          </span>
                          <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold', chip.cls)}>
                            {chip.label}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )}

              {/* Empty */}
              {eventosHoy.length === 0 && eventosProximos.length === 0 && bugs.length === 0 && (
                <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
                  <CheckCircle2 className="h-6 w-6 text-emerald-500" />
                  <p className="text-sm text-muted-foreground">Todo al día. Sin eventos ni incidencias pendientes.</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
