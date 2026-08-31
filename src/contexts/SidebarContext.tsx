'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

interface SidebarContextType {
  collapsed: boolean
  setCollapsed: (v: boolean) => void
  width: number
  /** Mobile drawer state (small screens) */
  mobileOpen: boolean
  setMobileOpen: (v: boolean) => void
  isMobile: boolean
  /** True once the viewport query has resolved on the client. */
  ready: boolean
}

const SidebarContext = createContext<SidebarContextType>({
  collapsed: false,
  setCollapsed: () => {},
  width: 256,
  mobileOpen: false,
  setMobileOpen: () => {},
  isMobile: false,
  ready: false,
})

const MOBILE_QUERY = '(max-width: 1023px)'

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  // Starts false so the first client render matches SSR (desktop). Flipped once
  // the matchMedia check runs, so the drawer never flashes during hydration.
  const [ready, setReady] = useState(false)

  // Track viewport. Start mobile=false so SSR matches desktop; then update on mount.
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY)
    const update = () => {
      setIsMobile(mq.matches)
      // Close the drawer when the viewport grows past the mobile breakpoint.
      if (!mq.matches) setMobileOpen(false)
    }
    // Resolve on the next frame (not synchronously in the effect) so the viewport
    // query runs in a callback — avoids setState-in-effect and hydration flashes.
    const frame = requestAnimationFrame(() => {
      update()
      setReady(true)
    })
    mq.addEventListener('change', update)
    return () => {
      cancelAnimationFrame(frame)
      mq.removeEventListener('change', update)
    }
  }, [])

  // Lock body scroll while the mobile drawer is open.
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileOpen])

  const width = isMobile ? 0 : collapsed ? 72 : 256

  return (
    <SidebarContext.Provider value={{ collapsed, setCollapsed, width, mobileOpen, setMobileOpen, isMobile, ready }}>
      {children}
    </SidebarContext.Provider>
  )
}

export const useSidebar = () => useContext(SidebarContext)
