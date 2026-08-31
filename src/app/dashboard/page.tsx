'use client'

import { useCallback } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { useFetch } from '@/hooks/use-fetch'
import type { CalendarioEvento } from '@/lib/types'
import { formatCurrency, formatDateTime, toLocalDateStr } from '@/lib/utils'
import { StatCard } from '@/components/shared/stat-card'
import { LogoMark } from '@/components/brand/logo-mark'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DollarSign, TrendingUp, FolderKanban, CheckCircle2, Calendar,
} from 'lucide-react'

type TareaHoy = {
  id: string
  titulo: string
  proyecto: string
  cliente: string | null
}

type DashboardData = {
  facturacion: number
  cobradoMes: number
  gastosMes: number
  utilidad: number
  proyectosActivos: number
  tareasHoy: TareaHoy[]
  eventosHoy: CalendarioEvento[]
}

function getGreeting(locale: 'es' | 'en'): string {
  const hour = new Date().getHours()
  if (locale === 'en') {
    if (hour < 12) return 'Good morning'
    if (hour < 18) return 'Good afternoon'
    return 'Good evening'
  }
  if (hour < 12) return 'Buenos días'
  if (hour < 18) return 'Buenas tardes'
  return 'Buenas noches'
}

function getTodayRange() {
  const today = new Date()
  // Local date string for DATE columns (tareas.fecha_limite, gastos.fecha)
  const dateStr = toLocalDateStr(today)
  // Local midnight → real UTC instants for TIMESTAMPTZ columns (calendario_eventos)
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString()
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).toISOString()
  return {
    dateStr,
    start,
    end,
    monthStart: toLocalDateStr(new Date(today.getFullYear(), today.getMonth(), 1)),
    monthEnd: toLocalDateStr(new Date(today.getFullYear(), today.getMonth() + 1, 0)),
  }
}

export default function DashboardPage() {
  const { t, locale } = useApp()
  const { user } = useAuth()
  const supabase = createClient()

    const uid = user?.id

const fetcher = useCallback(async (): Promise<DashboardData> => {
    if (!uid) {
      return { facturacion: 0, cobradoMes: 0, gastosMes: 0, utilidad: 0, proyectosActivos: 0, tareasHoy: [], eventosHoy: [] }
    }

    const { dateStr, start, end, monthStart, monthEnd } = getTodayRange()

    const [clientesRes, gastosRes, proyectosRes, tareasRes, eventosRes, pagosRes] = await Promise.all([
      supabase.from('clientes').select('pago_mensual').eq('owner_id', uid).eq('activo', true),
      supabase.from('gastos').select('monto').eq('owner_id', uid).gte('fecha', monthStart).lte('fecha', monthEnd),
      supabase.from('proyectos').select('id', { count: 'exact', head: true }).eq('owner_id', uid).neq('estado', 'completado'),
      supabase
        .from('tareas')
        .select('id, titulo, proyectos!inner(titulo, owner_id, clientes(nombre))')
        .eq('fecha_limite', dateStr)
        .eq('completada', false)
        .eq('proyectos.owner_id', uid),
      supabase
        .from('calendario_eventos')
        .select('*')
        .eq('owner_id', uid)
        .gte('fecha_inicio', start)
        .lt('fecha_inicio', end)
        .order('fecha_inicio'),
      supabase.from('pagos').select('monto').eq('owner_id', uid).gte('fecha', monthStart).lte('fecha', monthEnd),
    ])

    if (clientesRes.error) throw new Error(clientesRes.error.message)
    if (gastosRes.error) throw new Error(gastosRes.error.message)
    if (proyectosRes.error) throw new Error(proyectosRes.error.message)
    if (tareasRes.error) throw new Error(tareasRes.error.message)
    if (eventosRes.error) throw new Error(eventosRes.error.message)
    if (pagosRes.error) throw new Error(pagosRes.error.message)

    const facturacion = (clientesRes.data ?? []).reduce((sum, c) => sum + c.pago_mensual, 0)
    const cobradoMes = (pagosRes.data ?? []).reduce((sum, p) => sum + p.monto, 0)
    const gastosMes = (gastosRes.data ?? []).reduce((sum, g) => sum + g.monto, 0)

    const tareasHoy = (tareasRes.data ?? []).map((tarea) => {
      const proyecto = tarea.proyectos as { titulo: string; clientes: { nombre: string } | null }
      return {
        id: tarea.id,
        titulo: tarea.titulo,
        proyecto: proyecto.titulo,
        cliente: proyecto.clientes?.nombre ?? null,
      }
    })

    return {
      facturacion,
      cobradoMes,
      gastosMes,
      utilidad: facturacion - gastosMes,
      proyectosActivos: proyectosRes.count ?? 0,
      tareasHoy,
      eventosHoy: eventosRes.data ?? [],
    }
  }, [uid, supabase])

  const { data, loading, error } = useFetch(fetcher, [user?.id])

  const displayName = user?.user_metadata?.full_name ?? user?.email?.split('@')[0] ?? ''

  if (error) {
    return (
      <div className="glass-panel rounded-2xl p-8 text-center text-destructive">
        {error}
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero banner */}
      <div className="glass-panel rounded-2xl p-6 md:p-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/25 via-primary/5 to-amber-500/5 pointer-events-none" />
        <div className="relative flex items-center gap-4">
          <LogoMark className="h-12 w-12 shrink-0" />
          <div>
            <h1 className="text-2xl md:text-3xl font-display font-bold tracking-tight text-gradient">
              {getGreeting(locale)}{displayName ? `, ${displayName}` : ''}
            </h1>
            <p className="text-muted-foreground mt-1">
              {user?.email ?? t.dashboard.subtitulo}
            </p>
          </div>
        </div>
      </div>

      {/* KPIs */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" style={{ perspective: 800 }}>
          <StatCard
            title={t.dashboard.facturacionMes}
            value={formatCurrency(data?.facturacion ?? 0)}
            icon={DollarSign}
            delay={0}
            iconClassName="bg-primary/15 [&_svg]:text-primary"
          />
          <StatCard
            title={t.dashboard.cobradoMes}
            value={formatCurrency(data?.cobradoMes ?? 0)}
            icon={CheckCircle2}
            delay={60}
            iconClassName="bg-success/15 [&_svg]:text-success"
          />
          <StatCard
            title={t.dashboard.gastosMes}
            value={formatCurrency(data?.gastosMes ?? 0)}
            icon={TrendingUp}
            delay={120}
            iconClassName="bg-destructive/15 [&_svg]:text-destructive"
          />
          <StatCard
            title={t.dashboard.utilidadNeta}
            value={formatCurrency(data?.utilidad ?? 0)}
            icon={DollarSign}
            delay={180}
          />
          <StatCard
            title={t.dashboard.proyectosActivos}
            value={String(data?.proyectosActivos ?? 0)}
            icon={FolderKanban}
            delay={240}
          />
        </div>
      )}

      {/* Tasks + Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-5">
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
            <CheckCircle2 className="h-5 w-5 text-primary" />
            {t.dashboard.proximasTareas}
          </h2>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : !data?.tareasHoy.length ? (
            <p className="text-sm text-muted-foreground text-center py-8">{t.dashboard.sinTareasHoy}</p>
          ) : (
            <div className="space-y-2">
              {data.tareasHoy.map((task) => (
                <div key={task.id} className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                  <div className="h-2 w-2 rounded-full bg-primary shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{task.titulo}</p>
                    <p className="text-xs text-muted-foreground">
                      {task.cliente ?? task.proyecto}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
            <Calendar className="h-5 w-5 text-primary" />
            {t.dashboard.eventosHoy}
          </h2>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 2 }).map((_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : !data?.eventosHoy.length ? (
            <p className="text-sm text-muted-foreground text-center py-8">{t.dashboard.sinEventosHoy}</p>
          ) : (
            <div className="space-y-2">
              {data.eventosHoy.map((event) => (
                <div key={event.id} className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                  <div
                    className="h-10 w-1 rounded-full shrink-0"
                    style={{ backgroundColor: event.color ?? '#8b5cf6' }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{event.titulo}</p>
                    <p className="text-xs text-muted-foreground font-mono">
                      {event.todo_dia
                        ? t.calendario.todoDia
                        : `${formatDateTime(event.fecha_inicio)} — ${formatDateTime(event.fecha_fin)}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
