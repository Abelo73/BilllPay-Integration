import { useState } from 'react'

import { cn } from '@/lib/utils'

/**
 * Charts for the Customers page. Colours come from --series-1..3 (index.css), always in that order; every chart also
 * shows its names and numbers as text, so nothing depends on colour alone.
 */

const n = (v: number) => v.toLocaleString()
const SERIES = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)']

/** The last `days` days as YYYY-MM-DD, oldest first. */
export function lastDays(days: number) {
  const out: string[] = []
  const now = new Date()
  for (let i = Math.max(1, days) - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)
  }
  return out
}
const dayLabel = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString([], { month: 'short', day: 'numeric' })

/** A "nice" top for the y axis: 1, 2, 5, 10, 20, 50… at or above the highest value. */
function niceMax(v: number) {
  if (v <= 4) return Math.max(2, Math.ceil(v))
  const p = 10 ** Math.floor(Math.log10(v))
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v) ?? 10 * p
}

/**
 * Lines over time, one per series, on one shared scale (all are counts of people). Hover anywhere: a guide line and
 * a box with each series' value that day.
 */
export function LineChart({ days, series, height = 240, label = dayLabel }: { days: string[]; series: { name: string; values: number[]; summary?: string }[]; height?: number; label?: (key: string) => string }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)))
  const count = days.length
  const x = (i: number) => (count === 1 ? 50 : (i / (count - 1)) * 100)
  const y = (v: number) => 100 - (v / max) * 100
  const every = Math.ceil(count / 7)
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {series.map((s, i) => (
          <span key={s.name} className="flex items-center gap-2">
            <span className="h-0.5 w-4 rounded-full" style={{ background: SERIES[i] }} aria-hidden />
            <span className="text-muted-foreground">{s.name}</span>
            <strong className="tabular-nums">{s.summary ?? n(s.values.reduce((a, b) => a + b, 0))}</strong>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        {/* y axis */}
        <div className="relative w-6 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground" style={{ height }}>
          {[max, max / 2, 0].map((v, i) => <span key={i} className="absolute right-0 -translate-y-1/2" style={{ top: `${(i / 2) * 100}%` }}>{Number.isInteger(v) ? v : v.toFixed(1)}</span>)}
        </div>
        <div className="relative flex-1" style={{ height }}
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            setHover(Math.min(count - 1, Math.max(0, Math.round(((e.clientX - r.left) / r.width) * (count - 1)))))
          }}>
          {[0, 50, 100].map((t) => <span key={t} className="absolute inset-x-0 h-px" style={{ top: `${t}%`, background: t === 100 ? 'var(--chart-axis)' : 'var(--chart-grid)' }} aria-hidden />)}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
            {series.map((s, i) => {
              const pts = s.values.map((v, k) => `${x(k)},${y(v)}`).join(' ')
              return (
                <g key={s.name}>
                  {i === 0 && <polygon points={`${x(0)},100 ${pts} ${x(count - 1)},100`} fill={SERIES[i]} opacity="0.1" />}
                  <polyline points={pts} fill="none" stroke={SERIES[i]} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                </g>
              )
            })}
          </svg>
          {/* end markers and the value at the end of each line */}
          {series.map((s, i) => (
            <span key={s.name} className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card"
              style={{ left: `${x(count - 1)}%`, top: `${y(s.values[count - 1] ?? 0)}%`, background: SERIES[i] }} aria-hidden />
          ))}
          {hover !== null && (
            <>
              <span className="pointer-events-none absolute inset-y-0 w-px" style={{ left: `${x(hover)}%`, background: 'var(--chart-axis)' }} aria-hidden />
              {series.map((s, i) => (
                <span key={s.name} className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card"
                  style={{ left: `${x(hover)}%`, top: `${y(s.values[hover] ?? 0)}%`, background: SERIES[i] }} aria-hidden />
              ))}
              <div className={cn('pointer-events-none absolute top-1 z-10 min-w-36 rounded-lg border bg-popover px-3 py-2 text-xs shadow-md', x(hover) > 60 ? '-translate-x-[calc(100%+10px)]' : 'translate-x-2.5')}
                style={{ left: `${x(hover)}%` }}>
                <p className="mb-1 font-semibold">{label(days[hover])}</p>
                {series.map((s, i) => (
                  <p key={s.name} className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-1.5 text-muted-foreground"><span className="size-2 rounded-full" style={{ background: SERIES[i] }} />{s.name}</span>
                    <strong className="tabular-nums">{n(s.values[hover] ?? 0)}</strong>
                  </p>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      <div className="ml-8 mt-2 flex justify-between text-[11px] text-muted-foreground">
        {days.map((d, i) => (
          <span key={d} className={cn('flex w-0 whitespace-nowrap', i === 0 ? 'justify-start' : i === count - 1 ? 'justify-end' : 'justify-center', i % every !== 0 && i !== count - 1 && 'invisible')} style={{ flex: '0 0 auto' }}>{label(d)}</span>
        ))}
      </div>
    </div>
  )
}

/**
 * A donut for one whole split into a few parts (at most three here): the total in the middle, each part's name,
 * number and share beside it. Hover a part to see it in the middle.
 */
export function Donut({ title, parts, centerLabel }: { title: string; parts: { name: string; value: number }[]; centerLabel: string }) {
  const [active, setActive] = useState<number | null>(null)
  const total = parts.reduce((a, p) => a + p.value, 0)
  const R = 40
  const C = 2 * Math.PI * R
  const gap = total > 0 && parts.filter((p) => p.value > 0).length > 1 ? 1.6 : 0
  let at = 0
  const shown = active !== null ? parts[active] : null
  return (
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <div className="mt-3 flex items-center gap-5">
        <div className="relative size-32 shrink-0">
          <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label={`${title}: ${parts.map((p) => `${p.name} ${p.value}`).join(', ')}`}>
            <circle cx="50" cy="50" r={R} fill="none" stroke="var(--chart-grid)" strokeWidth="13" />
            {total > 0 && parts.map((p, i) => {
              const len = (p.value / total) * C
              const seg = (
                <circle key={p.name} cx="50" cy="50" r={R} fill="none" stroke={SERIES[i]} strokeWidth={active === i ? 15 : 13}
                  strokeDasharray={`${Math.max(0, len - gap)} ${C}`} strokeDashoffset={-at} className="cursor-pointer transition-all"
                  onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} />
              )
              at += len
              return p.value > 0 ? seg : null
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div>
              <p className="text-2xl font-extrabold leading-none tabular-nums">{n(shown ? shown.value : total)}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">{shown ? shown.name : centerLabel}</p>
            </div>
          </div>
        </div>
        <ul className="min-w-0 flex-1 space-y-2 text-sm">
          {parts.map((p, i) => (
            <li key={p.name} className={cn('flex items-center gap-2 rounded-md px-1 transition', active === i && 'bg-muted')}
              onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}>
              <span className="size-2.5 shrink-0 rounded-sm" style={{ background: SERIES[i] }} aria-hidden />
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{p.name}</span>
              <strong className="tabular-nums">{n(p.value)}</strong>
              <span className="w-10 text-right text-xs tabular-nums text-muted-foreground">{total ? Math.round((p.value / total) * 100) : 0}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/** Parts ranked largest first, one bar each on a shared baseline, the number at the tip. */
export function RankedBars({ rows, empty, nameWidth = '7.5rem' }: { rows: { name: string; value: number; note?: string; sub?: string }[]; empty: string; nameWidth?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  if (rows.length === 0) return <p className="py-6 text-sm text-muted-foreground">{empty}</p>
  // leave room for the note beside the longest bar
  const room = rows.some((r) => r.note) ? 55 : 85
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.name} className="grid items-center gap-3 text-sm" style={{ gridTemplateColumns: `${nameWidth} 1fr` }}>
          <span className="min-w-0"><span className="block truncate text-muted-foreground" title={r.name}>{r.name}</span>{r.sub && <span className="block truncate text-[11px] text-muted-foreground/70">{r.sub}</span>}</span>
          <span className="flex items-center gap-2">
            <span className="h-3 rounded-r-[4px]" style={{ width: `${Math.max(2, (r.value / max) * room)}%`, background: 'var(--series-1)' }} />
            <strong className="tabular-nums">{n(r.value)}</strong>
            {r.note && <span className="whitespace-nowrap text-xs text-muted-foreground">{r.note}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}
