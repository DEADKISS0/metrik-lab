/**
 * Brand icon catalog for Metrik·Lab personalization.
 * Hand-drawn, stroke-based SVG glyphs — NOT generic library icons.
 * Each icon is a 24x24 line drawing with a single prop: color (via stroke / currentColor).
 */
import type { ReactElement, SVGProps } from 'react'

export type BrandIconKey =
  | 'pulse'
  | 'orbit'
  | 'spark'
  | 'atom'
  | 'wave'
  | 'henry'
  | 'grid'
  | 'diamond'
  | 'flame'
  | 'fox'

export const BRAND_ICONS: Record<BrandIconKey, (p: SVGProps<SVGSVGElement>) => ReactElement> = {
  // Lab pulse — heartbeat fused with a needle
  pulse: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M2 12h4l2.5-5 4 10 2.5-5H22" />
      <circle cx="19" cy="17" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  ),
  // Orbiting nucleus
  orbit: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" {...p}>
      <circle cx="12" cy="12" r="3.2" />
      <ellipse cx="12" cy="12" rx="9" ry="4" />
      <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(60 12 12)" />
      <circle cx="19.5" cy="8.5" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  ),
  // Four-point spark / glint
  spark: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" {...p}>
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4M12 6a6 6 0 0 1 6 6 6 6 0 0 1-6 6 6 6 0 0 1-6-6 6 6 0 0 1 6-6z" />
    </svg>
  ),
  // Atom with two electron paths
  atom: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" {...p}>
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <ellipse cx="12" cy="12" rx="9" ry="3.5" />
      <ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(60 12 12)" />
      <ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(-60 12 12)" />
    </svg>
  ),
  // Sound / waveform
  wave: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M4 9v6M8 6v12M12 3v16M16 8v8M20 11v2" />
    </svg>
  ),
  // The Metrik·Lab beak (abstract H / henry)
  henry: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" {...p}>
      <path d="M5 19V5M19 19V5M5 12h14" />
    </svg>
  ),
  // Modular grid / dashboard
  grid: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" {...p}>
      <rect x="3" y="3" width="7.5" height="7.5" rx="1.6" />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6" />
    </svg>
  ),
  // Diamond cut
  diamond: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" {...p}>
      <path d="M6 3h12l4 6-10 12L2 9l4-6z" />
      <path d="M2 9h20M9 3l3 6 3-6M12 21l3-12M12 21L9 9" />
    </svg>
  ),
  // Flame / growth
  flame: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M12 2c1 3.5-2 5.5-2 8a4 4 0 0 0 8 0c0-1-.3-2-1-3 1.5 1 3 3 3 5a7 7 0 1 1-14 0c0-4 3-7 6-10z" />
    </svg>
  ),
  // Fox/chameleon companion
  fox: (p) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M3 6l3 2 2-3 4 3 4-3 2 3 3-2-1 6-2 5h-8L6 18l1-6L3 6z" />
      <path d="M9.5 14h5M12 14a2 2 0 0 0-2 2M9 13l-1-2M15 13l1-2" />
    </svg>
  ),
}

export const BRAND_ICON_NAMES: Record<BrandIconKey, string> = {
  pulse: 'Pulso',
  orbit: 'Órbita',
  spark: 'Destello',
  atom: 'Átomo',
  wave: 'Onda',
  henry: 'Henry',
  grid: 'Rejilla',
  diamond: 'Diamante',
  flame: 'Llama',
  fox: 'Zorro',
}

export const BRAND_ICON_KEYS = Object.keys(BRAND_ICONS) as BrandIconKey[]
