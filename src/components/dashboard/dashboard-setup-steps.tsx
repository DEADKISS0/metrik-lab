'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { usePersonalization } from '@/contexts/PersonalizationContext'
import { Check, CircleEllipsis, Sparkle, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useRouter } from 'next/navigation'

export function DashboardSetupSteps() {
  const { user } = useAuth()
  const supabase = createClient()
  const router = useRouter()
  const { onboarded, openOnboarding } = usePersonalization()

  const [googleConnected, setGoogleConnected] = useState(false)
  const [tieneClientes, setTieneClientes] = useState(false)
  const [tieneProyectos, setTieneProyectos] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user?.id) return
    let active = true
    void (async () => {
      const [toku, clientes, proyectos] = await Promise.all([
        supabase.from('google_tokens').select('id').eq('owner_id', user.id).maybeSingle(),
        supabase.from('clientes').select('id').eq('owner_id', user.id).limit(1).maybeSingle(),
        supabase.from('proyectos').select('id').eq('owner_id', user.id).limit(1).maybeSingle(),
      ])
      if (!active) return
      setGoogleConnected(!!toku.data)
      setTieneClientes(!!clientes.data)
      setTieneProyectos(!!proyectos.data)
      setLoading(false)
    })()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const pasosHechos = (onboarded ? 1 : 0) + (googleConnected ? 1 : 0) + (tieneClientes || tieneProyectos ? 1 : 0)
  const pendientes = 3 - pasosHechos

  if (loading) return null

  const steps = [
    {
      key: 'perfil',
      index: 1,
      title: onboarded ? 'Tu perfil' : 'Completa tu perfil',
      desc: 'Cuéntanos quién eres para personalizar tu panel.',
      done: onboarded,
      label: 'Responder ahora',
      action: () => openOnboarding(),
    },
    {
      key: 'calendario',
      index: 2,
      title: googleConnected ? 'Calendar conectado' : 'Conecta Google Calendar',
      desc: 'Sincroniza tus eventos y reúne todo en un solo lugar.',
      done: googleConnected,
      label: 'Conectar',
      action: () => router.push('/auth/google-calendar'),
    },
    {
      key: 'datos',
      index: 3,
      title: tieneClientes || tieneProyectos ? 'Datos iniciales listos' : 'Crea tus primeros datos',
      desc: 'Añade un cliente o un proyecto para ver tus métricas y gráficas.',
      done: tieneClientes || tieneProyectos,
      label: 'Empezar',
      action: () => router.push('/dashboard/proyectos'),
    },
  ]

  return (
    <div className="glass-panel rounded-2xl p-5 animate-rise">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <CircleEllipsis className="h-5 w-5 text-primary" />
          Tu puesta en marcha
        </h2>
        <span className="text-xs font-semibold text-primary">
          {pasosHechos}/3 · {pendientes === 0 ? '¡Listo!' : pendientes + ' por completar'}
        </span>
      </div>

      {/* progress bar */}
      <div className="mb-4 h-1.5 rounded-full bg-muted-foreground/15 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary via-primary/70 to-amber-500/70 transition-all duration-700"
          style={{ width: `${(pasosHechos / 3) * 100}%` }}
        />
      </div>

      <div className="space-y-2.5">
        {steps.map((s) => (
          <div
            key={s.key}
            className={cn(
              'flex items-center gap-3 rounded-xl border p-3 transition-all',
              s.done
                ? 'border-emerald-500/25 bg-emerald-500/5'
                : 'border-border/50 bg-muted/20'
            )}
          >
            <div
              className={cn(
                'grid h-8 w-8 shrink-0 place-items-center rounded-full',
                s.done
                  ? 'bg-emerald-500 text-white'
                  : 'bg-primary/15 text-primary ring-1 ring-primary/25'
              )}
            >
              {s.done ? <Check className="h-4 w-4" /> : <span className="text-xs font-bold">{s.index}</span>}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{s.title}</p>
              <p className="text-xs text-muted-foreground line-clamp-1">{s.desc}</p>
            </div>
            {!s.done && (
              <button
                type="button"
                onClick={s.action}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 active:scale-95 transition-all cursor-pointer"
              >
                {s.label} <ChevronRight className="h-3 w-3" />
              </button>
            )}
          </div>
        ))}
      </div>

      {pendientes === 0 && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-emerald-500">
          <Sparkle className="h-3.5 w-3.5" /> Todo listo. Tu dashboard ya está a tope.
        </p>
      )}
    </div>
  )
}
