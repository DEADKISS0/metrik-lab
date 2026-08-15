'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useApp } from '@/contexts/AppContext'
import {
  LayoutDashboard, Users, FolderKanban, Calendar, UserCog,
  Receipt, BarChart3, Settings, ChevronLeft, ChevronRight
} from 'lucide-react'
import { useState } from 'react'

export function Sidebar() {
  const pathname = usePathname()
  const { t } = useApp()
  const [collapsed, setCollapsed] = useState(false)

  const navItems = [
    { href: '/dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { href: '/dashboard/clientes', label: t.nav.clientes, icon: Users },
    { href: '/dashboard/proyectos', label: t.nav.proyectos, icon: FolderKanban },
    { href: '/dashboard/calendario', label: t.nav.calendario, icon: Calendar },
    { href: '/dashboard/equipo', label: t.nav.equipo, icon: UserCog },
    { href: '/dashboard/gastos', label: t.nav.gastos, icon: Receipt },
    { href: '/dashboard/reportes', label: t.nav.reportes, icon: BarChart3 },
    { href: '/dashboard/configuracion', label: t.nav.configuracion, icon: Settings },
  ]

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 h-screen border-r bg-card transition-all duration-300 flex flex-col',
        collapsed ? 'w-[68px]' : 'w-64'
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 h-16 border-b shrink-0">
        <div className="w-8 h-8 rounded-lg bg-gold flex items-center justify-center text-white font-bold text-sm shrink-0">
          M
        </div>
        {!collapsed && (
          <span className="font-bold text-lg tracking-tight">
            Metrik<span className="text-gold">·</span>Lab
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname?.startsWith(item.href))
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-gold/10 text-gold'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center justify-center h-12 border-t hover:bg-muted transition-colors cursor-pointer"
      >
        {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
      </button>
    </aside>
  )
}
