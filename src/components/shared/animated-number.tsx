'use client'

import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'

interface AnimatedNumberProps {
  value: number
  /** Formatting function applied to the animated value (e.g. currency/suffix). */
  format?: (v: number) => string
  duration?: number
  className?: string
  delay?: number
}

/**
 * Counts up from 0 to `value` on mount using GSAP, respecting
 * prefers-reduced-motion. `format` receives the raw number each tick, so you can
 * render currency or plain values without static placeholders.
 */
export function AnimatedNumber({ value, format, duration = 1.2, className, delay = 0 }: AnimatedNumberProps) {
  const nodeRef = useRef<HTMLSpanElement>(null)
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    const el = nodeRef.current
    if (!el) return
    const mm = gsap.matchMedia()
    const ctx = mm.add({ reduceMotion: '(prefers-reduced-motion: reduce)' }, (c) => {
      const reduceMotion = (c.conditions as { reduceMotion: boolean }).reduceMotion
      if (reduceMotion) {
        setDisplay(value)
        return () => { setDisplay(0) }
      }
      const counter = { v: 0 }
      const tween = gsap.to(counter, {
        v: value,
        duration,
        delay: delay / 1000,
        ease: 'power2.out',
        onUpdate: () => setDisplay(counter.v),
      })
      return () => { tween.kill(); setDisplay(0) }
    })
    return () => { mm.revert() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  return (
    <span ref={nodeRef} className={className}>
      {format ? format(display) : Math.round(display).toLocaleString()}
    </span>
  )
}
