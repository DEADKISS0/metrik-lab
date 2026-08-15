'use client'

import { useTheme } from 'next-themes'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { getInitials } from '@/lib/utils'
import { Moon, Sun, Circle, Globe, Bell, LogOut, Settings } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'

export function Topbar() {
  const { theme, setTheme } = useTheme()
  const { locale, setLocale, t } = useApp()
  const { user } = useAuth()
  const router = useRouter()
  const supabase = createClient()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [mounted, setMounted] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  const themes = [
    { value: 'light', icon: Sun, label: t.configuracion.modoClaro },
    { value: 'dark', icon: Moon, label: t.configuracion.modoOscuro },
    { value: 'black', icon: Circle, label: t.configuracion.modoNegro },
  ]

  return (
    <header className="h-16 border-b bg-card flex items-center justify-between px-6 shrink-0">
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-semibold hidden sm:block">{t.nav.dashboard}</h1>
      </div>

      <div className="flex items-center gap-2">
        {/* Theme switcher */}
        {mounted && themes.map(({ value, icon: Icon, label }) => (
          <Button
            key={value}
            variant={theme === value ? 'secondary' : 'ghost'}
            size="icon"
            onClick={() => setTheme(value)}
            title={label}
            className="h-9 w-9"
          >
            <Icon className="h-4 w-4" />
          </Button>
        ))}

        {/* Language switcher */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setLocale(locale === 'es' ? 'en' : 'es')}
          title={locale === 'es' ? t.configuracion.inglés : t.configuracion.español}
          className="h-9 w-9"
        >
          <Globe className="h-4 w-4" />
          <span className="text-xs font-mono ml-0.5">{locale.toUpperCase()}</span>
        </Button>

        {/* Notifications */}
        <Button variant="ghost" size="icon" className="h-9 w-9 relative">
          <Bell className="h-4 w-4" />
          <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-destructive text-[10px] text-white flex items-center justify-center">
            0
          </span>
        </Button>

        {/* User avatar */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-muted transition-colors cursor-pointer"
          >
            <div className="h-8 w-8 rounded-full bg-gold/20 flex items-center justify-center text-gold text-sm font-semibold">
              {user?.user_metadata?.avatar_url ? (
                <img
                  src={user.user_metadata.avatar_url}
                  alt=""
                  className="h-8 w-8 rounded-full object-cover"
                />
              ) : (
                getInitials(user?.user_metadata?.full_name || user?.email || 'U')
              )}
            </div>
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border bg-card shadow-lg animate-scale-in z-50">
              <div className="p-3 border-b">
                <p className="text-sm font-medium">{user?.user_metadata?.full_name || 'Usuario'}</p>
                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
              </div>
              <div className="p-1">
                <button
                  onClick={() => { router.push('/dashboard/configuracion'); setShowUserMenu(false) }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm rounded-lg hover:bg-muted transition-colors cursor-pointer"
                >
                  <Settings className="h-4 w-4" />
                  {t.nav.configuracion}
                </button>
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm rounded-lg hover:bg-destructive/10 text-destructive transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  {t.nav.cerrarSesion}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

