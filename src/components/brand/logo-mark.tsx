'use client'

/**
 * Brand mark for Metrik·Lab.
 * Hand-drawn geometric emblem: a "measuring needle" (metric) fused with a
 * lab-signal pulse. Angular, weight-forward composition instead of a canned icon.
 */
export function LogoMark({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      role="img"
      aria-label="Metrik·Lab"
    >
      {/* outer angular frame */}
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="8"
        fill="url(#ml-bg)"
      />
      <rect
        x="2"
        y="2"
        width="28"
        height="28"
        rx="8"
        stroke="url(#ml-edge)"
        strokeWidth="1.25"
      />
      {/* leading point / needle */}
      <path
        d="M9 21.5 L13 13.5 L16.5 17.5 L20.5 8.5"
        stroke="url(#ml-line)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* pulse ticks under the needle */}
      <path
        d="M8.5 23.5 h15"
        stroke="url(#ml-line)"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* lab spark dot */}
      <circle cx="21.2" cy="9.4" r="1.7" fill="url(#ml-spark)" />
      <defs>
        <linearGradient id="ml-bg" x1="2" y1="2" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#23212e" />
          <stop offset="1" stopColor="#0b0a10" />
        </linearGradient>
        <linearGradient id="ml-edge" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="ml-line" x1="9" y1="8.5" x2="22" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="0.55" stopColor="#e879f9" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
        <radialGradient id="ml-spark" cx="0.35" cy="0.35" r="0.9">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#22d3ee" />
        </radialGradient>
      </defs>
    </svg>
  )
}
