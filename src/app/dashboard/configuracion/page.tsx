'use client'

import { useCallback, useEffect, useState } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { useFetch } from '@/hooks/use-fetch'
import type { Profile } from '@/lib/types'
import { PageHeader } from '@/components/shared/page-header'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Globe, Bell, Link as LinkIcon, Check, User } from 'lucide-react'
import toast from 'react-hot-toast'

type NotificationPref = Profile['notification_pref']
type Language = Profile['language']

export default function ConfiguracionPage() {
  const { t, setLocale } = useApp()
  const { user } = useAuth()
  const supabase = createClient()

  const [fullName, setFullName] = useState('')
  const [notificationPref, setNotificationPref] = useState<NotificationPref>('popup')
  const [language, setLanguage] = useState<Language>('es')
  const [saving, setSaving] = useState(false)

  const fetcher = useCallback(async () => {
    if (!user?.id) return null
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle()
    if (error) throw new Error(error.message)
    return data
  }, [user?.id, supabase])

  const { data: profile, loading, error, reload } = useFetch(fetcher, [user?.id])

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? '')
      setNotificationPref(profile.notification_pref)
      setLanguage(profile.language)
    } else if (user) {
      setFullName(user.user_metadata?.full_name ?? '')
    }
  }, [profile, user])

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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Profile */}
          <div className="glass-panel rounded-2xl p-5">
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

          {/* Google Calendar placeholder */}
          <div className="glass-panel rounded-2xl p-5">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <LinkIcon className="h-5 w-5 text-primary" />
              {t.configuracion.googleCalendar}
            </h2>
            <div className="flex items-center justify-between p-4 rounded-xl border border-border/50 bg-muted/20">
              <div>
                <p className="text-sm font-medium">Google Calendar</p>
                <p className="text-xs text-muted-foreground">{t.configuracion.noConectado}</p>
              </div>
              <Button variant="outline" size="sm" disabled>
                {t.configuracion.conectar}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              {t.calendario.conectarDescripcion}
            </p>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={saving || loading} className="gap-2">
          {saving ? t.common.cargando : t.common.guardar}
        </Button>
      </div>
    </div>
  )
}
