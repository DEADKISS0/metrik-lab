'use client'

import { usePathname, useRouter } from 'next/navigation'
import Image from 'next/image'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { getInitials } from '@/lib/utils'
import { Globe, LogOut, Settings, Menu, Sun, Moon } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useState, useEffect, useRef } from 'react'
import { useTheme } from 'next-themes'
import { useSidebar } from '@/contexts/SidebarContext'
import { NotificationsMenu } from '@/components/layout/NotificationsMenu'

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/dashboard/clientes': 'Clientes',
  '/dashboard/proyectos': 'Proyectos',
  '/dashboard/calendario': 'Calendario',
  '/dashboard/equipo': 'Equipo',
  '/dashboard/gastos': 'Gastos',
  '/dashboard/reportes': 'Reportes',
  '/dashboard/importar': 'Importar',
  '/dashboard/configuracion': 'Configuración',
}

export function Topbar() {
  const pathname = usePathname()
  const { locale, setLocale, t } = useApp()
  const { user } = useAuth()
  const router = useRouter()
  const supabase = createClient()
  const { setMobileOpen } = useSidebar()
  const { resolvedTheme, setTheme } = useTheme()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const pageTitle = PAGE_TITLES[pathname ?? ''] ?? 'Dashboard'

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

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-border/60 bg-background/55 backdrop-blur-xl flex items-center justify-between gap-3 px-4 sm:px-6 shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden h-9 w-9 shrink-0 focus-ring"
          onClick={() => setMobileOpen(true)}
          aria-label="Abrir menú"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="flex flex-col min-w-0">
          <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight truncate">{pageTitle}</h1>
          <div className="hairline w-20 sm:w-24 mt-1 opacity-70" />
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 ml-auto shrink-0">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setLocale(locale === 'es' ? 'en' : 'es')}
          title={locale === 'es' ? t.configuracion.inglés : t.configuracion.español}
          className="h-9 w-9 focus-ring"
        >
          <Globe className="h-4 w-4" />
          <span className="text-xs font-mono ml-0.5 hidden sm:inline">{locale.toUpperCase()}</span>
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          title={resolvedTheme === 'dark' ? t.configuracion.modoClaro : t.configuracion.modoOscuro}
          aria-label={resolvedTheme === 'dark' ? t.configuracion.modoClaro : t.configuracion.modoOscuro}
          className="h-9 w-9 focus-ring"
        >
          {!resolvedTheme ? <span className="h-4 w-4" /> : resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        <NotificationsMenu />

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-muted/50 transition-colors cursor-pointer"
          >
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-white text-sm font-semibold shadow-md shadow-primary/30">
              {user?.user_metadata?.avatar_url ? (
                <Image
                  src={user.user_metadata.avatar_url}
                  alt=""
                  width={32}
                  height={32}
                  unoptimized
                  className="h-8 w-8 rounded-full object-cover"
                />
              ) : (
                getInitials(user?.user_metadata?.full_name || user?.email || 'U')
              )}
            </div>
          </button>

          {showUserMenu && (
            <div className="absolute right-0 top-full mt-2 w-56 glass-panel rounded-xl shadow-2xl animate-scale-in z-50">
              <div className="p-3 border-b border-border/50">
                <p className="text-sm font-medium">{user?.user_metadata?.full_name || 'Usuario'}</p>
                <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
              </div>
              <div className="p-1">
                <button
                  onClick={() => { router.push('/dashboard/configuracion'); setShowUserMenu(false) }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-sm rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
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
