'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { useFetch } from '@/hooks/use-fetch'
import { usePersonalization } from '@/contexts/PersonalizationContext'
import type { BugReport, Profile } from '@/lib/types'
import { PageHeader } from '@/components/shared/page-header'
import { Reveal } from '@/components/shared/reveal'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatDateTime } from '@/lib/utils'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Globe, Bell, Link as LinkIcon, Check, User, Bug, Trash2, Sun, Moon, Monitor, ArrowUp, ArrowDown, RotateCcw, LayoutGrid, Briefcase, Target, Users, Paintbrush, ShieldCheck as ShieldIcon } from 'lucide-react'
import toast from 'react-hot-toast'

type NotificationPref = Profile['notification_pref']
type Language = Profile['language']

// Sidebar items the user may reorder (same keys the Sidebar renders).
const SIDEBAR_ITEMS: { key: string; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'calendario', label: 'Calendario' },
  { key: 'clientes', label: 'Clientes' },
  { key: 'proyectos', label: 'Proyectos' },
  { key: 'equipo', label: 'Equipo' },
  { key: 'gastos', label: 'Gastos' },
  { key: 'reportes', label: 'Reportes' },
  { key: 'importar', label: 'Importar' },
]
const DEFAULT_SIDEBAR_ORDER = SIDEBAR_ITEMS.map((i) => i.key)

function move<T>(arr: T[], from: number, to: number): T[] {
  if (to < 0 || to >= arr.length) return arr
  const next = [...arr]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

const TIPO_LABELS: Record<string, string> = {
  persona: 'Persona',
  emprendedor: 'Emprendedor/a',
  agencia_pequena: 'Agencia pequeña',
  empresa: 'Empresa',
}

function labelPerfilTipo(v: string | null): string {
  return (v && TIPO_LABELS[v]) || v || '—'
}

const SERVICIO_LABELS: Record<string, string> = {
  diseno: 'Diseño',
  foto_video: 'Foto / Video',
  web: 'Desarrollo web',
  marketing: 'Marketing / Pauta',
  social: 'Redes sociales',
  consultoria: 'Consultoría',
  copy: 'Copywriting',
  edicion: 'Edición / Post',
}

function labelServicios(list: string[]): string {
  return list.map((s) => SERVICIO_LABELS[s] ?? s).join(', ')
}

const EQUIPO_LABELS: Record<string, string> = {
  solo: 'Solo yo',
  pareja: 'Somos 2',
  pequeno: '3 - 5 personas',
  mediano: '6 - 15 personas',
  grande: '+15 personas',
}
function labelEquipo(v: string | null): string {
  return (v && EQUIPO_LABELS[v]) || v || '—'
}

function SummaryItem({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: React.ReactNode
}) {
  return (
    <li className="flex items-start gap-2.5">
      <Icon className="h-4 w-4 shrink-0 text-muted-foreground mt-0.5" />
      <span className="min-w-0">
        <span className="block text-[11px] font-medium text-muted-foreground">{label}</span>
        <span className="block text-sm text-foreground leading-snug">{value}</span>
      </span>
    </li>
  )
}

export default function ConfiguracionPage() {
  const { t, setLocale } = useApp()
  const { user } = useAuth()
  const supabase = createClient()
  const { theme, setTheme } = useTheme()
  const router = useRouter()

  const [fullName, setFullName] = useState('')
  const [notificationPref, setNotificationPref] = useState<NotificationPref>('popup')
  const [language, setLanguage] = useState<Language>('es')
  const [saving, setSaving] = useState(false)
  const [showGcHint, setShowGcHint] = useState(false)
  const { sidebar_order: savedOrder, save: savePersonalization, openOnboarding, onboarded, onboardingOpen } = usePersonalization()
  const [order, setOrder] = useState<string[]>(
    Array.isArray(savedOrder) && savedOrder.length > 0 ? savedOrder : DEFAULT_SIDEBAR_ORDER
  )

const uid = user?.id

const fetcher = useCallback(async () => {
    if (!uid) return null
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle()
    if (error) throw new Error(error.message)
    return data
  }, [uid, supabase])

  const { data: profile, loading, error, reload } = useFetch(fetcher, [user?.id])

  // ---- Bug reports ----
  const reportsFetcher = useCallback(async () => {
    if (!uid) return [] as BugReport[]
    const { data, error: reportsError } = await supabase
      .from('bug_reports')
      .select('*')
      .eq('owner_id', uid)
      .order('created_at', { ascending: false })
    if (reportsError) throw new Error(reportsError.message)
    return data
  }, [uid, supabase])

  const { data: reports, loading: reportsLoading, reload: reloadReports } = useFetch(reportsFetcher, [user?.id])

  // ---- Google Calendar connection state ----
  const googleFetcher = useCallback(async () => {
    if (!uid) return null
    const { data } = await supabase
      .from('google_tokens')
      .select('calendar_email, updated_at')
      .eq('owner_id', uid)
      .maybeSingle()
    return data
  }, [uid, supabase])

  const { data: googleConn, reload: reloadGoogle } = useFetch(googleFetcher, [user?.id])

  const connectGoogle = () => router.push('/auth/google-calendar')

  const disconnectGoogle = async () => {
    if (!user?.id) return
    const { error: delErr } = await supabase.from('google_tokens').delete().eq('owner_id', user.id)
    if (delErr) { toast.error(delErr.message); return }
    toast.success(t.configuracion.desconectar)
    reloadGoogle()
  }

  /* eslint-disable react-hooks/set-state-in-effect -- sincroniza el perfil cargado con el estado del formulario */
  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? '')
      setNotificationPref(profile.notification_pref)
      setLanguage(profile.language)
    } else if (user) {
      setFullName(user.user_metadata?.full_name ?? '')
    }
    if (Array.isArray(savedOrder) && savedOrder.length > 0) {
      setOrder(savedOrder)
    }
  }, [profile, user, savedOrder])
  /* eslint-enable react-hooks/set-state-in-effect */

  // When the onboarding questionnaire is closed after editing, refresh the
  // profile summary so the saved data is always up to date.
  const wasOnboardingOpen = useRef(onboardingOpen)
  useEffect(() => {
    if (wasOnboardingOpen.current && !onboardingOpen) {
      reload()
    }
    wasOnboardingOpen.current = onboardingOpen
  }, [onboardingOpen, reload])

  const handleReportEstado = async (report: BugReport, estado: BugReport['estado']) => {
    const { error: updateError } = await supabase.from('bug_reports').update({ estado }).eq('id', report.id)
    if (updateError) {
      toast.error(updateError.message)
      return
    }
    toast.success(t.bugs.actualizado)
    reloadReports()
  }

  const handleReportDelete = async (report: BugReport) => {
    if (!window.confirm(t.common.eliminar + '?')) return
    const { error: deleteError } = await supabase.from('bug_reports').delete().eq('id', report.id)
    if (deleteError) {
      toast.error(deleteError.message)
      return
    }
    reloadReports()
  }

  const ESTADOS: { value: BugReport['estado']; label: string }[] = [
    { value: 'nuevo', label: t.bugs.estadoNuevo },
    { value: 'en_revision', label: t.bugs.estadoRevision },
    { value: 'resuelto', label: t.bugs.estadoResuelto },
    { value: 'cerrado', label: t.bugs.estadoCerrado },
  ]

  const handleSave = async () => {
    if (!user?.id) return
    setSaving(true)
    try {
      const payload = {
        id: user.id,
        full_name: fullName.trim() || null,
        notification_pref: notificationPref,
        language,
      }

      const { error: upsertError } = await supabase.from('profiles').upsert(payload)
      if (upsertError) throw upsertError

      setLocale(language)
      toast.success(t.configuracion.guardado)
      reload()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t.common.error)
    } finally {
      setSaving(false)
    }
  }

  const handleSaveOrder = async () => {
    try {
      await savePersonalization({ sidebar_order: order })
      toast.success('Orden del menú actualizado')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t.common.error)
    }
  }

  const notifOptions: { value: NotificationPref; label: string; desc: string }[] = [
    { value: 'popup', label: t.configuracion.notificacionesPopup, desc: 'Recibe alertas en la página' },
    { value: 'email', label: t.configuracion.notificacionesEmail, desc: 'Recibe alertas por correo' },
    { value: 'both', label: t.configuracion.notificacionesAmbas, desc: 'Recibe en la página y por correo' },
    { value: 'none', label: t.configuracion.sinNotificaciones, desc: 'No recibir notificaciones' },
  ]

  if (error) {
    return <div className="glass-panel rounded-2xl p-8 text-center text-destructive">{error}</div>
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title={t.configuracion.titulo} subtitle={t.configuracion.subtitulo} />

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : (
        <Reveal className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Profile */}
          <div className="glass-panel glass-panel-hover card-lift rounded-2xl p-5">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <User className="h-5 w-5 text-primary" />
              {t.configuracion.perfil}
            </h2>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Nombre completo</Label>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={user?.email ?? ''}
                />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input value={user?.email ?? ''} disabled className="opacity-60" />
              </div>

              {/* Saved profile summary (always editable) */}
              <div className="rounded-xl border border-border/50 bg-muted/20 p-3 space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                  <ShieldIcon className="h-3.5 w-3.5 text-primary" /> Tu perfil guardado
                </p>
                {!onboarded ? (
                  <p className="text-xs text-muted-foreground">
                    Aún no has completado el cuestionario inicial. Cuéntanos quién eres para personalizar tu panel.
                  </p>
                ) : (
                  <ul className="space-y-2 text-sm">
                    <SummaryItem
                      icon={User}
                      label="Tipo"
                      value={labelPerfilTipo(profile?.perfil_tipo ?? '')}
                    />
                    <SummaryItem
                      icon={Briefcase}
                      label="Negocio"
                      value={[profile?.negocio_nombre, profile?.negocio_desc].filter(Boolean).join(' · ') || '—'}
                    />
                    <SummaryItem
                      icon={Target}
                      label="Servicios"
                      value={Array.isArray(profile?.servicios) && profile!.servicios!.length ? labelServicios(profile!.servicios as string[]) : '—'}
                    />
                    <SummaryItem
                      icon={Users}
                      label="Equipo"
                      value={profile?.equipo_size ? labelEquipo(profile.equipo_size) : '—'}
                    />
                    <SummaryItem
                      icon={Paintbrush}
                      label="Color"
                      value={<span className="inline-flex items-center gap-2"><span className="h-3.5 w-3.5 rounded-full ring-1 ring-black/10" style={{ background: profile?.color_primario ?? 'var(--primary)' }} />{profile?.color_primario ?? '—'}</span>}
                    />
                  </ul>
                )}
              </div>

              <Button
                variant="outline"
                size="sm"
                className="w-full gap-1.5 text-xs animate-rise"
                onClick={openOnboarding}
              >
                <User className="h-3.5 w-3.5" />
                {onboarded ? 'Editar mi perfil y datos' : 'Completar mi perfil'}
              </Button>
            </div>
          </div>

          {/* Language */}
          <div className="glass-panel rounded-2xl p-5">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Globe className="h-5 w-5 text-primary" />
              {t.configuracion.idioma}
            </h2>
            <div className="space-y-3">
              {([
                { value: 'es' as const, label: t.configuracion.español, desc: 'Interfaz en español' },
                { value: 'en' as const, label: t.configuracion.inglés, desc: 'Interface in English' },
              ]).map(({ value, label, desc }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setLanguage(value)}
                  className={`flex items-center gap-3 w-full p-3 rounded-xl border transition-all cursor-pointer ${
                    language === value
                      ? 'border-primary bg-primary/10'
                      : 'border-border/50 hover:border-primary/50 hover:bg-muted/30'
                  }`}
                >
                  <div className="h-5 w-5 rounded flex items-center justify-center text-xs font-bold shrink-0 bg-muted">
                    {value.toUpperCase()}
                  </div>
                  <div className="text-left flex-1">
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground">{desc}</p>
                  </div>
                  {language === value && <Check className="h-4 w-4 text-primary" />}
                </button>
              ))}
            </div>
          </div>

          {/* Notifications */}
          <div className="glass-panel rounded-2xl p-5">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Bell className="h-5 w-5 text-primary" />
              {t.configuracion.notificaciones}
            </h2>
            <div className="space-y-3">
              {notifOptions.map(({ value, label, desc }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setNotificationPref(value)}
                  className={`flex items-center gap-3 w-full p-3 rounded-xl border transition-all cursor-pointer ${
                    notificationPref === value
                      ? 'border-primary bg-primary/10'
                      : 'border-border/50 hover:border-primary/50 hover:bg-muted/30'
                  }`}
                >
                  <Bell className="h-5 w-5 shrink-0" />
                  <div className="text-left flex-1">
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground">{desc}</p>
                  </div>
                  {notificationPref === value && <Check className="h-4 w-4 text-primary" />}
                </button>
              ))}
            </div>
          </div>

          {/* Theme */}
          <div className="glass-panel rounded-2xl p-5">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <span className="text-primary"><Sun className="h-5 w-5" /></span>
              {t.configuracion.temas}
            </h2>
            <div className="space-y-3">
              {([
                { value: 'dark', label: t.configuracion.modoOscuro, desc: t.configuracion.temaOscuroDesc, icon: Moon },
                { value: 'light', label: t.configuracion.modoClaro, desc: t.configuracion.temaClaroDesc, icon: Sun },
                { value: 'system', label: t.configuracion.temaSistema, desc: t.configuracion.temaSistemaDesc, icon: Monitor },
              ] as const).map(({ value, label, desc, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setTheme(value)}
                  className={`flex items-center gap-3 w-full p-3 rounded-xl border transition-all cursor-pointer ${
                    theme === value
                      ? 'border-primary bg-primary/10'
                      : 'border-border/50 hover:border-primary/50 hover:bg-muted/30'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0 text-primary" />
                  <div className="text-left flex-1">
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground">{desc}</p>
                  </div>
                  {theme === value && <Check className="h-4 w-4 text-primary" />}
                </button>
              ))}
            </div>
          </div>

          {/* Sidebar order */}
          <div className="glass-panel rounded-2xl p-5 lg:row-span-2">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-1">
              <LayoutGrid className="h-5 w-5 text-primary" />
              {t.configuracion.menuOrden}
            </h2>
            <p className="text-xs text-muted-foreground mb-4">
              Reordena las secciones del menú lateral. Cambios visibles al guardar.
            </p>
            <div className="space-y-2">
              {order.map((key, idx) => {
                const item = SIDEBAR_ITEMS.find((s) => s.key === key)
                const label = item?.label ?? key
                return (
                  <div
                    key={key}
                    className="flex items-center gap-2 rounded-xl border border-border/50 bg-muted/20 px-3 py-2.5"
                  >
                    <span className="text-xs font-mono text-muted-foreground w-5 tabular-nums">{idx + 1}</span>
                    <span className="text-sm font-medium flex-1 truncate">{label}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setOrder((o) => move(o, idx, idx - 1))}
                        disabled={idx === 0}
                        aria-label={`Mover ${label} arriba`}
                        className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setOrder((o) => move(o, idx, idx + 1))}
                        disabled={idx === order.length - 1}
                        aria-label={`Mover ${label} abajo`}
                        className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="flex items-center justify-between mt-4 gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground gap-1.5"
                onClick={() => setOrder(DEFAULT_SIDEBAR_ORDER)}
              >
                <RotateCcw className="h-4 w-4" />
                Restaurar orden
              </Button>
              <Button size="sm" onClick={handleSaveOrder}>Guardar orden</Button>
            </div>
          </div>

          {/* Google Calendar */}
          <div className="glass-panel rounded-2xl p-5">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <LinkIcon className="h-5 w-5 text-primary" />
              {t.configuracion.googleCalendar}
            </h2>
            <div className="flex items-center justify-between p-4 rounded-xl border border-border/50 bg-muted/20">
              <div className="min-w-0">
                <p className="text-sm font-medium">Google Calendar</p>
                <p className="text-xs text-muted-foreground truncate">
                  {googleConn?.calendar_email ?? t.configuracion.noConectado}
                </p>
              </div>
              {googleConn ? (
                <Button variant="outline" size="sm" onClick={disconnectGoogle}>
                  {t.configuracion.desconectar}
                </Button>
              ) : (
                <Button size="sm" onClick={connectGoogle}>
                  {t.configuracion.conectar}
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              {t.calendario.conectarDescripcion}
            </p>
            {!googleConn && (
              <button
                type="button"
                onClick={() => setShowGcHint((v) => !v)}
                className="mt-2 text-[11px] text-primary underline-offset-2 hover:underline cursor-pointer"
              >
                {showGcHint ? 'Ocultar ayuda de conexión' : '¿Google te muestra «acceso bloqueado» o «solicitud no válida»? Solución'}
              </button>
            )}
            {!googleConn && showGcHint && (
              <div className="mt-2 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] p-3 space-y-1.5 text-xs text-amber-700 dark:text-amber-300/90">
                <p className="font-semibold">Registra esta URI de redirección en tu OAuth Client de tipo Web:</p>
                <code className="block rounded-lg border border-amber-500/30 bg-white/60 dark:bg-black/20 px-2.5 py-1.5 font-mono text-[11px] whitespace-nowrap overflow-x-auto">
                  {typeof window !== 'undefined' ? `${window.location.origin}/auth/google-calendar/callback` : '/auth/google-calendar/callback'}
                </code>
                <p>Y si solo puedes conectar ciertos correos, añádelos en «Test users» (OAuth consent screen), o publica la app a Producción para que cualquiera conecte.</p>
              </div>
            )}
          </div>
        </Reveal>
      )}

      {/* Bug reports */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-border/50 flex items-center gap-2">
          <Bug className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">{t.configuracion.reportesBugs}</h2>
          {!reportsLoading && reports && (
            <span className="text-xs text-muted-foreground ml-auto">{reports.length}</span>
          )}
        </div>
        {reportsLoading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        ) : !reports?.length ? (
          <p className="p-5 text-sm text-muted-foreground text-center">{t.bugs.sinReportes}</p>
        ) : (
          <div className="divide-y divide-border/40">
            {reports.map((report) => (
              <div key={report.id} className="p-4 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{report.descripcion}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDateTime(report.created_at)}
                    {report.url ? ` · ${report.url}` : ''}
                  </p>
                  {report.screenshot && (
                    <Image
                      src={report.screenshot}
                      alt="Pantallazo del bug"
                      width={160}
                      height={96}
                      unoptimized
                      className="mt-2 rounded-lg border border-border/50 w-40 max-h-24 object-cover object-top bg-black/30 cursor-zoom-in"
                      onClick={() => window.open(report.screenshot!, '_blank')}
                    />
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Select value={report.estado} onValueChange={(v) => handleReportEstado(report, v as BugReport['estado'])}>
                    <SelectTrigger className="w-32 h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ESTADOS.map((e) => (
                        <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleReportDelete(report)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving || loading} className="gap-2">
          {saving ? t.common.cargando : t.common.guardar}
        </Button>
      </div>
    </div>
  )
}
