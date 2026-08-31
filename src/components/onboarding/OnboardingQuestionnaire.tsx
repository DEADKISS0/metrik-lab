'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { usePersonalization, type PerfilTipo } from '@/contexts/PersonalizationContext'
import { useTour, WELCOME_KEY } from '@/contexts/TourContext'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import {
  BRAND_ICONS, BRAND_ICON_NAMES, BRAND_ICON_KEYS, type BrandIconKey,
} from '@/components/brand/brand-icons'
import { LogoMark } from '@/components/brand/logo-mark'
import { Check, ChevronLeft, ChevronRight, Paintbrush, Sparkle, Mail, Calendar } from 'lucide-react'

const TIPOS: { key: PerfilTipo; label: string; desc: string; emoji: string }[] = [
  { key: 'persona', label: 'Soy una persona', desc: 'Organizo mis propios proyectos y clientes.', emoji: '🙋' },
  { key: 'emprendedor', label: 'Soy emprendedor/a', desc: 'Llevo mi negocio y necesito orden y métricas.', emoji: '🚀' },
  { key: 'agencia_pequena', label: 'Agencia pequeña', desc: 'Tengo un equipo de 2-10 y varios clientes.', emoji: '🎛️' },
  { key: 'empresa', label: 'Empresa', desc: 'Controlo proyectos, finanzas y equipo a escala.', emoji: '🏢' },
]

const PRESET_COLORS = ['#7c5cff', '#22d3ee', '#e879f9', '#f59e0b', '#ec5f69', '#34d399', '#60a5fa', '#f97316']
const CAMPO_LIBRE = 'CAMPO_LIBRE'

// Options for the identity (Fase 1) extra steps.
const SERVICIOS_OPCIONES = [
  { key: 'diseno', label: 'Diseño' },
  { key: 'foto_video', label: 'Foto / Video' },
  { key: 'web', label: 'Desarrollo web' },
  { key: 'marketing', label: 'Marketing / Pauta' },
  { key: 'social', label: 'Redes sociales' },
  { key: 'consultoria', label: 'Consultoría' },
  { key: 'copy', label: 'Copywriting' },
  { key: 'edicion', label: 'Edición / Post' },
]

const EQUIPOS = [
  { key: 'solo', label: 'Solo yo' },
  { key: 'pareja', label: 'Somos 2' },
  { key: 'pequeno', label: '3 - 5 personas' },
  { key: 'mediano', label: '6 - 15 personas' },
  { key: 'grande', label: '+15 personas' },
]

const OBJETIVOS_OPCIONES = [
  { key: 'crecer', label: 'Crecer clientes' },
  { key: 'organizar', label: 'Organizarme' },
  { key: 'rentabilidad', label: 'Mejorar rentabilidad' },
  { key: 'cobrar', label: 'Cobrar a tiempo' },
  { key: 'equipo', label: 'Manejar mi equipo' },
  { key: 'facturar', label: 'Facturar más' },
]

export function OnboardingQuestionnaire() {
  const { ready, onboarded, onboarding_dismissed, onboardingOpen, save, previewColor, closeOnboarding, dismissOnboarding } = usePersonalization()
  const tour = useTour()
  const { user } = useAuth()
  const supabase = createClient()
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)

  // Identity draft that is progressively persisted so nothing is lost.
  const [perfil_tipo, setPerfilTipo] = useState<PerfilTipo>('persona')
  const [negocio_nombre, setNegocioNombre] = useState('')
  const [negocio_desc, setNegocioDesc] = useState('')
  const [servicios, setServicios] = useState<string[]>([])
  const [equipo_size, setEquipoSize] = useState('solo')
  const [objetivos, setObjetivos] = useState<string[]>([])
  // Pre-fill the Google email from an OAuth (gmail) login. A lazy initializer keeps
  // it free of effects: if the session email is a gmail address we seed it here, and
  // the draft-restore effect below overwrites it if a saved value already exists.
  const [google_email, setGoogleEmail] = useState<string>(() =>
    user?.email && /@gmail\.com$/i.test(user.email) ? user.email : ''
  )
  const [color_primario, setColorPrimario] = useState('#7c5cff')
  const [color_libre, setColorLibre] = useState('')
  const [marca_icono, setMarcaIcono] = useState<BrandIconKey>('pulse')

  // Restore any saved progress from a previous, interrupted run (per user).
  const restored = useRef(false)
  useEffect(() => {
    if (!user?.id || restored.current) return
    restored.current = true
    void (async () => {
      const { data, error } = await supabase
        .from('onboarding_progreso')
        .select('paso_actual, datos')
        .eq('owner_id', user.id)
        .maybeSingle()
      if (error || !data) return
      const d = (data.datos ?? {}) as Record<string, unknown>
      setStep(typeof data.paso_actual === 'number' ? data.paso_actual : 0)
      if (d.perfil_tipo) setPerfilTipo(d.perfil_tipo as PerfilTipo)
      if (d.negocio_nombre) setNegocioNombre(d.negocio_nombre as string)
      if (d.negocio_desc) setNegocioDesc(d.negocio_desc as string)
      if (Array.isArray(d.servicios)) setServicios(d.servicios as string[])
      if (d.equipo_size) setEquipoSize(d.equipo_size as string)
      if (Array.isArray(d.objetivos)) setObjetivos(d.objetivos as string[])
      if (d.google_email) setGoogleEmail(d.google_email as string)
      if (d.color) setColorPrimario(d.color as string)
      if (d.marca_icono) setMarcaIcono(d.marca_icono as BrandIconKey)
    })()
  }, [user?.id, supabase])

  // Pre-fill the Google email from an OAuth (gmail) login — default "tester".
  // Pre-filled in the lazy useState initializer above; nothing to sync here.

  // Show when the user hasn't finished onboarding yet (unless they explicitly
  // dismissed it), OR whenever the user asks to reopen it from Configuración.
  const visible = ready && (onboardingOpen || (!onboarded && !onboarding_dismissed))

  const colorEfectivo = color_libre && color_libre !== CAMPO_LIBRE ? color_libre : color_primario

  const steps = useMemo(
    () => ['Tu perfil', 'Tu negocio', 'Tus servicios', 'Tu equipo', 'Tus objetivos', 'Tu Google', 'Tu color', 'Tu ícono', 'Listo'],
    []
  )

  // Persist the current draft (progress) to onboarding_progreso so a close doesn't lose it.
  const persistDraft = async (nextStep: number) => {
    if (!user?.id) return
    const datos = {
      perfil_tipo,
      negocio_nombre,
      negocio_desc,
      servicios,
      equipo_size,
      objetivos,
      google_email,
      color: colorEfectivo,
      marca_icono,
    }
    await supabase.from('onboarding_progreso').upsert(
      { owner_id: user.id, fase: 'identidad', paso_actual: nextStep, datos, completado: false, updated_at: new Date().toISOString() },
      { onConflict: 'owner_id' }
    )
  }

  const go = (s: number) => {
    const clamped = Math.max(0, Math.min(steps.length - 1, s))
    setStep(clamped)
    void persistDraft(clamped)
  }

  if (!visible) return null

  const hero = 'text-slate-900 dark:text-white'
  const sub = 'text-slate-500 dark:text-slate-400'

  const canNext = (() => {
    if (step === 0) return true
    if (step === 1) return negocio_nombre.trim().length > 0
    if (step === 2) return true
    if (step === 3) return true
    if (step === 4) return true
    if (step === 5) return true
    if (step === 6) return true
    if (step === 7) return true
    return true
  })()

  const toggleIn = (list: string[], set: React.Dispatch<React.SetStateAction<string[]>>, key: string) => {
    set(list.includes(key) ? list.filter((k) => k !== key) : [...list, key])
  }

  const finish = async () => {
    if (!user?.id) return
    setSaving(true)
    const { error } = await supabase.from('profiles').update({
      perfil_tipo,
      negocio_nombre: negocio_nombre.trim(),
      negocio_desc: negocio_desc.trim() || null,
      servicios,
      equipo_size,
      objetivos,
      google_email: google_email.trim() || null,
      color_primario: colorEfectivo,
      marca_icono,
      onboarded: true,
      onboarding_dismissed: false,
    }).eq('id', user.id)
    await supabase.from('onboarding_progreso').upsert(
      { owner_id: user.id, fase: 'identidad', paso_actual: steps.length - 1, datos: {}, completado: true, updated_at: new Date().toISOString() },
      { onConflict: 'owner_id' }
    )
    void error
    // Apply the chosen brand color to the live theme.
    await save({
      perfil_tipo,
      negocio_nombre: negocio_nombre.trim(),
      negocio_desc: negocio_desc.trim(),
      color_primario: colorEfectivo,
      marca_icono,
      onboarded: true,
      onboarding_dismissed: false,
    })
    closeOnboarding()
    // First-run only: hand off to the guided tour right as the quiz closes.
    let seen = false
    try { seen = localStorage.getItem(WELCOME_KEY) === '1' } catch { /* noop */ }
    if (!seen) tour.open()
    setSaving(false)
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md" aria-hidden />
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white dark:bg-[#12101c] shadow-2xl ring-1 ring-slate-900/5 dark:ring-white/10 animate-scale-in">
        {/* skip / close so the app is never blocked */}
        <button
          type="button"
          onClick={() => { void dismissOnboarding(); closeOnboarding() }}
          className="absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
          title="Omitir el cuestionario por ahora"
        >
          Omitir
        </button>

        {/* progress bar */}
        <div className="h-1 w-full bg-slate-200 dark:bg-white/10">
          <div
            className="h-full transition-all duration-500"
            style={{ width: `${((step + 1) / steps.length) * 100}%`, background: 'var(--primary)' }}
          />
        </div>

        <div className="p-6 sm:p-8 max-h-[88vh] overflow-y-auto">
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
                {step === 2 && '¿Qué servicios ofreces?'}
                {step === 3 && '¿Cuántos son en tu equipo?'}
                {step === 4 && '¿Qué quieres lograr?'}
                {step === 5 && 'Conecta tu Google'}
                {step === 6 && 'Elige tu color'}
                {step === 7 && 'Tu sello de marca'}
                {step === 8 && '¡Todo listo!'}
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

          {/* ---- STEP 1: business name + what u do ---- */}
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

          {/* ---- STEP 2: services (multi-select) ---- */}
          {step === 2 && (
            <div className="animate-fade-in">
              <p className={cn('mb-4 text-sm', sub)}>Marca todos los que apliquen. Luego puedes ajustarlos en Configuración.</p>
              <div className="grid grid-cols-2 gap-2.5">
                {SERVICIOS_OPCIONES.map((s) => {
                  const active = servicios.includes(s.key)
                  return (
                    <button
                      key={s.key}
                      onClick={() => toggleIn(servicios, setServicios, s.key)}
                      className={cn(
                        'flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-sm transition-all cursor-pointer',
                        active
                          ? 'border-[var(--primary)] bg-[var(--accent)] font-medium text-[var(--primary)]'
                          : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/20'
                      )}
                    >
                      {s.label}
                      {active && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* ---- STEP 3: team size ---- */}
          {step === 3 && (
            <div className="space-y-2.5 animate-fade-in">
              {EQUIPOS.map((e) => {
                const active = equipo_size === e.key
                return (
                  <button
                    key={e.key}
                    onClick={() => setEquipoSize(e.key)}
                    className={cn(
                      'flex w-full items-center justify-between rounded-2xl border p-3.5 text-left transition-all cursor-pointer',
                      active
                        ? 'border-[var(--primary)] bg-[var(--accent)] ring-2 ring-[var(--primary)]/30'
                        : 'border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                    )}
                  >
                    <span className={cn('text-sm font-medium', hero)}>{e.label}</span>
                    {active && <Check className="h-4 w-4 shrink-0 text-[var(--primary)]" />}
                  </button>
                )
              })}
            </div>
          )}

          {/* ---- STEP 4: objectives (multi-select) ---- */}
          {step === 4 && (
            <div className="animate-fade-in">
              <p className={cn('mb-4 text-sm', sub)}>¿Qué es lo que más quieres conseguir con Metrik·Lab?</p>
              <div className="grid grid-cols-2 gap-2.5">
                {OBJETIVOS_OPCIONES.map((o) => {
                  const active = objetivos.includes(o.key)
                  return (
                    <button
                      key={o.key}
                      onClick={() => toggleIn(objetivos, setObjetivos, o.key)}
                      className={cn(
                        'flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-sm transition-all cursor-pointer',
                        active
                          ? 'border-[var(--primary)] bg-[var(--accent)] font-medium text-[var(--primary)]'
                          : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/20'
                      )}
                    >
                      {o.label}
                      {active && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* ---- STEP 5: Google ---- */}
          {step === 5 && (
            <div className="space-y-4 animate-fade-in">
              <p className={cn('text-sm', sub)}>
                Nuestro calendario se sincroniza con Google. Si iniciaste sesión con un Gmail, ya lo detectamos.
              </p>
              <div>
                <label className={cn('mb-1.5 block text-sm font-medium', hero)}>Correo de Google para tu calendario</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="email"
                    value={google_email}
                    onChange={(e) => setGoogleEmail(e.target.value)}
                    placeholder="tucorreo@gmail.com"
                    className="pl-9"
                  />
                </div>
              </div>
              <a
                href="/auth/google-calendar"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2.5 text-sm font-medium transition-all hover:bg-slate-100 dark:hover:bg-white/5"
              >
                <Calendar className="h-4 w-4" />
                Conectar Google Calendar
              </a>
              <p className={cn('text-xs', sub)}>
                Te pediremos permiso una sola vez. Podrás ver todos tus eventos de Google en el Calendario.
              </p>
            </div>
          )}

          {/* ---- STEP 6: brand color ---- */}
          {step === 6 && (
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

          {/* ---- STEP 7: brand icon ---- */}
          {step === 7 && (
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

          {/* ---- STEP 8: done ---- */}
          {step === 8 && (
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
              onClick={() => go(step - 1)}
              disabled={step === 0}
              className="gap-1.5"
            >
              <ChevronLeft className="h-4 w-4" /> Atrás
            </Button>
            {step < steps.length - 1 ? (
              <Button onClick={() => go(step + 1)} disabled={!canNext} className="gap-1.5">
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
