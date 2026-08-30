'use client'

import { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
  className?: string
}

export function EmptyState({ icon: Icon, title, description, actionLabel, onAction, className }: EmptyStateProps) {
  return (
    <div className={cn('glass-panel rounded-2xl p-12 flex flex-col items-center justify-center text-center animate-fade-in', className)}>
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/25 to-fuchsia-600/10 flex items-center justify-center mb-5 ring-1 ring-primary/25 shadow-lg shadow-primary/10">
        <Icon className="h-8 w-8 text-primary" />
      </div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-muted-foreground text-sm max-w-sm mb-6">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} variant="default" className="bg-primary hover:bg-primary/90">
          {actionLabel}
        </Button>
      )}
    </div>
  )
}
