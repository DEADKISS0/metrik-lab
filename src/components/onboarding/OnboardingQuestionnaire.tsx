'use client'

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { usePersonalization, type PerfilTipo } from '@/contexts/PersonalizationContext'
import { useTour, WELCOME_KEY } from '@/contexts/TourContext'
import {
  BRAND_ICONS, BRAND_ICON_NAMES, BRAND_ICON_KEYS, type BrandIconKey,
} from '@/components/brand/brand-icons'
import { LogoMark } from '@/components/brand/logo-mark'
import { Check, ChevronLeft, ChevronRight, Paintbrush, Sparkle } from 'lucide-react'

const TIPOS: { key: PerfilTipo; label: string; desc: string; emoji: string }[] = [
  { key: 'persona', label: 'Soy una persona', desc: 'Uso Metrik·Lab para organizar mis propios proyectos y clientes.', emoji: '🙋' },
  { key: 'emprendedor', label: 'Soy emprendedor/a', desc: 'Estoy lanzando / llevando mi propio negocio y necesito orden.', emoji: '🚀' },
  { key: 'agencia_pequena', label: 'Agencia pequeña', desc: 'Tengo un equipo de 2-10 y varios clientes a la vez.', emoji: '🎛️' },
  { key: 'empresa', label: 'Empresa', desc: 'Necesito control de proyectos, finanzas y equipo a escala.', emoji: '🏢' },
]

const PRESET_COLORS = ['#7c5cff', '#22d3ee', '#e879f9', '#f59e0b', '#ec5f69', '#34d399', '#60a5fa', '#f97316']
const CAMPO_LIBRE = 'CAMPO_LIBRE'

export function OnboardingQuestionnaire() {
  const { ready, onboarded, save, previewColor } = usePersonalization()
  const tour = useTour()
  const [step, setStep] = useState(0)
  // keep a local draft; committed on finish
  const [perfil_tipo, setPerfilTipo] = useState<PerfilTipo>('persona')
  const [negocio_nombre, setNegocioNombre] = useState('')
  const [negocio_desc, setNegocioDesc] = useState('')
  const [color_primario, setColorPrimario] = useState('#7c5cff')
  const [color_libre, setColorLibre] = useState('')
  const [marca_icono, setMarcaIcono] = useState<BrandIconKey>('pulse')
  const [saving, setSaving] = useState(false)

  const visible = ready && !onboarded

  const colorEfectivo = color_libre && color_libre !== CAMPO_LIBRE ? color_libre : color_primario

  const steps = useMemo(
    () => ['Tu perfil', 'Tu negocio', 'Tu color', 'Tu ícono', 'Listo'],
    []
  )

  if (!visible) return null

  const hero = 'text-slate-900 dark:text-white'
  const sub = 'text-slate-500 dark:text-slate-400'

  const canNext = (() => {
    if (step === 0) return true
    if (step === 1) return negocio_nombre.trim().length > 0
    if (step === 2) return true
    if (step === 3) return true
    return true
  })()

  const finish = async () => {
    setSaving(true)
    await save({
      perfil_tipo,
      negocio_nombre: negocio_nombre.trim(),
      negocio_desc: negocio_desc.trim(),
      color_primario: colorEfectivo,
      marca_icono,
      onboarded: true,
    })
    // First-run only: hand off to the guided help tour right as the quiz closes,
    // so the tour opens on top (the questionnaire unmounts are final).
    let seen = false
    try {
      seen = localStorage.getItem(WELCOME_KEY) === '1'
    } catch { /* noop */ }
    if (!seen) tour.open()
    setSaving(false)
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md" aria-hidden />
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white dark:bg-[#12101c] shadow-2xl ring-1 ring-slate-900/5 dark:ring-white/10 animate-scale-in">
        {/* progress bar */}
        <div className="h-1 w-full bg-slate-200 dark:bg-white/10">
          <div
            className="h-full transition-all duration-500"
            style={{ width: `${((step + 1) / steps.length) * 100}%`, background: 'var(--primary)' }}
          />
        </div>

        <div className="p-6 sm:p-8">
          {/* header */}
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-2xl bg-gradient-to-br from-white/70 to-white/30 dark:from-white/10 dark:to-transparent p-1.5 ring-1 ring-slate-900/5 dark:ring-white/10">
              <LogoMark className="h-9 w-9" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                {steps[step]} · {step + 1} de {steps.length}
              </p>
              <h2 className={cn('text-lg font-bold', hero)}>
                {step === 0 && 'Cuéntanos quién eres'}
                {step === 1 && '¿Cómo se llama tu negocio?'}
                {step === 2 && 'Elige tu color'}
                {step === 3 && 'Tu sello de marca'}
                {step === 4 && '¡Todo listo!'}
              </h2>
            </div>
          </div>

          {/* ---- STEP 0: profile type ---- */}
          {step === 0 && (
            <div className="grid gap-2.5 animate-fade-in">
              {TIPOS.map((tp) => {
                const active = perfil_tipo === tp.key
                return (
                  <button
                    key={tp.key}
                    onClick={() => setPerfilTipo(tp.key)}
                    className={cn(
                      'flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer',
                      active
                        ? 'border-[var(--primary)] bg-[var(--accent)] ring-2 ring-[var(--primary)]/30'
                        : 'border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                    )}
                  >
                    <span className="text-xl leading-none mt-0.5">{tp.emoji}</span>
                    <span>
                      <span className={cn('block text-sm font-semibold', hero)}>{tp.label}</span>
                      <span className={cn('block text-xs', sub)}>{tp.desc}</span>
                    </span>
                    {active && <Check className="ml-auto h-4 w-4 shrink-0 text-[var(--primary)]" />}
                  </button>
                )
              })}
            </div>
          )}

          {/* ---- STEP 1: business name / what u do ---- */}
          {step === 1 && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <label className={cn('mb-1.5 block text-sm font-medium', hero)}>Nombre de tu marca o negocio</label>
                <Input
                  value={negocio_nombre}
                  onChange={(e) => setNegocioNombre(e.target.value)}
                  placeholder="Ej: Estudio Nórdico, Mírame Films, Laura Design…"
                  autoFocus
                />
              </div>
              <div>
                <label className={cn('mb-1.5 block text-sm font-medium', hero)}>¿Qué haces? (opcional)</label>
                <Input
                  value={negocio_desc}
                  onChange={(e) => setNegocioDesc(e.target.value)}
                  placeholder="Ej: grabamos comerciales, edito para creadores, diseño páginas web…"
                />
              </div>
              <p className={cn('text-xs', sub)}>Esto servirá para pre-rellenar tu perfil y los reportes.</p>
            </div>
          )}

          {/* ---- STEP 2: brand color ---- */}
          {step === 2 && (
            <div className="animate-fade-in">
              <p className={cn('mb-4 text-sm', sub)}>
                Metrik·Lab se teñirá con este color: botones, gráficos y detalles.
              </p>
              <div className="mb-5 flex flex-wrap items-center gap-2.5">
                {PRESET_COLORS.map((c) => {
                  const active = colorEfectivo.toLowerCase() === c.toLowerCase()
                  return (
                    <button
                      key={c}
                      onClick={() => { setColorPrimario(c); setColorLibre(''); previewColor(c) }}
                      aria-label={`Color ${c}`}
                      className={cn(
                        'h-9 w-9 rounded-full transition-transform cursor-pointer',
                        active ? 'scale-110 ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#12101c] ring-slate-400' : 'hover:scale-105'
                      )}
                      style={{ background: c }}
                    />
                  )
                })}
                <label className="relative h-9 w-9 cursor-pointer overflow-hidden rounded-full border border-dashed border-slate-300 dark:border-white/20 bg-gradient-to-br from-white/60 to-white/20 grid place-items-center text-slate-400 hover:scale-105 transition-transform">
                  <span className="sr-only">Elegir color personalizado</span>
                  <Paintbrush className="h-4 w-4" />
                  <input
                    type="color"
                    value={colorEfectivo}
                    onChange={(e) => { const v = e.target.value; setColorLibre(v); setColorPrimario(v); previewColor(v) }}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                </label>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-white/10 p-3">
                <div className="h-12 w-12 rounded-xl transition-colors duration-300" style={{ background: colorEfectivo }} />
                <div className="text-left">
                  <p className={(cn('text-sm font-semibold', hero))}>Así quedará tu panel</p>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <span className="rounded-md px-2 py-0.5 text-[11px] font-semibold text-white" style={{ background: colorEfectivo }}>Botón</span>
                    <span className={cn('rounded-md border px-2 py-0.5 text-[11px]', sub)}>Detalle</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ---- STEP 3: brand icon ---- */}
          {step === 3 && (
            <div className="animate-fade-in">
              <p className={cn('mb-4 text-sm', sub)}>Elige el símbolo que representa tu marca.</p>
              <div className="grid grid-cols-5 gap-2.5">
                {BRAND_ICON_KEYS.map((key) => {
                  const Icon = BRAND_ICONS[key]
                  const active = marca_icono === key
                  return (
                    <button
                      key={key}
                      onClick={() => setMarcaIcono(key)}
                      title={BRAND_ICON_NAMES[key]}
                      className={cn(
                        'flex flex-col items-center gap-1 rounded-2xl border p-2.5 transition-all cursor-pointer',
                        active
                          ? 'border-[var(--primary)] bg-[var(--accent)] ring-2 ring-[var(--primary)]/30'
                          : 'border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                      )}
                    >
                      <Icon className="h-6 w-6" style={{ color: colorEfectivo, strokeWidth: 1.8 }} />
                      <span className={cn('text-[10px] font-medium', sub)}>{BRAND_ICON_NAMES[key]}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* ---- STEP 4: done ---- */}
          {step === 4 && (
            <div className="flex flex-col items-center text-center py-4 animate-fade-in">
              <div className="relative mb-4">
                <div className="absolute inset-0 rounded-3xl opacity-40 blur-2xl" style={{ background: `linear-gradient(135deg, ${colorEfectivo}, transparent)` }} />
                <div className="relative rounded-3xl p-4 ring-1 ring-inset ring-white/20" style={{ background: colorEfectivo }}>
                  {(() => {
                    const Icon = BRAND_ICONS[marca_icono]
                    return <Icon className="h-12 w-12" style={{ color: '#fff', strokeWidth: 1.5, filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.25))' }} />
                  })()}
                </div>
              </div>
              <h2 className={cn('text-xl font-bold', hero)}>¡Tu Metrik·Lab es único, {negocio_nombre || 'bienvenido'}!</h2>
              <p className={cn('mt-2 max-w-sm text-sm', sub)}>
                Todo se ha guardado. Ahora te mostramos cómo usar el panel con una visita guiada.
              </p>
            </div>
          )}

          {/* nav */}
          <div className="mt-7 flex items-center justify-between gap-3">
            <Button
              variant="ghost"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="gap-1.5"
            >
              <ChevronLeft className="h-4 w-4" /> Atrás
            </Button>
            {step < steps.length - 1 ? (
              <Button onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))} disabled={!canNext} className="gap-1.5">
                Siguiente <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={finish} disabled={saving} className="gap-1.5">
                {saving ? 'Guardando…' : '¡Estoy listo!'} {!saving && <Sparkle className="h-4 w-4" />}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
