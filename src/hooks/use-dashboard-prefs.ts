'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'

export type DashboardWidgetKey =
  | 'facturacion'
  | 'cobrado'
  | 'gastos'
  | 'utilidad'
  | 'proyectos'
  | 'tareas'
  | 'eventos'
  | 'grafico_ingresos'
  | 'grafico_clientes'
  | 'grafico_estado'

export interface DashboardWidget {
  key: DashboardWidgetKey
  label: string
  defaultOn: boolean
}

// Canonical catalog of dashboard widgets (KPI cards + blocks + charts).
export const DASHBOARD_WIDGETS: DashboardWidget[] = [
  { key: 'facturacion', label: 'Facturación del mes', defaultOn: true },
  { key: 'cobrado', label: 'Cobrado del mes', defaultOn: true },
  { key: 'gastos', label: 'Gastos del mes', defaultOn: true },
  { key: 'utilidad', label: 'Utilidad neta', defaultOn: true },
  { key: 'proyectos', label: 'Proyectos activos', defaultOn: true },
  { key: 'grafico_ingresos', label: 'Gráfica de ingresos vs gastos', defaultOn: true },
  { key: 'grafico_clientes', label: 'Gráfica por cliente', defaultOn: true },
  { key: 'grafico_estado', label: 'Gráfica por estado de proyectos', defaultOn: true },
  { key: 'tareas', label: 'Tareas de hoy', defaultOn: true },
  { key: 'eventos', label: 'Eventos de hoy', defaultOn: true },
]

export const WIDGET_KEYS: DashboardWidgetKey[] = DASHBOARD_WIDGETS.map((w) => w.key)

/** Ordered list of widget keys the user has enabled (falls back to all defaultOn). */
export function normalizePrefs(raw: unknown): DashboardWidgetKey[] {
  if (!Array.isArray(raw)) {
    return DASHBOARD_WIDGETS.filter((w) => w.defaultOn).map((w) => w.key)
  }
  const valid = (raw as unknown[]).filter(
    (k): k is DashboardWidgetKey =>
      typeof k === 'string' && WIDGET_KEYS.includes(k as DashboardWidgetKey)
  )
  return valid
}

export function useDashboardPrefs() {
  const { user } = useAuth()
  const supabase = createClient()
  const [enabled, setEnabled] = useState<DashboardWidgetKey[]>([])
  const [loaded, setLoaded] = useState(false)

  // Load prefs once the user is known.
  useEffect(() => {
    let active = true
    void (async () => {
      let next: DashboardWidgetKey[]
      if (!user?.id) {
        next = normalizePrefs(undefined)
      } else {
        const { data } = await supabase
          .from('profiles')
          .select('dashboard_prefs')
          .eq('id', user.id)
          .maybeSingle()
        next = normalizePrefs(data?.dashboard_prefs)
      }
      if (active) {
        setEnabled(next)
        setLoaded(true)
      }
    })()
    return () => {
      active = false
    }
  }, [user?.id, supabase])

  const setWidgets = async (keys: DashboardWidgetKey[]) => {
    const next = keys.length ? keys : []
    setEnabled(next)
    setLoaded(true)
    if (!user?.id) return
    await supabase.from('profiles').update({ dashboard_prefs: next as unknown as never }).eq('id', user.id)
  }

  const toggle = async (key: DashboardWidgetKey) => {
    const next = enabled.includes(key) ? enabled.filter((k) => k !== key) : [...enabled, key]
    await setWidgets(next)
  }

  return { enabled, loaded, setWidgets, toggle }
}

export function isWidgetOn(enabled: DashboardWidgetKey[], key: DashboardWidgetKey): boolean {
  return enabled.includes(key)
}
