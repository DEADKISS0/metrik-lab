'use client'

import { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatCardProps {
  title: string
  value: string
  icon: LucideIcon
  iconClassName?: string
  className?: string
}

export function StatCard({ title, value, icon: Icon, iconClassName, className }: StatCardProps) {
  return (
    <div className={cn('glass-panel glass-panel-hover group rounded-2xl p-5 animate-fade-in', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] text-muted-foreground mb-1.5 font-medium tracking-tight">{title}</p>
          <p className="text-2xl font-bold tracking-tight tabular-nums text-gradient-soft">{value}</p>
        </div>
        <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center bg-primary/12 ring-1 ring-primary/20 shrink-0 transition-colors group-hover:bg-primary/20', iconClassName)}>
          <Icon className="h-5 w-5 text-primary" />
        </div>
      </div>
    </div>
  )
}
