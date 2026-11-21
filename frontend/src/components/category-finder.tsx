import { ChevronLeft, ChevronRight, LayoutGrid, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import type { Category } from '@/lib/api'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'

/**
 * Finding one category among many: type a few letters ("sho" finds Shoes), or open a main category to see its types.
 * Replaces scrolling a long row of chips. Matches the category name in English and in Amharic.
 */
export function CategoryFinder({
  open,
  onOpenChange,
  categories,
  currentSlug,
  onPick,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  categories: Category[]
  currentSlug: string
  onPick: (slug: string | null) => void
}) {
  const t = useT()
  const [term, setTerm] = useState('')
  const [openMain, setOpenMain] = useState<Category | null>(null)
  const mains = useMemo(() => categories.filter((c) => !c.parentId), [categories])
  const subsOf = (id: number) => categories.filter((c) => c.parentId === id)
  const parentOf = (c: Category) => categories.find((p) => p.id === c.parentId)

  const typed = term.trim().toLowerCase()
  const matches = useMemo(() => {
    if (!typed) return []
    return categories
      .filter((c) => c.name.toLowerCase().includes(typed) || t(c.name).toLowerCase().includes(typed))
      // names that start with the letters first, then main categories before their types
      .sort((a, b) => Number(!a.name.toLowerCase().startsWith(typed)) - Number(!b.name.toLowerCase().startsWith(typed))
        || Number(!!a.parentId) - Number(!!b.parentId) || a.name.localeCompare(b.name))
      .slice(0, 30)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed, categories])

  const pick = (slug: string | null) => {
    onPick(slug)
    onOpenChange(false)
    setTerm('')
    setOpenMain(null)
  }

  const row = (c: Category, label: React.ReactNode, onClick: () => void, chevron = false) => (
    <button
      key={c.id}
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition hover:bg-accent',
        currentSlug === c.slug && 'bg-primary/10 font-semibold text-primary',
      )}
    >
      <span className="min-w-0 flex-1">{label}</span>
      {chevron && <ChevronRight className="size-4 shrink-0 text-muted-foreground" />}
    </button>
  )

  return (
    <Sheet open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) { setTerm(''); setOpenMain(null) } }}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b p-4 pb-3">
          <SheetTitle className="flex items-center gap-2"><LayoutGrid className="size-5 text-primary" /> {t('All categories')}</SheetTitle>
          <div className="relative mt-2">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder={t('Find a category, e.g. phones, shoes')}
              className="h-11 rounded-xl pl-9 pr-9"
              aria-label={t('Find a category')}
            />
            {term && (
              <button type="button" onClick={() => setTerm('')} aria-label={t('Clear')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted">
                <X className="size-4" />
              </button>
            )}
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-2">
          {typed ? (
            matches.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm text-muted-foreground">{t('No category matches “{term}”.', { term: term.trim() })}</p>
            ) : (
              matches.map((c) => {
                const parent = parentOf(c)
                return row(c, (
                  <>
                    <span className="block">{t(c.name)}</span>
                    {parent && <span className="block text-xs text-muted-foreground">{t('in {name}', { name: t(parent.name) })}</span>}
                  </>
                ), () => pick(c.slug))
              })
            )
          ) : openMain ? (
            <>
              <button type="button" onClick={() => setOpenMain(null)} className="mb-1 flex items-center gap-1 px-3 py-2 text-sm font-semibold text-primary hover:underline">
                <ChevronLeft className="size-4" /> {t('All categories')}
              </button>
              {row(openMain, <span className="font-semibold">{t('All {name}', { name: t(openMain.name).toLowerCase() })}</span>, () => pick(openMain.slug))}
              {subsOf(openMain.id).map((s) => row(s, t(s.name), () => pick(s.slug)))}
            </>
          ) : (
            <>
              {row({ id: -1, name: '', slug: '' } as Category, <span className="font-semibold">{t('Everything')}</span>, () => pick(null))}
              {mains.map((m) => {
                const n = subsOf(m.id).length
                return row(m, (
                  <>
                    <span className="block font-medium">{t(m.name)}</span>
                    {n > 0 && <span className="block text-xs text-muted-foreground">{t('{n} types', { n })}</span>}
                  </>
                ), () => (n > 0 ? setOpenMain(m) : pick(m.slug)), n > 0)
              })}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
