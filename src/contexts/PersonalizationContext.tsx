'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import type { BrandIconKey } from '@/components/brand/brand-icons'

export type PerfilTipo = 'persona' | 'emprendedor' | 'agencia_pequena' | 'empresa'

export interface Personalization {
  perfil_tipo: PerfilTipo
  negocio_nombre: string
  negocio_desc: string
  color_primario: string
  marca_icono: BrandIconKey
  /** Curated order of sidebar section keys (e.g. ['reportes','gastos']) — empty = default order. */
  sidebar_order: string[]
  onboarded: boolean
  /** The user skipped/omitted the onboarding quiz once (so it won't force-open again). */
  onboarding_dismissed: boolean
}

const DEFAULTS: Personalization = {
  perfil_tipo: 'persona',
  negocio_nombre: '',
  negocio_desc: '',
  color_primario: '#7c5cff',
  marca_icono: 'pulse',
  sidebar_order: [],
  onboarded: false,
  onboarding_dismissed: false,
}

interface PersonalizationState extends Personalization {
  loading: boolean
  /** Persiste todos los campos a `profiles` y aplica el color en vivo. */
  save: (patch: Partial<Personalization>) => Promise<void>
  /** Aplica el color como tema en vivo SIN persistir (para previews en el hook). */
  previewColor: (hex: string) => void
  ready: boolean
  /** Forzar la apertura del cuestionario de onboarding (p. ej. desde Configuración). */
  onboardingOpen: boolean
  openOnboarding: () => void
  closeOnboarding: () => void
  /** Marca que el usuario omitió el cuestionario una vez (para no auto-reabrirlo). */
  dismissOnboarding: () => Promise<void>
}

const Ctx = createContext<PersonalizationState>({ ...DEFAULTS, loading: true, ready: false, save: async () => {}, previewColor: () => {}, onboardingOpen: false, openOnboarding: () => {}, closeOnboarding: () => {}, dismissOnboarding: async () => {} })

// ---- color helpers: apply the brand color as the live --primary + accents ----
function hexToRgb(hex: string): [number, number, number] | null {
  const m = hex.replace('#', '')
  if (m.length !== 6) return null
  const n = parseInt(m, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
function applyBrandColor(hex: string) {
  const rgb = hexToRgb(hex)
  const el = document.documentElement
  if (!rgb) return
  const [r, g, b] = rgb
  el.style.setProperty('--primary', hex)
  el.style.setProperty('--secondary', `rgba(${r}, ${g}, ${b}, 0.14)`)
  el.style.setProperty('--accent', `rgba(${r}, ${g}, ${b}, 0.20)`)
  // Derive the focus ring + hover halo from the brand color so the whole UI
  // re-tints (not just --primary), keeping every surface/state on-brand.
  el.style.setProperty('--ring', `rgb(${r}, ${g}, ${b})`)
  el.style.setProperty('--glow', `rgba(${r}, ${g}, ${b}, 0.32)`)
}

export function PersonalizationProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth()
  const supabase = createClient()
  const [state, setState] = useState<Personalization>(DEFAULTS)
  const [loading, setLoading] = useState(true)
  // flipped once we've loaded at least once (so UI can render questionnaire gate)
  const [ready, setReady] = useState(false)
  // Manually-opened onboarding (re-open the questionnaire from settings). When this
  // is true the questionnaire shows even if the user already marked `onboarded`.
  const [onboardingOpen, setOnboardingOpen] = useState(false)

  useEffect(() => {
    // Don't resolve `ready` until auth has confirmed whether there's a session.
    // Otherwise we'd flip `ready` with defaults (onboarded=false) during the brief
    // window when AuthContext is still loading, which would flash the onboarding
    // quiz for users who have already onboarded.
    if (authLoading) return

    let active = true
    void (async () => {
      if (!user?.id) {
        if (!active) return
        setLoading(false)
        setReady(true)
        return
      }
      const { data, error } = await supabase
        .from('profiles')
        .select('perfil_tipo, negocio_nombre, negocio_desc, color_primario, marca_icono, sidebar_order, onboarded, onboarding_dismissed')
        .eq('id', user.id)
        .maybeSingle()
      if (!active) return
      if (data) {
        const p: Personalization = {
          perfil_tipo: (data.perfil_tipo as PerfilTipo) ?? DEFAULTS.perfil_tipo,
          negocio_nombre: data.negocio_nombre ?? '',
          negocio_desc: data.negocio_desc ?? '',
          color_primario: data.color_primario || DEFAULTS.color_primario,
          marca_icono: (data.marca_icono as BrandIconKey) || DEFAULTS.marca_icono,
          sidebar_order: Array.isArray(data.sidebar_order) ? (data.sidebar_order as string[]) : [],
          onboarded: !!data.onboarded,
          onboarding_dismissed: !!data.onboarding_dismissed,
        }
        setState(p)
        applyBrandColor(p.color_primario)
      }
      void error
      setLoading(false)
      setReady(true)
    })()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, authLoading])

  const save = useCallback(
    async (patch: Partial<Personalization>) => {
      const next = { ...state, ...patch }
      setState(next)
      if (next.color_primario) applyBrandColor(next.color_primario)
      if (!user?.id) return
      await supabase
        .from('profiles')
        .update({
          perfil_tipo: next.perfil_tipo,
          negocio_nombre: next.negocio_nombre,
          negocio_desc: next.negocio_desc,
          color_primario: next.color_primario,
          marca_icono: next.marca_icono,
          sidebar_order: next.sidebar_order.length ? next.sidebar_order : null,
          onboarded: next.onboarded,
          onboarding_dismissed: next.onboarding_dismissed,
        })
        .eq('id', user.id)
    },
    [state, user, supabase]
  )

  // Mark the quiz as dismissed so it won't force-open on the next visit.
  const dismissOnboarding = useCallback(async () => {
    setState((s) => ({ ...s, onboarding_dismissed: true }))
    if (user?.id) {
      await supabase.from('profiles').update({ onboarding_dismissed: true }).eq('id', user.id)
    }
  }, [user, supabase])

  const previewColor = useCallback((hex: string) => {
    applyBrandColor(hex)
  }, [])

  // Open/close the onboarding questionnaire on demand.
  const openOnboarding = useCallback(() => setOnboardingOpen(true), [])
  const closeOnboarding = useCallback(() => setOnboardingOpen(false), [])

  const value = useMemo<PersonalizationState>(
    () => ({ ...DEFAULTS, ...state, loading, ready, save, previewColor, onboardingOpen, openOnboarding, closeOnboarding, dismissOnboarding }),
    [state, loading, ready, save, previewColor, onboardingOpen, openOnboarding, closeOnboarding, dismissOnboarding]
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const usePersonalization = () => useContext(Ctx)
