import { useQuery } from '@tanstack/react-query'
import { Clock, LayoutGrid, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'

import { PricePer } from '@/components/price-per'
import { api } from '@/lib/api'
import { forgetSearches, recentSearches } from '@/lib/recent-searches'
import { formatETB } from '@/lib/format'
import { useT } from '@/lib/i18n'

/**
 * Under the search box: recent searches when it is empty; while typing, a "search for" line, the matching categories
 * (so "shoe" offers Shoes straight away) and the first matching products. Mouse-down (not click) is used so the box
 * keeps focus while a row is picked. Without `onPickCategory`, a category opens the shop filtered to it.
 */
export function SearchSuggestions({ term, onPick, onPickCategory }: { term: string; onPick: (term: string) => void; onPickCategory?: (slug: string) => void }) {
  const t = useT()
  const navigate = useNavigate()
  const categories = useQuery({ queryKey: ['categories'], queryFn: api.categories, staleTime: 10 * 60_000 })
  const typed = term.trim()
  const [debounced, setDebounced] = useState(typed)
  const [recent, setRecent] = useState<string[]>(() => recentSearches())

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(typed), 250)
    return () => window.clearTimeout(id)
  }, [typed])

  const matches = useQuery({
    queryKey: ['search-suggest', debounced],
    queryFn: () => api.products({ q: debounced, size: 5, sort: 'newest' }),
    enabled: debounced.length >= 2,
    staleTime: 30_000,
  })

  const lower = typed.toLowerCase()
  const allCats = categories.data ?? []
  const catMatches = lower.length < 2 ? [] : allCats
    .filter((c) => c.name.toLowerCase().includes(lower) || t(c.name).toLowerCase().includes(lower))
    .sort((a, b) => Number(!a.name.toLowerCase().startsWith(lower)) - Number(!b.name.toLowerCase().startsWith(lower)))
    .slice(0, 4)
  const pickCategory = (slug: string) => (onPickCategory ? onPickCategory(slug) : navigate(`/shop?category=${encodeURIComponent(slug)}`))

  return (
    <div role="listbox" aria-label={t('Search suggestions')} className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-xl border bg-card shadow-lg" onMouseDown={(e) => e.preventDefault()}>
      {typed.length < 2 ? (
        recent.length > 0 ? (
          <div className="py-1">
            <div className="flex items-center justify-between px-3 py-1.5">
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t('Recent searches')}</p>
              <button
                type="button"
                className="text-xs font-semibold text-brand hover:underline"
                onClick={() => {
                  forgetSearches()
                  setRecent([])
                }}
              >
                {t('Clear')}
              </button>
            </div>
            {recent.map((r) => (
              <button key={r} type="button" onClick={() => onPick(r)} className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-accent">
                <Clock className="size-4 shrink-0 text-muted-foreground" /> <span className="truncate">{r}</span>
              </button>
            ))}
          </div>
        ) : null
      ) : (
        <div className="py-1">
          <button type="button" onClick={() => onPick(typed)} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm font-semibold hover:bg-accent">
            <Search className="size-4 shrink-0 text-brand" /> {t('Search for “{term}”', { term: typed })}
          </button>
          {catMatches.map((c) => {
            const parent = allCats.find((p) => p.id === c.parentId)
            return (
              <button key={c.id} type="button" onClick={() => pickCategory(c.slug)} className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm hover:bg-accent">
                <LayoutGrid className="size-4 shrink-0 text-primary" />
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-semibold">{t(c.name)}</span>
                  <span className="text-muted-foreground"> · {parent ? t('in {name}', { name: t(parent.name) }) : t('Category')}</span>
                </span>
              </button>
            )
          })}
          {catMatches.length > 0 && <div className="mx-3 my-1 border-t" />}
          {matches.data?.content.map((p) => (
            <Link key={p.id} to={`/product/${p.slug}`} className="flex items-center gap-3 px-3 py-2 hover:bg-accent">
              {p.imageUrl ? <img src={p.imageUrl} alt="" className="size-10 shrink-0 rounded-lg object-cover" /> : <span className="size-10 shrink-0 rounded-lg bg-muted" />}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{p.name}</span>
                <span className="block text-xs tabular-nums text-muted-foreground">{formatETB(p.price)}<PricePer per={p.pricePer} className="" /></span>
              </span>
            </Link>
          ))}
          {matches.data && matches.data.content.length === 0 && <p className="px-3 py-2 text-sm text-muted-foreground">{t('No products match yet. Press search to see all results.')}</p>}
        </div>
      )}
    </div>
  )
}
