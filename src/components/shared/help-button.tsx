'use client'

import { useTour } from '@/contexts/TourContext'
import { useApp } from '@/contexts/AppContext'
import { HelpCircle } from 'lucide-react'

export function HelpButton() {
  const { open } = useTour()
  const { t } = useApp()

  return (
    <button
      onClick={open}
      className="fixed bottom-20 right-5 z-[80] inline-flex items-center gap-2 rounded-full bg-muted/60 text-foreground border border-border/60 backdrop-blur-sm text-sm font-medium px-4 py-2.5 shadow-lg hover:bg-muted/80 active:scale-95 transition-all cursor-pointer"
      aria-label={t.tour.ayudaLabel}
      title={t.tour.ayuda}
    >
      <HelpCircle className="h-4 w-4 text-primary" />
      <span className="hidden sm:inline">{t.tour.ayuda}</span>
    </button>
  )
}
