'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useApp } from '@/contexts/AppContext'
import { useTour, WELCOME_KEY } from '@/contexts/TourContext'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard, Users, FolderKanban, UserCog, Calendar,
  Receipt, BarChart3, Upload, ChevronLeft, ChevronRight, Sparkles,
} from 'lucide-react'

// Order mirrors the sidebar; each step navigates to its section
const STEPS = [
  { path: '/dashboard', icon: LayoutDashboard },
  { path: '/dashboard/clientes', icon: Users },
  { path: '/dashboard/proyectos', icon: FolderKanban },
  { path: '/dashboard/equipo', icon: UserCog },
  { path: '/dashboard/calendario', icon: Calendar },
  { path: '/dashboard/gastos', icon: Receipt },
  { path: '/dashboard/reportes', icon: BarChart3 },
  { path: '/dashboard/importar', icon: Upload },
]

function markSeen() {
  try {
    localStorage.setItem(WELCOME_KEY, '1')
  } catch { /* noop */ }
}

export function OnboardingTour() {
  const { t } = useApp()
  const { showWelcome, showTour, open, startTour, close, finish } = useTour()
  const router = useRouter()
  const pathname = usePathname()
  const [index, setIndex] = useState(0)
  const [high, setHigh] = useState<{ top: number; left: number; width: number; height: number } | null>(null)

  // Auto-open welcome portal on first authenticated dashboard visit
  const autoOpened = useRef(false)
  useEffect(() => {
    if (autoOpened.current) return
    if (!showWelcome && !showTour && pathname?.startsWith('/dashboard')) {
      let seen = false
      try {
        seen = localStorage.getItem(WELCOME_KEY) === '1'
      } catch { /* noop */ }
      if (!seen) {
        autoOpened.current = true
        const id = setTimeout(() => open(), 500)
        return () => clearTimeout(id)
      }
    }
    return undefined
  }, [pathname, showWelcome, showTour, open])

  // Spotlight: keep highlight synced to the active sidebar link
  useEffect(() => {
    if (!showTour) return
    const sync = () => {
      const step = STEPS[index]
      const href = step.path
      const el = document.querySelector(
        `aside a[href="${href}"]`
      ) as HTMLElement | null
      if (!el) return
      const r = el.getBoundingClientRect()
      setHigh({ top: r.top, left: r.left, width: r.width, height: r.height })
    }
    sync()
    const id = window.setTimeout(sync, 350) // after navigation
    window.addEventListener('resize', sync)
    return () => {
      window.removeEventListener('resize', sync)
      window.clearTimeout(id)
    }
  }, [showTour, index, pathname])

  const goTo = useCallback(
    (i: number) => {
      setIndex(i)
      router.push(STEPS[i].path)
    },
    [router]
  )

  const handleNext = useCallback(() => {
    if (index >= STEPS.length - 1) {
      markSeen()
      finish()
      return
    }
    goTo(index + 1)
  }, [index, goTo, finish])

  const handlePrev = useCallback(() => {
    if (index <= 0) return
    goTo(index - 1)
  }, [index, goTo])

  const Icon = STEPS[index].icon
  const total = STEPS.length

  // ---------- Welcome portal (interstitial carousel) ----------
  if (showWelcome) {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" aria-hidden />
        <div className="relative glass-panel rounded-3xl w-full max-w-lg p-6 sm:p-8 shadow-2xl animate-scale-in overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-fuchsia-500 to-amber-500" />
          <div className="flex items-center gap-3 mb-1">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary to-fuchsia-600 flex items-center justify-center shadow-lg shadow-primary/30">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight">{t.tour.bienvenido}</h2>
              <p className="text-xs text-muted-foreground">Metrik<span className="text-primary">·</span>Lab</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground mt-4 leading-relaxed">
            {t.tour.introDesc}
          </p>

          {/* Carousel */}
          <div className="mt-6 relative">
            <div className="glass-panel-hover glass-panel rounded-2xl p-6 text-center min-h-[190px] flex flex-col items-center justify-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/30 to-fuchsia-500/20 ring-1 ring-primary/30 flex items-center justify-center mb-4">
                <Icon className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-lg font-semibold">{t.tour.pasos[index].title}</h3>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{t.tour.pasos[index].desc}</p>
            </div>

            {/* Progress dots */}
            <div className="flex items-center justify-center gap-1.5 mt-4">
              {Array.from({ length: total }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => goTo(i)}
                  aria-label={`${t.tour.pasos[i].title} ${i + 1} de ${total}`}
                  className={cn(
                    'h-1.5 rounded-full transition-all cursor-pointer',
                    i === index ? 'w-6 bg-primary' : 'w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/50'
                  )}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between mt-6 gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                markSeen()
                finish()
              }}
              className="text-muted-foreground"
            >
              {t.tour.saltar}
            </Button>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={handlePrev}
                disabled={index === 0}
                aria-label={t.tour.anterior}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={handleNext}
                disabled={index >= total - 1}
                aria-label={t.tour.siguiente}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button size="sm" onClick={startTour} className="gap-1.5">
                {t.tour.comenzar}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ---------- Guided spotlight tour ----------
  if (showTour) {
    return (
      <>
        {/* Dim overlay with a cutout (spotlight) around the active sidebar item */}
        {high && (
          <div
            className="fixed inset-0 z-[60]"
            style={{
              clipPath: `polygon(
                0% 0%, 100% 0%, 100% 100%, 0% 100%,
                0% ${high.top}px,
                ${high.left}px ${high.top}px,
                ${high.left}px ${high.top + high.height}px,
                ${high.left + high.width}px ${high.top + high.height}px,
                ${high.left + high.width}px ${high.top}px,
                ${high.left}px ${high.top}px,
                0% ${high.top}px
              )`,
              background: 'rgba(0,0,0,0.6)',
            }}
            aria-hidden
          />
        )}
        {/* Pulsing ring around the highlighted item */}
        {high && (
          <div
            className="fixed z-[61] rounded-xl ring-2 ring-primary shadow-[0_0_0_4px_rgba(124,92,255,0.35),0_0_32px_rgba(124,92,255,0.6)] animate-pulse pointer-events-none"
            style={{
              top: high.top - 4,
              left: high.left - 4,
              width: high.width + 8,
              height: high.height + 8,
            }}
          />
        )}

        {/* Tour card */}
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[62] glass-panel rounded-2xl p-5 w-[min(92vw,480px)] shadow-2xl animate-scale-in">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-primary">
              {index + 1} / {total}
            </span>
            <span className="text-[11px] text-muted-foreground">{t.tour.reintentar}</span>
          </div>
          <div className="h-1 rounded-full bg-muted-foreground/20 mb-4">
            <div
              className="h-1 rounded-full bg-primary transition-all duration-300"
              style={{ width: `${((index + 1) / total) * 100}%` }}
            />
          </div>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/15 ring-1 ring-primary/25 flex items-center justify-center shrink-0">
              <Icon className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">{t.tour.pasos[index].title}</h3>
              <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{t.tour.pasos[index].desc}</p>
            </div>
          </div>
          <div className="flex items-center justify-between mt-5">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handlePrev} disabled={index === 0}>
                <ChevronLeft className="h-4 w-4" />
                {t.tour.anterior}
              </Button>
              <Button
                onClick={() => {
                  if (index >= total - 1) {
                    markSeen()
                    finish()
                    router.push('/dashboard')
                  } else {
                    goTo(index + 1)
                  }
                }}
                size="sm"
                className="gap-1.5"
              >
                {index >= total - 1 ? t.tour.terminar : t.tour.siguiente}
                {index < total - 1 && <ChevronRight className="h-4 w-4" />}
              </Button>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                markSeen()
                close()
              }}
              className="text-muted-foreground"
            >
              {t.tour.cerrar}
            </Button>
          </div>
        </div>
      </>
    )
  }

  return null
}
