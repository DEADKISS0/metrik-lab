'use client'

import { useCallback } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { useFetch } from '@/hooks/use-fetch'
import type { CalendarioEvento } from '@/lib/types'
import { formatCurrency, formatDateTime, toLocalDateStr } from '@/lib/utils'
import { StatCard } from '@/components/shared/stat-card'
import { Reveal } from '@/components/shared/reveal'
import { AnimatedNumber } from '@/components/shared/animated-number'
import { LogoMark } from '@/components/brand/logo-mark'
import { Skeleton } from '@/components/ui/skeleton'
import { WidgetPicker } from '@/components/shared/widget-picker'
import { DashboardSetupSteps } from '@/components/dashboard/dashboard-setup-steps'
import { GroupedBars, HBarList, Donut } from '@/components/shared/dashboard-charts'
import {
  useDashboardPrefs,
  DASHBOARD_WIDGETS,
  type DashboardWidgetKey,
} from '@/hooks/use-dashboard-prefs'
import {
  DollarSign, TrendingUp, FolderKanban, CheckCircle2, Calendar,
  BarChart3, PieChart, Trophy,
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
  proyectosTotal: number
  tareasHoy: TareaHoy[]
  eventosHoy: CalendarioEvento[]
  // Chart inputs
  ingGastos: { label: string; ingresos: number; gastos: number }[]
  topClientes: { label: string; value: number }[]
  porEstado: { label: string; value: number; color: string }[]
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
  const dateStr = toLocalDateStr(today)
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

const ESTADOS = [
  { estado: 'activo', color: '#22c55e' },
  { estado: 'pausado', color: '#eab308' },
  { estado: 'completado', color: '#8b5cf6' },
  { estado: 'cancelado', color: '#ef4444' },
]

export default function DashboardPage() {
  const { t, locale } = useApp()
  const { user } = useAuth()
  const supabase = createClient()
  const uid = user?.id

  // Personalization: which widgets are shown.
  // Show skeleton until prefs are loaded to avoid flicker.
  const prefs = useDashboardPrefs()
  const enabled = prefs.enabled
  const prefsLoaded = prefs.loaded

  const fetcher = useCallback(async (): Promise<DashboardData> => {
    if (!uid) {
      return {
        facturacion: 0, cobradoMes: 0, gastosMes: 0, utilidad: 0,
        proyectosActivos: 0, proyectosTotal: 0, tareasHoy: [], eventosHoy: [],
        ingGastos: [], topClientes: [], porEstado: [],
      }
    }

    const { dateStr, start, end, monthStart, monthEnd } = getTodayRange()

    // Last 6 months boundaries for ingvsgast chart.
    const now = new Date()
    const halfYearAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1).toISOString()
    const sixMonthsStart = toLocalDateStr(new Date(now.getFullYear(), now.getMonth() - 5, 1))

    const [clientesRes, gastosRes, proyectosRes, proyectosFullRes, tareasRes, eventosRes, pagosRes, gastos6mRes, pagos6mRes] =
      await Promise.all([
        supabase.from('clientes').select('nombre, pago_mensual').eq('owner_id', uid).eq('activo', true),
        supabase.from('gastos').select('monto').eq('owner_id', uid).gte('fecha', monthStart).lte('fecha', monthEnd),
        supabase.from('proyectos').select('id', { count: 'exact', head: true }).eq('owner_id', uid).neq('estado', 'completado'),
        supabase.from('proyectos').select('titulo, estado').eq('owner_id', uid),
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
        supabase.from('pagos').select('fecha, monto').eq('owner_id', uid).gte('fecha', monthStart).lte('fecha', monthEnd),
        supabase.from('gastos').select('fecha, monto').eq('owner_id', uid).gte('fecha', sixMonthsStart),
        supabase.from('pagos').select('fecha, monto').eq('owner_id', uid).gte('fecha', new Date(halfYearAgo).toISOString().slice(0, 10)),
      ])

    for (const r of [clientesRes, gastosRes, proyectosRes, proyectosFullRes, tareasRes, eventosRes, pagosRes, gastos6mRes, pagos6mRes]) {
      if (r.error) throw new Error(r.error.message)
    }

    const facturacion = (clientesRes.data ?? []).reduce((sum: number, c) => sum + c.pago_mensual, 0)
    const cobradoMes = (pagosRes.data ?? []).reduce((sum: number, p) => sum + p.monto, 0)
    const gastosMes = (gastosRes.data ?? []).reduce((sum: number, g) => sum + g.monto, 0)

    const tareasHoy = (tareasRes.data ?? []).map((tarea) => {
      const proyecto = tarea.proyectos as { titulo: string; clientes: { nombre: string } | null }
      return {
        id: tarea.id,
        titulo: tarea.titulo,
        proyecto: proyecto.titulo,
        cliente: proyecto.clientes?.nombre ?? null,
      }
    })

    // --- Ingresos vs gastos, last 6 months ---
    const months: { label: string; ingresos: number; gastos: number }[] = []
    const es = locale === 'en'
    const MESES = es
      ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      : ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
    for (let i = 5; i >= 0; i--) {
      const m = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const label = MESES[m.getMonth()]
      months.push({ label, ingresos: 0, gastos: 0 })
    }
    const monthPrefix = (d: string) => d.slice(0, 7)
    const monthKeys = months.map((_, idx) => {
      const m = new Date(now.getFullYear(), now.getMonth() - (5 - idx), 1)
      return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`
    })
    for (const p of pagos6mRes.data ?? []) {
      const idx = monthKeys.indexOf(monthPrefix(p.fecha))
      if (idx >= 0) months[idx].ingresos += p.monto
    }
    for (const g of gastos6mRes.data ?? []) {
      const idx = monthKeys.indexOf(monthPrefix(g.fecha))
      if (idx >= 0) months[idx].gastos += g.monto
    }
    const ingGastos = months.map((m) => ({ label: m.label, ingresos: m.ingresos, gastos: m.gastos }))

    // --- Top clientes by monthly charge ---
    const topClientes = (clientesRes.data ?? [])
      .slice()
      .sort((a, b) => b.pago_mensual - a.pago_mensual)
      .slice(0, 5)
      .map((c) => ({ label: c.nombre, value: c.pago_mensual }))

    // --- Distribution by project state ---
    const full = (proyectosFullRes.data ?? []) as { estado: string | null }[]
    const counts: Record<string, number> = {}
    for (const p of full) counts[p.estado ?? 'sin_estado'] = (counts[p.estado ?? 'sin_estado'] ?? 0) + 1
    const porEstado = ESTADOS.map((e) => ({ label: e.estado, value: counts[e.estado] ?? 0, color: e.color }))
      .filter((e) => e.value > 0)

    return {
      facturacion,
      cobradoMes,
      gastosMes,
      utilidad: facturacion - gastosMes,
      proyectosActivos: proyectosRes.count ?? 0,
      proyectosTotal: full.length,
      tareasHoy,
      eventosHoy: eventosRes.data ?? [],
      ingGastos,
      topClientes,
      porEstado,
    }
  }, [uid, supabase, locale])

  const { data, loading, error } = useFetch(fetcher, [user?.id, locale])

  const displayName = user?.user_metadata?.full_name ?? user?.email?.split('@')[0] ?? ''

  if (error) {
    return (
      <div className="glass-panel rounded-2xl p-8 text-center text-destructive">
        {error}
      </div>
    )
  }

  const on = (key: DashboardWidgetKey) => enabled.includes(key)

  const kpiItems = DASHBOARD_WIDGETS.filter((w) =>
    ['facturacion', 'cobrado', 'gastos', 'utilidad', 'proyectos'].includes(w.key)
  ).filter((w) => on(w.key))

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero banner + widget picker */}
      <div className="glass-panel rounded-2xl p-6 md:p-8 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/25 via-primary/5 to-amber-500/5 pointer-events-none" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <LogoMark className="h-12 w-12 shrink-0" />
            <div>
              <h1 className="text-2xl md:text-3xl font-display font-bold tracking-tight text-gradient" suppressHydrationWarning>
                {getGreeting(locale)}{displayName ? `, ${displayName}` : ''}
              </h1>
              <p className="text-muted-foreground mt-1 text-sm" suppressHydrationWarning>
                {user?.email ?? t.dashboard.subtitulo}
              </p>
            </div>
          </div>
          <div className="shrink-0">
            <WidgetPicker
              enabled={enabled}
              onToggle={(key) => void prefs.toggle(key)}
              onReset={() => void prefs.setWidgets(['facturacion', 'cobrado', 'gastos', 'utilidad', 'proyectos', 'grafico_ingresos', 'grafico_clientes', 'grafico_estado', 'tareas', 'eventos'])}
            />
          </div>
        </div>
      </div>

      {/* Setup progress card */}
      <DashboardSetupSteps />

      {/* KPIs (only enabled ones) */}
      {loading || !prefsLoaded ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: kpiItems.length || 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : kpiItems.length > 0 ? (
        <Reveal className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiItems.map((w, idx) => {
            let rawValue = 0, icon = DollarSign, iconClassName = 'bg-primary/15 [&_svg]:text-primary', title = w.label as string
            if (w.key === 'facturacion') { rawValue = data?.facturacion ?? 0; icon = DollarSign; iconClassName = 'bg-primary/15 [&_svg]:text-primary'; title = t.dashboard.facturacionMes }
            if (w.key === 'cobrado') { rawValue = data?.cobradoMes ?? 0; icon = CheckCircle2; iconClassName = 'bg-success/15 [&_svg]:text-success'; title = t.dashboard.cobradoMes }
            if (w.key === 'gastos') { rawValue = data?.gastosMes ?? 0; icon = TrendingUp; iconClassName = 'bg-destructive/15 [&_svg]:text-destructive'; title = t.dashboard.gastosMes }
            if (w.key === 'utilidad') { rawValue = data?.utilidad ?? 0; icon = DollarSign; title = t.dashboard.utilidadNeta }
            if (w.key === 'proyectos') { rawValue = data?.proyectosActivos ?? 0; icon = FolderKanban; title = t.dashboard.proyectosActivos }
            const isMoneda = w.key !== 'proyectos'
            return (
              <StatCard
                key={w.key}
                title={title}
                value={isMoneda ? formatCurrency(rawValue) : String(rawValue)}
                icon={icon}
                delay={idx * 60}
                iconClassName={iconClassName}
                rawValue={rawValue}
                format={isMoneda ? formatCurrency : (v) => String(Math.round(v))}
              />
            )
          })}
        </Reveal>
      ) : null}

      {/* Chart widgets */}
      {!loading && enabled.length > 0 && (
        <Reveal className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {on('grafico_ingresos') && (
            <div className="glass-panel glass-panel-hover card-lift rounded-2xl p-5 sm:p-6 lg:col-span-2 group/chart">
              <h2 className="text-base font-semibold flex items-center gap-2 mb-4">
                <BarChart3 className="h-5 w-5 text-primary" />
                Ingresos vs gastos
                <span className="ml-auto max-sm:hidden hidden sm:inline text-xs font-normal text-muted-foreground">Últimos 6 meses</span>
              </h2>
              {data?.ingGastos.length ? (
                <>
                  <GroupedBars data={data.ingGastos.map((m) => ({ label: m.label, a: m.ingresos, b: m.gastos }))} />
                  <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary/80" /> Ingresos</span>
                    <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-destructive/70" /> Gastos</span>
                  </div>
                </>
              ) : (
                <p className="py-10 text-center text-sm text-muted-foreground">Agrega pagos y gastos para ver tu evolución.</p>
              )}
            </div>
          )}

          {on('grafico_clientes') && (
            <div className="glass-panel glass-panel-hover card-lift rounded-2xl p-5 sm:p-6 group/chart">
              <h2 className="text-base font-semibold flex items-center gap-2 mb-4">
                <Trophy className="h-5 w-5 text-primary" />
                Top clientes
              </h2>
              {data?.topClientes.length ? (
                <HBarList data={data.topClientes.map((c) => ({ label: c.label, value: c.value }))} />
              ) : (
                <p className="py-10 text-center text-sm text-muted-foreground">Aún no tienes clientes activos.</p>
              )}
            </div>
          )}

          {on('grafico_estado') && (
            <div className="glass-panel glass-panel-hover card-lift rounded-2xl p-5 sm:p-6 group/chart">
              <h2 className="text-base font-semibold flex items-center gap-2 mb-4">
                <PieChart className="h-5 w-5 text-primary" />
                Proyectos por estado
              </h2>
              {data?.porEstado.length ? (
                <Donut data={data.porEstado} centerLabel="proyectos" />
              ) : (
                <p className="py-10 text-center text-sm text-muted-foreground">Crea proyectos para ver la distribución.</p>
              )}
            </div>
          )}
        </Reveal>
      )}

      {/* Tasks + Events */}
      {(on('tareas') || on('eventos')) && (
        <Reveal className="grid grid-cols-1 lg:grid-cols-2 gap-6" y={26} delay={80}>
          {on('tareas') && (
            <div className="glass-panel glass-panel-hover card-lift rounded-2xl p-5">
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
                    <div key={task.id} className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors group/task">
                      <div className="h-2 w-2 rounded-full bg-primary shrink-0 transition-transform group-hover/task:scale-150" />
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
          )}

          {on('eventos') && (
            <div className="glass-panel glass-panel-hover card-lift rounded-2xl p-5">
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
                        className="h-10 w-1 rounded-full shrink-0 transition-transform group-hover:scale-y-110"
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
          )}
        </Reveal>
      )}
    </div>
  )
}
