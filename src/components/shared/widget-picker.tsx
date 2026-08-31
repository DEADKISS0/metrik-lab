'use client'

import { useState } from 'react'
import { Settings, Check, EyeOff, Eye } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  DASHBOARD_WIDGETS,
  type DashboardWidgetKey,
} from '@/hooks/use-dashboard-prefs'

// Popover to show/hide dashboard widgets, persisted per user.
export function WidgetPicker({
  enabled,
  onToggle,
  onReset,
}: {
  enabled: DashboardWidgetKey[]
  onToggle: (key: DashboardWidgetKey) => void
  onReset: () => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <div className="relative z-30">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative z-10 inline-flex items-center gap-2 rounded-xl border border-border/60 bg-muted/20 px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground focus-ring cursor-pointer"
        aria-haspopup="true"
        aria-expanded={open}
      >
        <Settings className="h-4 w-4" />
        <span className="hidden sm:inline">Personalizar panel</span>
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Cerrar"
            className="fixed inset-0 z-0 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 top-full z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-border/60 bg-card p-3 shadow-xl animate-scale-in">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold">Qué quieres ver</p>
              <button
                type="button"
                onClick={() => {
                  onReset()
                  setOpen(false)
                }}
                className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline cursor-pointer"
              >
                Restaurar
              </button>
            </div>
            <div className="space-y-1">
              {DASHBOARD_WIDGETS.map((w) => {
                const on = enabled.includes(w.key)
                return (
                  <button
                    key={w.key}
                    type="button"
                    onClick={() => onToggle(w.key)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors cursor-pointer',
                      on ? 'bg-primary/10 text-foreground' : 'text-muted-foreground hover:bg-muted/40'
                    )}
                  >
                    <span className={cn('flex items-center gap-2', !on && 'line-through opacity-70')}>
                      {on ? <Eye className="h-3.5 w-3.5 text-primary" /> : <EyeOff className="h-3.5 w-3.5" />}
                      {w.label}
                    </span>
                    {on && <Check className="h-4 w-4 text-primary" />}
                  </button>
                )
              })}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
