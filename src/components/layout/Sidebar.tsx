'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { cn, getInitials } from '@/lib/utils'
import { useApp } from '@/contexts/AppContext'
import { useSidebar } from '@/contexts/SidebarContext'
import { useAuth } from '@/contexts/AuthContext'
import { usePersonalization } from '@/contexts/PersonalizationContext'
import { createClient } from '@/lib/supabase/client'
import { LogoMark } from '@/components/brand/logo-mark'
import {
  LayoutDashboard, Users, FolderKanban, Calendar, UserCog,
  Receipt, BarChart3, Settings, ChevronLeft, ChevronRight, Upload, LogOut, ShieldCheck, X
} from 'lucide-react'
import { useIsAdmin } from '@/hooks/use-is-admin'

type IconType = typeof LayoutDashboard

interface NavItem {
  key: string
  href: string
  label: string
  icon: IconType
  /** section grouping label */
  section: string
}

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useApp()
  const { user } = useAuth()
  const supabase = createClient()
  const { collapsed, setCollapsed, mobileOpen, setMobileOpen, isMobile, ready: readyMobile } = useSidebar()
  const { sidebar_order, ready } = usePersonalization()
  const { isAdmin } = useIsAdmin()

  // Canonical, flat catalog of nav items (kept in section order).
  const baseItems: NavItem[] = [
    { key: 'dashboard', href: '/dashboard', label: t.nav.dashboard, icon: LayoutDashboard, section: 'principal' },
    { key: 'calendario', href: '/dashboard/calendario', label: t.nav.calendario, icon: Calendar, section: 'principal' },
    { key: 'clientes', href: '/dashboard/clientes', label: t.nav.clientes, icon: Users, section: 'gestion' },
    { key: 'proyectos', href: '/dashboard/proyectos', label: t.nav.proyectos, icon: FolderKanban, section: 'gestion' },
    { key: 'equipo', href: '/dashboard/equipo', label: t.nav.equipo, icon: UserCog, section: 'gestion' },
    { key: 'gastos', href: '/dashboard/gastos', label: t.nav.gastos, icon: Receipt, section: 'gestion' },
    { key: 'reportes', href: '/dashboard/reportes', label: t.nav.reportes, icon: BarChart3, section: 'gestion' },
    { key: 'importar', href: '/dashboard/importar', label: 'Importar', icon: Upload, section: 'gestion' },
    { key: 'config', href: '/dashboard/configuracion', label: t.nav.configuracion, icon: Settings, section: 'config' },
  ]

  // Admin-only entry is pinned at the top of the Config group so it never
  // participates in user reordering and never flashes before the role loads.
  const adminItem: NavItem | null = isAdmin
    ? { key: 'admin', href: '/dashboard/admin', label: 'Incidencias', icon: ShieldCheck, section: 'config' }
    : null
  const allItems: NavItem[] = adminItem
    ? [adminItem, ...baseItems]
    : baseItems

  // Reorder the user-facing nav (everything except the pinned Configuracion item)
  // according to sidebar_order when present; otherwise the default order wins.
  // We only apply the persisted order once the personalization has loaded from the
  // DB (`ready`), so the server and client first paints are identical. Applying it
  // during SSR would mismatch the client (which still has the default) and trigger
  // a React hydration warning.
  const persisted = ready && Array.isArray(sidebar_order) && sidebar_order.length > 0
  const order = persisted
    ? sidebar_order
    : allItems.filter((i) => i.section !== 'config').map((i) => i.key)

  // Non-config items follow the user's (or default) order; all Config-group items
  // (Incidencias admin entry + Configuración) are pinned and keep their order.
  const nonConfig = allItems
    .filter((i) => i.section !== 'config')
    .sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))
  const configItems = allItems.filter((i) => i.section === 'config')
  const navItems: NavItem[] = [...nonConfig, ...configItems]

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  // Effective collapsed state: forced open width on mobile drawer. Mobile mode
  // only applies once the viewport query has resolved on the client (`ready`),
  // so the server and first client paints stay identical (no hydration flash).
  const isMobileEffective = readyMobile && isMobile
  const isClosedOnMobile = isMobileEffective ? !mobileOpen : collapsed

  return (
    <>
      {/* Mobile overlay */}
      {isMobileEffective && mobileOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm animate-fade-in cursor-default"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={cn(
          'fixed left-0 top-0 z-50 flex h-screen flex-col border-r border-border/50 transition-all duration-300 glass-panel',
          isMobileEffective
            ? mobileOpen
              ? 'w-64 translate-x-0'
              : 'w-64 -translate-x-full'
            : collapsed
              ? 'w-[72px]'
              : 'w-64'
        )}
      >
        {isMobileEffective && mobileOpen && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="absolute right-3 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/40 cursor-pointer"
            aria-label="Cerrar menú"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <div className="flex items-center gap-3 px-4 h-16 border-b border-border/50 shrink-0">
          <LogoMark className="h-9 w-9 shrink-0 brand-aura" />
          {!isClosedOnMobile && (
            <span className="font-display font-bold text-lg tracking-tight">
              Metrik<span className="text-primary">·</span>Lab
            </span>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-4">
          {navItems.map((item, i) => {
            const prev = navItems[i - 1]
            const showHeader = !isClosedOnMobile && (!prev || prev.section !== item.section)
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname?.startsWith(item.href))
            return (
              <div key={item.key} onClick={isMobileEffective ? () => setMobileOpen(false) : undefined}>
                {showHeader && (
                  <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
                    {item.section === 'config' ? t.nav.configuracion : item.section === 'principal' ? t.nav.dashboard : t.nav.clientes}
                  </p>
                )}
                <Link
                  href={item.href}
                  className={cn(
                    'nav-item flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                    isActive
                      ? 'nav-item-active text-foreground ring-1 ring-primary/20'
                      : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
                  )}
                  title={isClosedOnMobile ? item.label : undefined}
                >
                  <item.icon
                    className={cn('h-5 w-5 shrink-0 transition-colors', isActive ? 'text-primary' : '')}
                  />
                  {!isClosedOnMobile && <span>{item.label}</span>}
                </Link>
              </div>
            )
          })}
        </nav>

        {/* User profile */}
        <div className="border-t border-border/50 shrink-0">
          {!isClosedOnMobile && (
            <div className="flex items-center gap-3 px-4 py-3">
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-white text-xs font-semibold shrink-0">
                {getInitials(user?.user_metadata?.full_name || user?.email || 'U')}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{user?.user_metadata?.full_name || 'Usuario'}</p>
                <p className="text-[11px] text-muted-foreground truncate">{user?.email}</p>
              </div>
              <button
                onClick={handleSignOut}
                className="text-muted-foreground hover:text-destructive transition-colors cursor-pointer shrink-0"
                title={t.nav.cerrarSesion}
                aria-label={t.nav.cerrarSesion}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
          <button
            onClick={() => (isMobileEffective ? setMobileOpen(false) : setCollapsed(!collapsed))}
            className="flex items-center justify-center h-11 border-t border-border/50 hover:bg-muted/30 transition-colors cursor-pointer w-full"
            aria-label={isMobileEffective ? 'Close sidebar' : collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isMobileEffective ? (
              <X className="h-4 w-4" />
            ) : collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>
      </aside>
    </>
  )
}
