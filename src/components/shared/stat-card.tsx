'use client'

import { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { AnimatedNumber } from '@/components/shared/animated-number'

interface StatCardProps {
  title: string
  value: string
  icon: LucideIcon
  iconClassName?: string
  className?: string
  /** Stagger delay in ms for the entrance animation */
  delay?: number
  /** Numeric value used to render an animated counter (overrides `value`). */
  rawValue?: number
  /** Formatter for the animated counter. */
  format?: (v: number) => string
}

export function StatCard({
  title,
  value,
  icon: Icon,
  iconClassName,
  className,
  delay = 0,
  rawValue,
  format,
}: StatCardProps) {
  return (
    <div
      className={cn('glass-panel glass-panel-hover card-lift group rounded-2xl p-5 animate-rise', className)}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] text-muted-foreground mb-1.5 font-medium tracking-tight">{title}</p>
          {rawValue != null ? (
            <AnimatedNumber
              value={rawValue}
              format={format}
              delay={delay}
              className="text-2xl font-display font-bold tracking-tight tabular-nums text-gradient-soft"
            />
          ) : (
            <p className="text-2xl font-display font-bold tracking-tight tabular-nums text-gradient-soft">{value}</p>
          )}
        </div>
        <div
          className={cn(
            'relative w-11 h-11 rounded-xl flex items-center justify-center bg-primary/12 ring-1 ring-primary/20 shrink-0 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:bg-primary/20',
            iconClassName
          )}
        >
          <Icon className="relative z-10 h-5 w-5 text-primary" />
          <span className="absolute inset-0 rounded-xl opacity-0 transition-opacity duration-300 group-hover:opacity-100 bg-primary/10 blur-lg" aria-hidden />
        </div>
      </div>
    </div>
  )
}

