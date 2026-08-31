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
}

const DEFAULTS: Personalization = {
  perfil_tipo: 'persona',
  negocio_nombre: '',
  negocio_desc: '',
  color_primario: '#7c5cff',
  marca_icono: 'pulse',
  sidebar_order: [],
  onboarded: false,
}

interface PersonalizationState extends Personalization {
  loading: boolean
  /** Persiste todos los campos a `profiles` y aplica el color en vivo. */
  save: (patch: Partial<Personalization>) => Promise<void>
  /** Aplica el color como tema en vivo SIN persistir (para previews en el hook). */
  previewColor: (hex: string) => void
  ready: boolean
}

const Ctx = createContext<PersonalizationState>({ ...DEFAULTS, loading: true, ready: false, save: async () => {}, previewColor: () => {} })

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
  const { user } = useAuth()
  const supabase = createClient()
  const [state, setState] = useState<Personalization>(DEFAULTS)
  const [loading, setLoading] = useState(true)
  // flipped once we've loaded at least once (so UI can render questionnaire gate)
  const [ready, setReady] = useState(false)

  useEffect(() => {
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
        .select('perfil_tipo, negocio_nombre, negocio_desc, color_primario, marca_icono, sidebar_order, onboarded')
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
  }, [user?.id])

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
        })
        .eq('id', user.id)
    },
    [state, user, supabase]
  )

  const previewColor = useCallback((hex: string) => {
    applyBrandColor(hex)
  }, [])

  const value = useMemo<PersonalizationState>(
    () => ({ ...DEFAULTS, ...state, loading, ready, save, previewColor }),
    [state, loading, ready, save, previewColor]
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const usePersonalization = () => useContext(Ctx)
