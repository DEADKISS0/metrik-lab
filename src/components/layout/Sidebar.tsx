'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { cn, getInitials } from '@/lib/utils'
import { useApp } from '@/contexts/AppContext'
import { useSidebar } from '@/contexts/SidebarContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import {
  LayoutDashboard, Users, FolderKanban, Calendar, UserCog,
  Receipt, BarChart3, Settings, ChevronLeft, ChevronRight, Upload, Sparkles, LogOut
} from 'lucide-react'

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useApp()
  const { user } = useAuth()
  const supabase = createClient()
  const { collapsed, setCollapsed } = useSidebar()

  const sections: { label: string; items: { href: string; label: string; icon: typeof LayoutDashboard }[] }[] = [
    {
      label: t.nav.dashboard,
      items: [
        { href: '/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
        { href: '/dashboard/calendario', label: t.nav.calendario, icon: Calendar },
      ],
    },
    {
      label: t.nav.clientes,
      items: [
        { href: '/dashboard/clientes', label: t.nav.clientes, icon: Users },
        { href: '/dashboard/proyectos', label: t.nav.proyectos, icon: FolderKanban },
        { href: '/dashboard/equipo', label: t.nav.equipo, icon: UserCog },
        { href: '/dashboard/gastos', label: t.nav.gastos, icon: Receipt },
        { href: '/dashboard/reportes', label: t.nav.reportes, icon: BarChart3 },
        { href: '/dashboard/importar', label: 'Importar', icon: Upload },
      ],
    },
    {
      label: t.nav.configuracion,
      items: [
        { href: '/dashboard/configuracion', label: t.nav.configuracion, icon: Settings },
      ],
    },
  ]

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 h-screen glass-panel border-r border-border/50 transition-all duration-300 flex flex-col',
        collapsed ? 'w-[72px]' : 'w-64'
      )}
    >
      <div className="flex items-center gap-3 px-4 h-16 border-b border-border/50 shrink-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-fuchsia-600 flex items-center justify-center shrink-0 shadow-lg shadow-primary/30">
          <Sparkles className="h-4 w-4 text-white" />
        </div>
        {!collapsed && (
          <span className="font-bold text-lg tracking-tight">
            Metrik<span className="text-primary">·</span>Lab
          </span>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-4">
        {sections.map((section) => (
          <div key={section.label}>
            {!collapsed && (
              <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
                {section.label}
              </p>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname?.startsWith(item.href))
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                      isActive
                        ? 'bg-gradient-to-r from-primary/25 to-primary/8 text-white ring-1 ring-primary/25'
                        : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
                    )}
                    title={collapsed ? item.label : undefined}
                  >
                    <item.icon className="h-5 w-5 shrink-0" />
                    {!collapsed && <span>{item.label}</span>}
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User profile */}
      <div className="border-t border-border/50 shrink-0">
        {!collapsed && (
          <div className="flex items-center gap-3 px-4 py-3">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary to-fuchsia-600 flex items-center justify-center text-white text-xs font-semibold shrink-0">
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
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center justify-center h-11 border-t border-border/50 hover:bg-muted/30 transition-colors cursor-pointer w-full"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>
    </aside>
  )
}
