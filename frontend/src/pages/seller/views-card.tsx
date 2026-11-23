import { useQuery } from '@tanstack/react-query'
import { Eye, MessageCircle, Phone, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'

import { Skeleton } from '@/components/ui/skeleton'
import { useT } from '@/lib/i18n'
import { sellerApi } from '@/lib/seller-api'
import { cn } from '@/lib/utils'

/**
 * How many people looked at the shop and each product, from where, and what followed (asked for the number, started a
 * chat). The seller's own visits are not counted.
 */
export function ViewsCard() {
  const t = useT()
  const [days, setDays] = useState(7)
  const { data } = useQuery({ queryKey: ['seller-views', days], queryFn: () => sellerApi.views(days), refetchInterval: 120_000 })
  const max = Math.max(1, ...(data?.series.map((s) => s.views) ?? [1]))
  const label = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString([], { month: 'short', day: 'numeric' })

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5" aria-labelledby="views-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="views-title" className="flex items-center gap-2 text-base font-bold"><Eye className="size-5 text-primary" /> {t('Who looked at your shop')}</h2>
        <div className="flex rounded-full bg-muted p-1 text-xs font-semibold">
          {[7, 30].map((d) => (
            <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)}
              className={cn('rounded-full px-3 py-1 transition', days === d ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>
              {t('{n} days', { n: d })}
            </button>
          ))}
        </div>
      </div>

      {!data ? <Skeleton className="h-40 rounded-xl" /> : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat icon={Eye} value={data.totals.views} label={t('Views')} />
            <Stat icon={Users} value={data.totals.people} label={t('People')} />
            <Stat icon={Phone} value={data.totals.reveals} label={t('Asked for your number')} />
            <Stat icon={MessageCircle} value={data.totals.chats} label={t('New chats')} />
          </div>

          {data.series.length > 0 ? (
            <div>
              <div className="flex h-24 items-end gap-[2px] border-b">
                {data.series.map((s) => (
                  <div key={s.day} className="group relative flex h-full flex-1 items-end">
                    <div className="w-full rounded-t-[4px] bg-primary group-hover:bg-primary/80" style={{ height: `${Math.max(4, (s.views / max) * 100)}%` }} />
                    <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border bg-popover px-2 py-1 text-xs shadow group-hover:block">
                      {label(s.day)}: <strong>{s.views}</strong> {t('views')}, {s.people} {t('people')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">{t('No views yet. Share your shop link on Telegram and Facebook to bring people.')}</p>
          )}

          {data.products.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t('Most viewed products')}</h3>
              <ul className="mt-2 divide-y">
                {data.products.slice(0, 5).map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <Link to={`/seller/products/${p.id}`} className="min-w-0 truncate font-medium hover:underline">{p.name}</Link>
                    <span className="shrink-0 tabular-nums text-muted-foreground"><strong className="text-foreground">{p.views}</strong> {t('views')} · {p.people} {t('people')}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.sources.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-muted-foreground">{t('They came from')}</span>
              {data.sources.map((s) => <span key={s.source} className="rounded-full bg-muted px-2.5 py-1 font-semibold">{t(s.source)} <span className="text-muted-foreground">{s.people}</span></span>)}
            </div>
          )}
          <p className="text-[11px] text-muted-foreground">{t('Your own visits are not counted.')}</p>
        </>
      )}
    </section>
  )
}

function Stat({ icon: Icon, value, label }: { icon: typeof Eye; value: number; label: string }) {
  return (
    <div className="rounded-xl bg-muted p-3">
      <Icon className="size-4 text-primary" />
      <p className="mt-1 text-xl font-extrabold tabular-nums">{value}</p>
      <p className="text-[11px] leading-tight text-muted-foreground">{label}</p>
    </div>
  )
}
