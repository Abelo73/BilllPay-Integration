import { SlidersHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useT } from '@/lib/i18n'
import type { Facet } from '@/lib/specs-api'
import { PRICE_PRESETS, type ShopFilterValues } from '@/lib/shop-filters'
import { cn } from '@/lib/utils'

/**
 * All filters in one sheet, as tap-to-choose chips instead of dropdowns. Changes are a draft until "Show results",
 * so several can be set at once without the list jumping under the shopper's finger.
 */
export function ShopFilters({
  open,
  onOpenChange,
  values,
  areas,
  facets,
  onApply,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  values: ShopFilterValues
  areas: string[]
  facets: Facet[]
  onApply: (next: ShopFilterValues) => void
}) {
  const t = useT()
  const [draft, setDraft] = useState(values)
  useEffect(() => {
    if (open) setDraft(values)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const set = (patch: Partial<ShopFilterValues>) => setDraft((d) => ({ ...d, ...patch }))
  const empty: ShopFilterValues = { minPrice: '', maxPrice: '', condition: '', area: '', near: draft.near, specs: {} }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b p-4">
          <SheetTitle className="flex items-center gap-2"><SlidersHorizontal className="size-5 text-primary" /> {t('Filters')}</SheetTitle>
        </SheetHeader>

        <div className="flex-1 space-y-6 overflow-y-auto p-4">
          <Section title={t('Price (birr)')}>
            <div className="flex flex-wrap gap-2">
              {PRICE_PRESETS.map((p) => (
                <Choice key={p.label} active={draft.minPrice === p.min && draft.maxPrice === p.max} onClick={() =>
                  draft.minPrice === p.min && draft.maxPrice === p.max ? set({ minPrice: '', maxPrice: '' }) : set({ minPrice: p.min, maxPrice: p.max })}>
                  {t(p.label)}
                </Choice>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Input type="number" min={0} inputMode="numeric" value={draft.minPrice} onChange={(e) => set({ minPrice: e.target.value })} placeholder={t('From')} aria-label={t('Price from (birr)')} className="h-10" />
              <Input type="number" min={0} inputMode="numeric" value={draft.maxPrice} onChange={(e) => set({ maxPrice: e.target.value })} placeholder={t('To')} aria-label={t('Price to (birr)')} className="h-10" />
            </div>
          </Section>

          <Section title={t('Condition')}>
            <div className="flex flex-wrap gap-2">
              {[['', 'Any condition'], ['NEW', 'New'], ['LIKE_NEW', 'Like new'], ['USED', 'Used']].map(([v, label]) => (
                <Choice key={v} active={draft.condition === v} onClick={() => set({ condition: v })}>{t(label)}</Choice>
              ))}
            </div>
          </Section>

          {areas.length > 0 && (
            <Section title={t('Area')}>
              <div className="flex flex-wrap gap-2">
                <Choice active={!draft.area} onClick={() => set({ area: '' })}>{t('Anywhere in Sodo')}</Choice>
                {areas.map((a) => <Choice key={a} active={draft.area === a} onClick={() => set({ area: draft.area === a ? '' : a })}>{a}</Choice>)}
              </div>
            </Section>
          )}

          {facets.map((f) => (
            <Section key={f.key} title={t(f.label)}>
              <div className="flex flex-wrap gap-2">
                {f.values.map((v) => {
                  const on = draft.specs[f.key] === v.value
                  return (
                    <Choice key={v.value} active={on} onClick={() => set({ specs: { ...draft.specs, [f.key]: on ? '' : v.value } })}>
                      {f.type === 'YES_NO' ? (v.value === 'true' ? t('Yes') : t('No')) : v.value}
                      <span className={cn('ml-1 tabular-nums', on ? 'opacity-80' : 'text-muted-foreground')}>{v.count}</span>
                    </Choice>
                  )
                })}
              </div>
            </Section>
          ))}

          {areas.length > 0 && (
            <Section title={t('I am in (near me first)')}>
              <p className="-mt-1 mb-2 text-xs text-muted-foreground">{t('Listings from your area come first. Remembered on this phone.')}</p>
              <select value={draft.near} onChange={(e) => set({ near: e.target.value })}
                className={cn('block h-10 w-full rounded-lg border bg-card px-3 text-sm', draft.near && 'border-primary')}>
                <option value="">{t('Not set')}</option>
                {areas.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </Section>
          )}
        </div>

        <SheetFooter className="flex-row gap-2 border-t p-4">
          <Button variant="outline" className="flex-1" onClick={() => setDraft(empty)}>{t('Clear all')}</Button>
          <Button className="flex-[2]" onClick={() => { onApply(draft); onOpenChange(false) }}>{t('Show results')}</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2.5 text-sm font-bold">{title}</h3>
      {children}
    </section>
  )
}

function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'rounded-full border px-3.5 py-2 text-sm font-medium transition',
        active ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/50 hover:bg-muted',
      )}
    >
      {children}
    </button>
  )
}
