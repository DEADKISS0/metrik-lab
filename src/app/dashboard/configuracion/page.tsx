'use client'

import { useApp } from '@/contexts/AppContext'
import { useTheme } from 'next-themes'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Moon, Sun, Circle, Globe, Bell, Link as LinkIcon, Check } from 'lucide-react'
import { useState, useEffect } from 'react'

export default function ConfiguracionPage() {
  const { t, locale, setLocale } = useApp()
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => setMounted(true), [])

  const handleSave = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t.configuracion.titulo}</h1>
        <p className="text-muted-foreground mt-1">{t.configuracion.subtitulo}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Theme */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {mounted && theme === 'light' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              {t.configuracion.temas}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { value: 'light', icon: Sun, label: t.configuracion.modoClaro, desc: 'Fondo claro, texto oscuro' },
              { value: 'dark', icon: Moon, label: t.configuracion.modoOscuro, desc: 'Fondo oscuro, texto claro' },
              { value: 'black', icon: Circle, label: t.configuracion.modoNegro, desc: 'Fondo puro negro' },
            ].map(({ value, icon: Icon, label, desc }) => (
              <button
                key={value}
                onClick={() => setTheme(value)}
                className={`flex items-center gap-3 w-full p-3 rounded-lg border transition-all cursor-pointer ${
                  mounted && theme === value
                    ? 'border-gold bg-gold/5'
                    : 'border-border hover:border-gold/50 hover:bg-muted/50'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <div className="text-left flex-1">
                  <p className="text-sm font-medium">{label}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
                {mounted && theme === value && <Check className="h-4 w-4 text-gold" />}
              </button>
            ))}
          </CardContent>
        </Card>

        {/* Language */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              {t.configuracion.idioma}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { value: 'es' as const, label: 'Español', desc: 'Interfaz en español' },
              { value: 'en' as const, label: 'English', desc: 'Interface in English' },
            ].map(({ value, label, desc }) => (
              <button
                key={value}
                onClick={() => setLocale(value)}
                className={`flex items-center gap-3 w-full p-3 rounded-lg border transition-all cursor-pointer ${
                  locale === value
                    ? 'border-gold bg-gold/5'
                    : 'border-border hover:border-gold/50 hover:bg-muted/50'
                }`}
              >
                <div className="h-5 w-5 rounded flex items-center justify-center text-xs font-bold shrink-0 bg-muted">
                  {value.toUpperCase()}
                </div>
                <div className="text-left flex-1">
                  <p className="text-sm font-medium">{label}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
                {locale === value && <Check className="h-4 w-4 text-gold" />}
              </button>
            ))}
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              {t.configuracion.notificaciones}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { value: 'popup', label: t.configuracion.notificacionesPopup, desc: 'Recibe alertas en la página' },
              { value: 'email', label: t.configuracion.notificacionesEmail, desc: 'Recibe alertas por correo' },
              { value: 'both', label: t.configuracion.notificacionesAmbas, desc: 'Recibe en la página y por correo' },
              { value: 'none', label: t.configuracion.sinNotificaciones, desc: 'No recibir notificaciones' },
            ].map(({ value, label, desc }) => (
              <button
                key={value}
                className="flex items-center gap-3 w-full p-3 rounded-lg border border-border hover:border-gold/50 hover:bg-muted/50 transition-all cursor-pointer"
              >
                <Bell className="h-5 w-5 shrink-0" />
                <div className="text-left flex-1">
                  <p className="text-sm font-medium">{label}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
              </button>
            ))}
          </CardContent>
        </Card>

        {/* Google Calendar */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LinkIcon className="h-5 w-5" />
              {t.configuracion.googleCalendar}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 rounded-lg border border-border">
              <div>
                <p className="text-sm font-medium">Google Calendar</p>
                <p className="text-xs text-muted-foreground">{t.configuracion.noConectado}</p>
              </div>
              <Button variant="outline" size="sm">
                {t.configuracion.conectar}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Save button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} className="gap-2">
          {saved ? <Check className="h-4 w-4" /> : null}
          {saved ? t.configuracion.guardado : t.common.guardar}
        </Button>
      </div>
    </div>
  )
}
