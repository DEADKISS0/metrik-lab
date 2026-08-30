'use client'

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

interface TourState {
  /** Welcome portal (interstitial carousel) visible */
  showWelcome: boolean
  /** Step-by-step spotlight tour visible */
  showTour: boolean
  /** Open the welcome portal (help button) */
  open: () => void
  /** Start the guided spotlight tour */
  startTour: () => void
  /** Close everything */
  close: () => void
  /** Mark done + close everything */
  finish: () => void
}

const TourContext = createContext<TourState>({
  showWelcome: false,
  showTour: false,
  open: () => {},
  startTour: () => {},
  close: () => {},
  finish: () => {},
})

export function TourProvider({ children }: { children: ReactNode }) {
  const [showWelcome, setShowWelcome] = useState(false)
  const [showTour, setShowTour] = useState(false)

  const open = useCallback(() => {
    setShowWelcome(true)
    setShowTour(false)
  }, [])

  const startTour = useCallback(() => {
    setShowTour(true)
    setShowWelcome(false)
  }, [])

  const close = useCallback(() => {
    setShowWelcome(false)
    setShowTour(false)
  }, [])

  const finish = useCallback(() => {
    setShowWelcome(false)
    setShowTour(false)
  }, [])

  const value = useMemo<TourState>(
    () => ({ showWelcome, showTour, open, startTour, close, finish }),
    [showWelcome, showTour, open, startTour, close, finish]
  )

  return <TourContext.Provider value={value}>{children}</TourContext.Provider>
}

export const useTour = () => useContext(TourContext)

export const WELCOME_KEY = 'metrik-welcome-seen'
