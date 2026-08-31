'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import gsap from 'gsap'

interface RevealProps {
  children: ReactNode
  className?: string
  /** Delay before the entrance begins (ms). */
  delay?: number
  /** Vertical offset in px for the entrance. */
  y?: number
  /** Horizontal offset in px for the entrance. */
  x?: number
  /** Easing for the entrance. */
  ease?: string
  /** Duration in seconds. */
  duration?: number
  /** Re-run when the element scrolls back into view. */
  inView?: boolean
}

/**
 * A lightweight GSAP entrance wrapper. Elements fade + slide in once on mount
 * (or on scroll into view). Respects `prefers-reduced-motion` via gsap.matchMedia
 * so users who prefer reduced motion get a simple fade.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 18,
  x = 0,
  ease = 'power3.out',
  duration = 0.7,
  inView = false,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const mm = gsap.matchMedia()
    const tween = mm.add(
      {
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (ctx) => {
        const { reduceMotion } = ctx.conditions as { reduceMotion: boolean }
        gsap.set(el, { opacity: 0, x, y })
        const anim = gsap.to(el, {
          opacity: 1,
          x: 0,
          y: 0,
          duration: reduceMotion ? 0 : duration,
          delay: reduceMotion ? 0 : delay / 1000,
          ease,
          paused: true,
        })
        // Play once on mount by default.
        if (!inView) {
          anim.play()
          return () => { anim.kill(); gsap.set(el, { clearProps: 'opacity,x,y,visibility' }) }
        }
        // ScrollTrigger-based reveal. We keep an IntersectionObserver for a
        // dependency-free approach that respects the reduced-motion state.
        const io = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                anim.play()
              } else if (anim.progress() > 0 && anim.progress() < 1) {
                anim.pause()
              }
            })
          },
          { threshold: 0.2 }
        )
        io.observe(el)
        return () => { io.disconnect(); anim.kill(); gsap.set(el, { clearProps: 'opacity,x,y,visibility' }) }
      }
    )
    return () => { mm.revert() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView])

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}
