import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ShoppingBag } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { type Look, looksApi } from '@/lib/looks-api'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'

/** /looks: outfits by style. Chips across the top (with how many looks each style has), then the photos. */
export function LooksPage() {
  const t = useT()
  const [style, setStyle] = useState<string | null>(null)
  const styles = useQuery({ queryKey: ['looks', 'styles'], queryFn: looksApi.styles })
  const list = useQuery({ queryKey: ['looks', 'list', style], queryFn: () => looksApi.list(style ?? undefined) })
  const total = (styles.data ?? []).reduce((n, s) => n + s.count, 0)

  return (
    <div className="mx-auto max-w-6xl space-y-6 py-6">
      <div>
        <h1 className="text-2xl font-extrabold">{t('Looks')}</h1>
        <p className="text-sm text-muted-foreground">{t('Outfit ideas from the Sodo Gebeya team, by style.')}</p>
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" role="tablist" aria-label={t('Styles')}>
        <button
          type="button"
          role="tab"
          aria-selected={style === null}
          onClick={() => setStyle(null)}
          className={cn(
            'h-11 shrink-0 rounded-full border px-4 text-sm font-semibold',
            style === null ? 'border-transparent bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
          )}
        >
          {t('All')} <span className="opacity-70">{total}</span>
        </button>
        {(styles.data ?? []).map((s) => (
          <button
            key={s.key}
            type="button"
            role="tab"
            aria-selected={style === s.key}
            onClick={() => setStyle(s.key)}
            className={cn(
              'h-11 shrink-0 rounded-full border px-4 text-sm font-semibold',
              style === s.key ? 'border-transparent bg-primary text-primary-foreground' : 'bg-background hover:bg-muted',
            )}
          >
            {t(s.en)} <span className="opacity-70">{s.count}</span>
          </button>
        ))}
      </div>

      {list.isLoading && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[3/4] rounded-2xl" />
          ))}
        </div>
      )}

      {list.data && list.data.length === 0 && (
        <p className="rounded-2xl border p-10 text-center text-sm text-muted-foreground">{t('No looks in this style yet.')}</p>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {list.data?.map((look) => <LookCard key={look.id} look={look} />)}
      </div>
    </div>
  )
}

function LookCard({ look }: { look: Look }) {
  const t = useT()
  const cover = look.images[0]?.url
  return (
    <Link to={`/looks/${look.id}`} className="group block overflow-hidden rounded-2xl border bg-card">
      <div className="relative aspect-[3/4] overflow-hidden bg-muted">
        {cover ? (
          <img src={cover} alt={look.title} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />
        ) : null}
        <span className="absolute left-2 top-2 rounded-full bg-background/90 px-2.5 py-1 text-xs font-bold">{t(look.styleEn)}</span>
      </div>
      <div className="space-y-0.5 p-3">
        <p className="truncate text-sm font-bold">{look.title}</p>
        <p className="truncate text-xs text-muted-foreground">{look.styleAm}</p>
      </div>
    </Link>
  )
}

/** /looks/:id: one look with all its photos, the caption, and a way to find the item in the market. */
export function LookPage() {
  const t = useT()
  const { id = '' } = useParams()
  const look = useQuery({ queryKey: ['looks', 'one', id], queryFn: () => looksApi.one(Number(id)), enabled: !!id })
  const [index, setIndex] = useState(0)
  const l = look.data

  if (look.isLoading) return <Skeleton className="mx-auto mt-6 aspect-[3/4] max-w-md rounded-2xl" />
  if (!l) return <p className="py-20 text-center text-muted-foreground">{t('This look is not here any more.')}</p>

  const photo = l.images[index]?.url
  return (
    <div className="mx-auto max-w-5xl space-y-5 py-6">
      <Link to="/looks" className="inline-flex h-11 items-center gap-1 text-sm font-semibold text-primary">
        <ChevronLeft className="size-4" aria-hidden /> {t('All looks')}
      </Link>
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-3">
          <div className="overflow-hidden rounded-2xl border bg-muted">
            {photo ? (
              <img src={photo} alt={l.title} className="mx-auto max-h-[78svh] w-full object-contain" />
            ) : null}
          </div>
          {l.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={t('Photos')}>
              {l.images.map((im, i) => (
                <button
                  key={im.id}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  onClick={() => setIndex(i)}
                  className={cn('size-16 shrink-0 overflow-hidden rounded-xl border-2', i === index ? 'border-primary' : 'border-transparent')}
                >
                  <img src={im.url} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <aside className="space-y-4 md:sticky md:top-24 md:self-start">
          <div>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">{t(l.styleEn)} · {l.styleAm}</span>
            <h1 className="mt-3 text-2xl font-extrabold">{l.title}</h1>
            {l.caption && <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{l.caption}</p>}
          </div>
          {l.productName && (
            <div className="rounded-2xl border bg-card p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t('Shop the look')}</p>
              <p className="mt-1 font-semibold">{l.productName}</p>
              <Button asChild className="mt-3 h-11 w-full">
                <Link to={`/shop?q=${encodeURIComponent(l.productName)}`}>
                  <ShoppingBag className="size-4" aria-hidden /> {t('Find it in the market')}
                </Link>
              </Button>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
