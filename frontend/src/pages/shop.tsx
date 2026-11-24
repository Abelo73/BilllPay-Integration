import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowUpDown, LayoutGrid, Search, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'

import { ProductCard } from '@/components/product-card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useSeo } from '@/lib/seo'
import { api } from '@/lib/api'
import { publicTrustApi } from '@/lib/trust-api'
import { trackSearch } from '@/lib/track'
import { useT } from '@/lib/i18n'
import { recordInterest } from '@/lib/interests'
import { specsApi } from '@/lib/specs-api'
import { cn } from '@/lib/utils'
import { SaveSearchButton } from '@/components/save-search'
import { CategoryFinder } from '@/components/category-finder'
import { ShopFilters } from '@/components/shop-filters'
import { activeFilterCount, PRICE_PRESETS, type ShopFilterValues } from '@/lib/shop-filters'
import { SearchSuggestions } from '@/components/search-suggestions'
import { rememberSearch } from '@/lib/recent-searches'
import { ProductCardSkeleton } from '@/components/skeletons'
import { NearBar } from '@/components/near-bar'
import { NearMap } from '@/components/near-map'
import { rough, useNear } from '@/lib/near'

export function ShopPage() {
  const t = useT()
  const [params, setParams] = useSearchParams()
  const category = params.get('category') ?? ''
  const q = params.get('q') ?? ''
  const page = Number(params.get('page') ?? 0)
  const minPrice = params.get('minPrice') ?? ''
  const maxPrice = params.get('maxPrice') ?? ''
  const area = params.get('area') ?? ''
  const condition = params.get('condition') ?? ''
  const [near, setNear] = useMyArea()
  const nearPoint = useNear((s) => s.point)
  const radiusKm = useNear((s) => s.radiusKm)
  const view = params.get('view') === 'map' ? 'map' : 'list'
  // near me: the default order becomes nearest first; the server only gets a rough point (about 1 km)
  const order = params.get('sort') ?? (nearPoint ? 'nearest' : 'newest')
  const areas = useQuery({ queryKey: ['areas'], queryFn: publicTrustApi.areas, staleTime: 10 * 60_000 })
  const [search, setSearch] = useState(q)
  const [typing, setTyping] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [finderOpen, setFinderOpen] = useState(false)

  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    if (!('page' in changes)) next.delete('page')
    setParams(next, { replace: true })
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      if (search !== q) {
        update({ q: search || null })
        rememberSearch(search)
      }
    }, 300)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  const categories = useQuery({ queryKey: ['categories'], queryFn: api.categories })
  const all = categories.data ?? []
  const current = all.find((c) => c.slug === category)
  const main = current?.parentId ? all.find((c) => c.id === current.parentId) : current
  const subs = main ? all.filter((c) => c.parentId === main.id) : []
  // a category is its own page in Google; searches and filtered lists are not listed (endless near-copies)
  const filtered = !!(q || page || minPrice || maxPrice || area || condition)
  useSeo(category && !current && categories.isLoading ? null : {
    title: current ? `${current.name} in Wolaita Sodo` : q ? `“${q}” in Wolaita Sodo` : 'Shop everything in Wolaita Sodo',
    description: current
      ? `Buy and sell ${current.name.toLowerCase()} with shops and people in Wolaita Sodo on Sodo Gebeya.`
      : 'Everything for sale in Wolaita Sodo: new and used, from local shops and people. Free to join.',
    noindex: filtered,
  }, current && !filtered ? `/shop?category=${current.slug}` : '/shop')
  const specFilters = Object.fromEntries([...params.entries()].filter(([k]) => k.startsWith('spec.'))) as Record<`spec.${string}`, string>
  const filterKey = JSON.stringify(specFilters)
  const facets = useQuery({
    queryKey: ['facets', category],
    queryFn: () => specsApi.bySlug(category, true),
    enabled: !!category,
    staleTime: 60_000,
  })
  const products = useQuery({
    queryKey: ['products', category, q, order, page, filterKey, minPrice, maxPrice, area, near, condition, nearPoint && rough(nearPoint.lat), nearPoint && rough(nearPoint.lng), radiusKm, view],
    queryFn: () => api.products({ category, q, sort: order, page, size: view === 'map' ? 48 : 12, minPrice, maxPrice, area, near, condition, ...specFilters,
      ...(nearPoint ? { lat: rough(nearPoint.lat), lng: rough(nearPoint.lng), ...(radiusKm ? { radiusKm } : {}) } : {}) }),
    placeholderData: keepPreviousData,
  })
  // "For you" (on this device only): an opened category counts at once; a search counts once its results are in and
  // the words have stayed the same for 2 seconds, so half-typed words ("lap", "lapt") don't count
  useEffect(() => {
    if (current) recordInterest({ kind: 'category', category: current.slug, categoryName: current.name })
  }, [current])
  const results = products.data?.content
  // the Traffic page: what people search for, and which searches find nothing (things to bring sellers for)
  useEffect(() => {
    if (!q || !products.data || products.isPlaceholderData) return
    const timer = setTimeout(() => trackSearch(q, products.data.totalElements), 2000)
    return () => clearTimeout(timer)
  }, [q, products.data, products.isPlaceholderData])
  useEffect(() => {
    if (!q || !results) return
    const timer = setTimeout(() => {
      const counts = new Map<string, { slug: string; name: string; n: number }>()
      for (const r of results) {
        const c = counts.get(r.categorySlug) ?? { slug: r.categorySlug, name: r.categoryName, n: 0 }
        c.n++
        counts.set(r.categorySlug, c)
      }
      // the category most results are in, when it's at least half of them
      const top = [...counts.values()].sort((a, b) => b.n - a.n)[0]
      const clear = top && top.n * 2 >= results.length ? top : undefined
      recordInterest({ kind: 'search', term: q, category: clear?.slug, categoryName: clear?.name })
    }, 2000)
    return () => clearTimeout(timer)
  }, [q, results])

  /** Picking another category clears the detail filters (they belong to the old one). */
  const pickCategory = (slug: string | null) => {
    const changes: Record<string, string | null> = { category: slug }
    for (const k of Object.keys(specFilters)) changes[k] = null
    update(changes)
  }

  // Filters as one set: the sheet edits a draft of these, and the chips below the search remove them one by one.
  const filterValues: ShopFilterValues = {
    minPrice, maxPrice, condition, area, near,
    specs: Object.fromEntries(Object.entries(specFilters).map(([k, v]) => [k.slice(5), v])),
  }
  const applyFilters = (next: ShopFilterValues) => {
    const changes: Record<string, string | null> = {
      minPrice: next.minPrice || null, maxPrice: next.maxPrice || null, condition: next.condition || null, area: next.area || null,
    }
    for (const k of Object.keys(specFilters)) changes[k] = null
    for (const [k, v] of Object.entries(next.specs)) if (v) changes[`spec.${k}`] = v
    update(changes)
    if (next.near !== near) setNear(next.near)
  }
  const activeCount = activeFilterCount(filterValues)
  const facetLabel = (key: string) => facets.data?.facets.find((f) => f.key === key)?.label ?? key
  const conditionLabel: Record<string, string> = { NEW: 'New', LIKE_NEW: 'Like new', USED: 'Used' }
  const priceLabel = () => {
    const preset = PRICE_PRESETS.find((p) => p.min === minPrice && p.max === maxPrice)
    if (preset) return t(preset.label) + ' ' + t('birr')
    if (minPrice && maxPrice) return `${Number(minPrice).toLocaleString()} – ${Number(maxPrice).toLocaleString()} ${t('birr')}`
    return minPrice ? t('From {n} birr', { n: Number(minPrice).toLocaleString() }) : t('Up to {n} birr', { n: Number(maxPrice).toLocaleString() })
  }
  const mains = all.filter((c) => !c.parentId)
  const total = products.data?.totalElements

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">{current ? t(current.name) : t('Shop')}</h1>
          <p className="text-muted-foreground">{t('Everything in stock, priced in Ethiopian Birr.')}</p>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {/* One line: search, Filters, Sort */}
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={() => setTyping(true)}
              onBlur={() => setTyping(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setTyping(false)
                  update({ q: search.trim() || null })
                  rememberSearch(search)
                }
                if (e.key === 'Escape') setTyping(false)
              }}
              placeholder={t('Search products')}
              className="h-12 rounded-2xl bg-card pl-11 pr-10 text-base shadow-sm"
              role="combobox"
              aria-expanded={typing}
              aria-autocomplete="list"
            />
            {search && (
              <button type="button" aria-label={t('Clear')} onClick={() => { setSearch(''); update({ q: null }) }}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted">
                <X className="size-4" />
              </button>
            )}
            {typing && (
              <SearchSuggestions
                term={search}
                onPick={(picked) => {
                  setSearch(picked)
                  setTyping(false)
                  update({ q: picked || null })
                  rememberSearch(picked)
                }}
                onPickCategory={(slug) => {
                  setSearch('')
                  setTyping(false)
                  const changes: Record<string, string | null> = { category: slug, q: null }
                  for (const k of Object.keys(specFilters)) changes[k] = null
                  update(changes)
                }}
              />
            )}
          </div>
          <Button variant="outline" className="relative h-12 shrink-0 rounded-2xl bg-card px-4" onClick={() => setFiltersOpen(true)}>
            <SlidersHorizontal className="size-5" />
            <span className="hidden sm:inline">{t('Filters')}</span>
            {activeCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">{activeCount}</span>
            )}
          </Button>
          <Select value={order} onValueChange={(v) => update({ sort: v === (nearPoint ? 'nearest' : 'newest') ? null : v })}>
            {/* On a phone just the sort icon; on a wider screen the chosen order in words */}
            <SelectTrigger className="h-12 w-12 shrink-0 justify-center rounded-2xl bg-card px-0 sm:w-48 sm:justify-between sm:px-3 [&>svg:last-child]:hidden sm:[&>svg:last-child]:block" aria-label={t('Sort')}>
              <ArrowUpDown className="size-5 sm:hidden" />
              <span className="hidden sm:inline"><SelectValue /></span>
            </SelectTrigger>
            <SelectContent>
              {nearPoint && <SelectItem value="nearest">{t('Nearest first')}</SelectItem>}
              <SelectItem value="newest">{t('Newest')}</SelectItem>
              <SelectItem value="price_asc">{t('Price: low to high')}</SelectItem>
              <SelectItem value="price_desc">{t('Price: high to low')}</SelectItem>
              <SelectItem value="name">{t('Name')}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Categories: the main ones as quick chips, and a finder for all of them */}
        <div className="smooth-x -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [&>*]:shrink-0 [&>*]:whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button type="button" onClick={() => setFinderOpen(true)}
            className="flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/5 px-3.5 py-1.5 text-sm font-semibold text-primary transition hover:bg-primary/10">
            <LayoutGrid className="size-4" /> {t('All categories')}
          </button>
          <Chip active={!category} onClick={() => pickCategory(null)}>{t('All')}</Chip>
          {mains.map((c) => (
            <Chip key={c.slug} active={main?.id === c.id} onClick={() => pickCategory(c.slug)}>
              {t(c.name)}
            </Chip>
          ))}
        </div>

        {subs.length > 0 && main && (
          <div className="smooth-x -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [&>*]:shrink-0 [&>*]:whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label={t('{name} types', { name: main.name })}>
            <SubChip active={current?.id === main.id} onClick={() => pickCategory(main.slug)}>{t('All {name}', { name: t(main.name).toLowerCase() })}</SubChip>
            {subs.map((s) => (
              <SubChip key={s.slug} active={current?.id === s.id} onClick={() => pickCategory(s.slug)}>{t(s.name)}</SubChip>
            ))}
          </div>
        )}

        <NearBar view={view} onView={(v) => update({ view: v === 'map' ? 'map' : null })} />

        {/* What is on, each removable; the count; save this search */}
        <div className="flex flex-wrap items-center gap-2">
          {total !== undefined && (
            <span className="mr-1 text-sm font-semibold tabular-nums">{t('{n} results', { n: total.toLocaleString() })}</span>
          )}
          {q && <ActiveChip onRemove={() => { setSearch(''); update({ q: null }) }}>“{q}”</ActiveChip>}
          {(minPrice || maxPrice) && <ActiveChip onRemove={() => update({ minPrice: null, maxPrice: null })}>{priceLabel()}</ActiveChip>}
          {condition && <ActiveChip onRemove={() => update({ condition: null })}>{t(conditionLabel[condition] ?? condition)}</ActiveChip>}
          {area && <ActiveChip onRemove={() => update({ area: null })}>{area}</ActiveChip>}
          {Object.entries(specFilters).map(([k, v]) => (
            <ActiveChip key={k} onRemove={() => update({ [k]: null })}>{t(facetLabel(k.slice(5)))}: {v === 'true' ? t('Yes') : v === 'false' ? t('No') : v}</ActiveChip>
          ))}
          {(activeCount > 0 || q) && (
            <button type="button" className="text-sm font-semibold text-primary hover:underline"
              onClick={() => { setSearch(''); applyFilters({ minPrice: '', maxPrice: '', condition: '', area: '', near, specs: {} }); update({ q: null }) }}>
              {t('Clear all')}
            </button>
          )}
          <div className="ml-auto">
            <SaveSearchButton
              input={{
                q: q || undefined,
                category: category || undefined,
                specs: filterValues.specs,
                minPrice: minPrice ? Number(minPrice) : null,
                maxPrice: maxPrice ? Number(maxPrice) : null,
              }}
              disabled={!q && !category}
            />
          </div>
        </div>
      </div>

      <CategoryFinder open={finderOpen} onOpenChange={setFinderOpen} categories={all} currentSlug={category} onPick={pickCategory} />
      <ShopFilters open={filtersOpen} onOpenChange={setFiltersOpen} values={filterValues} areas={areas.data ?? []}
        facets={facets.data?.facets ?? []} onApply={applyFilters} />

      {view === 'map' && products.data && <NearMap products={products.data.content} />}
      <div className={cn('sk-stagger mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4', view === 'map' && 'hidden')}>
        {products.isLoading && Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} style={{ '--i': i } as React.CSSProperties} />)}
        {products.data?.content.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
      {products.isError && (
        <p className="mt-8 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          {t('Products could not be loaded. Please try again.')}
        </p>
      )}
      {products.data && products.data.content.length === 0 && (
        <div className="mt-8 space-y-3 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          <p>{q ? t('Nothing matches "{q}".', { q }) : t('No products match your filters.')}</p>
          <ul className="space-y-1">
            {q && <li>{t('Check the spelling, or use fewer words.')}</li>}
            {(minPrice || maxPrice || area || condition) && <li>{t('Try removing a filter, such as the price or the area.')}</li>}
            <li>{t('Browse the categories instead.')}</li>
          </ul>
          <Link to="/categories" className="inline-block font-semibold text-brand hover:underline">{t('All categories')}</Link>
        </div>
      )}

      {products.data && products.data.totalPages > 1 && (
        <div className="mt-10 flex items-center justify-center gap-3">
          <Button variant="outline" disabled={page === 0} onClick={() => update({ page: String(page - 1) })}>
            {t('Previous')}
          </Button>
          <span className="text-sm text-muted-foreground">
            {t('Page {page} of {pages}', { page: page + 1, pages: products.data.totalPages })}
          </span>
          <Button
            variant="outline"
            disabled={page + 1 >= products.data.totalPages}
            onClick={() => update({ page: String(page + 1) })}
          >
            {t('Next')}
          </Button>
        </div>
      )}
    </div>
  )
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-full border px-3.5 py-1.5 text-sm font-medium transition',
        active ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted',
      )}
    >
      {children}
    </button>
  )
}

function ActiveChip({ onRemove, children }: { onRemove: () => void; children: React.ReactNode }) {
  const t = useT()
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 py-1 pl-3 pr-1 text-sm font-medium text-primary">
      {children}
      <button type="button" onClick={onRemove} aria-label={t('Remove')} className="rounded-full p-0.5 hover:bg-primary/15">
        <X className="size-3.5" />
      </button>
    </span>
  )
}

function SubChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'rounded-lg border px-3 py-1 text-sm transition',
        active ? 'border-primary bg-primary/10 font-semibold text-primary' : 'bg-background text-muted-foreground hover:bg-muted',
      )}
    >
      {children}
    </button>
  )
}

const MY_AREA = 'sodo-my-area'

/** The shopper's own area, remembered on this device: listings from there come first. */
function useMyArea(): [string, (v: string) => void] {
  const [v, setV] = useState(() => {
    try {
      return localStorage.getItem(MY_AREA) ?? ''
    } catch {
      return ''
    }
  })
  const set = (next: string) => {
    setV(next)
    try {
      if (next) localStorage.setItem(MY_AREA, next)
      else localStorage.removeItem(MY_AREA)
    } catch {
      /* private mode */
    }
  }
  return [v, set]
}
