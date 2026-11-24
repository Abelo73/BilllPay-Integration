import { useId, useState } from 'react'
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from 'recharts'

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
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


/**
 * An animated area chart (shadcn charts on Recharts): smooth lines with a soft gradient under each, drawn in when
 * the page opens; hover for a guide line and each series' value. All series share one scale (they are all counts of
 * people), and the legend shows each series' total.
 */
export function LineChart({ days, series, height = 240, label = dayLabel }: { days: string[]; series: { name: string; values: number[]; summary?: string }[]; height?: number; label?: (key: string) => string }) {
  const config = Object.fromEntries(series.map((s, i) => [`s${i}`, { label: s.name, color: SERIES[i] }])) satisfies ChartConfig
  const data = days.map((d, k) => ({ key: d, ...Object.fromEntries(series.map((s, i) => [`s${i}`, s.values[k] ?? 0])) }))
  const uid = useId().replace(/:/g, '')
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {series.map((s, i) => (
          <span key={s.name} className="flex items-center gap-2">
            <span className="h-2 w-4 rounded-full" style={{ background: SERIES[i] }} aria-hidden />
            <span className="text-muted-foreground">{s.name}</span>
            <strong className="tabular-nums">{s.summary ?? n(s.values.reduce((a, b) => a + b, 0))}</strong>
          </span>
        ))}
      </div>
      <ChartContainer config={config} className="w-full" style={{ height }}>
        <AreaChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
          <defs>
            {series.map((_, i) => (
              <linearGradient key={i} id={`${uid}-g${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={`var(--color-s${i})`} stopOpacity={i === 0 ? 0.45 : 0.25} />
                <stop offset="95%" stopColor={`var(--color-s${i})`} stopOpacity={0.02} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="0" stroke="var(--chart-grid)" />
          <XAxis dataKey="key" tickLine={false} axisLine={false} tickMargin={10} minTickGap={24} tickFormatter={label} />
          <YAxis tickLine={false} axisLine={false} tickMargin={4} width={34} allowDecimals={false} />
          <ChartTooltip cursor={{ stroke: 'var(--chart-axis)', strokeWidth: 1 }}
            content={<ChartTooltipContent indicator="line" labelFormatter={(v) => label(String(v))} />} />
          {series.map((_, i) => (
            <Area key={i} dataKey={`s${i}`} type="monotone" fill={`url(#${uid}-g${i})`} stroke={`var(--color-s${i})`} strokeWidth={2.5}
              dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: 'var(--card)' }}
              isAnimationActive animationDuration={1100 + i * 250} animationEasing="ease-out" />
          ))}
        </AreaChart>
      </ChartContainer>
    </div>
  )
}

/**
 * A donut for one whole split into a few parts (at most three): animated in, the total (or the hovered part) in the
 * middle, each part's name, number and share beside it.
 */
export function Donut({ title, parts, centerLabel }: { title: string; parts: { name: string; value: number }[]; centerLabel: string }) {
  const [active, setActive] = useState<number | null>(null)
  const total = parts.reduce((a, p) => a + p.value, 0)
  const config = Object.fromEntries(parts.map((p, i) => [`p${i}`, { label: p.name, color: SERIES[i] }])) satisfies ChartConfig
  const data = parts.map((p, i) => ({ key: `p${i}`, name: p.name, value: p.value, fill: SERIES[i] }))
  const shown = active !== null ? parts[active] : null
  return (
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <div className="mt-3 flex items-center gap-5">
        <div className="relative size-32 shrink-0">
          <ChartContainer config={config} className="aspect-square size-32">
            <PieChart>
              <Pie data={total > 0 ? data : [{ key: 'none', name: '', value: 1, fill: 'var(--chart-grid)' }]} dataKey="value" nameKey="name"
                innerRadius={44} outerRadius={60} paddingAngle={total > 0 && parts.filter((p) => p.value > 0).length > 1 ? 3 : 0} cornerRadius={4}
                startAngle={90} endAngle={-270} stroke="none" isAnimationActive animationDuration={1000} animationEasing="ease-out"
                onMouseEnter={(_, i) => setActive(i)} onMouseLeave={() => setActive(null)}>
                {(total > 0 ? data : [{ fill: 'var(--chart-grid)' }]).map((d, i) => (
                  <Cell key={i} fill={d.fill} opacity={active === null || active === i ? 1 : 0.35} className="transition-opacity" />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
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
