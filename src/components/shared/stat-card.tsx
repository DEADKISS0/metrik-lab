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
    <div className={cn('glass-panel glass-panel-hover rounded-2xl p-5 animate-fade-in', className)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground mb-1">{title}</p>
          <p className="text-2xl font-bold tracking-tight">{value}</p>
        </div>
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center bg-primary/15', iconClassName)}>
          <Icon className="h-5 w-5 text-primary" />
        </div>
      </div>
    </div>
  )
}
