'use client'

// Lightweight, dependency-free SVG charts used in the dashboard.
// They re-tint automatically via CSS variables (--primary, --ring, etc.).

type Bar = { label: string; a: number; b?: number }

/** Grouped bar chart (e.g. ingresos vs gastos por mes). */
export function GroupedBars({ data }: { data: Bar[] }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.a, d.b ?? 0]))
  const compact = data.length > 7
  return (
    <div className="flex h-40 items-end gap-2 sm:gap-3">
      {data.map((d, i) => (
        <div key={i} className="group flex h-full flex-1 flex-col items-center gap-1.5">
          <div className="relative flex h-full w-full max-w-8 items-end justify-center gap-0.5">
            <div
              className="w-1/3 rounded-t-md bg-primary/80 transition-transform duration-500 group-hover:-translate-y-1"
              style={{ height: `${(d.a / max) * 100}%` }}
              title={`${d.label}: ${d.a}`}
            />
            {d.b !== undefined && (
              <div
                className="w-1/3 rounded-t-md bg-destructive/70 transition-transform duration-500 group-hover:-translate-y-1"
                style={{ height: `${(d.b / max) * 100}%` }}
                title={`${d.label} (gastos): ${d.b}`}
              />
            )}
          </div>
          {!compact && (
            <span className="text-[10px] text-muted-foreground truncate max-w-12">{d.label}</span>
          )}
        </div>
      ))}
    </div>
  )
}

/** Horizontal ranking bars (e.g. facturación por cliente). */
export function HBarList({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="space-y-2.5">
      {data.map((d, i) => (
        <div key={i} className="group">
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="truncate pr-2 font-medium text-muted-foreground group-hover:text-foreground transition-colors">
              {d.label}
            </span>
            <span className="font-mono tabular-nums">{d.value}</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted/40">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary to-primary/50 transition-all duration-500 group-hover:from-ring"
              style={{ width: `${(d.value / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Donut chart (e.g. distribución por estado). */
export function Donut({
  data,
  centerLabel,
}: {
  data: { label: string; value: number; color: string }[]
  centerLabel: string
}) {
  const total = Math.max(1, data.reduce((s, d) => s + d.value, 0))
  // Build segments with cumulative start/end immutably.
  const segments = data.reduce<{ label: string; value: number; color: string; start: number; end: number }[]>(
    (acc, d) => {
      const run = acc[acc.length - 1]?.end ?? 0
      return [...acc, { ...d, start: run, end: run + (d.value / total) * 100 }]
    },
    []
  )
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
          <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="5.5" className="stroke-muted/40" />
          {segments.map((s, i) => (
            <circle
              key={i}
              cx="18"
              cy="18"
              r="15.9"
              fill="none"
              stroke={s.color}
              strokeWidth="5.5"
              strokeDasharray={`${s.end - s.start} ${100 - (s.end - s.start)}`}
              strokeDashoffset={-s.start}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-display font-bold leading-none">{total}</span>
          <span className="text-[10px] text-muted-foreground">{centerLabel}</span>
        </div>
      </div>
      <div className="w-full space-y-1.5">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
            <span className="flex-1 truncate text-muted-foreground">{d.label}</span>
            <span className="font-mono tabular-nums">{Math.round((d.value / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}
