import { LocateFixed, List, Map as MapIcon, MapPin, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { PlaceSearch } from '@/components/place-search'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useT } from '@/lib/i18n'
import { locateOnce, useNear } from '@/lib/near'
import { cn } from '@/lib/utils'

const RADII = [1, 3, 5, 10]

/**
 * The marketplace's "near me" row: set where you are (GPS once, or choose an area or place), how far to look, and list
 * or map. The point stays on this phone.
 */
export function NearBar({ view, onView }: { view: 'list' | 'map'; onView: (v: 'list' | 'map') => void }) {
  const t = useT()
  const { point, radiusKm, set, setRadius } = useNear()
  const [open, setOpen] = useState(false)
  const chip = (on: boolean) => cn('shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-semibold transition', on ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted')
  return (
    <>
      <div className="flex items-center gap-2">
      <div className="smooth-x -ml-4 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-1 pl-4 sm:ml-0 sm:pl-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button type="button" onClick={() => setOpen(true)}
          className={cn('flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-bold transition',
            point ? 'border-[#2a78d6] bg-[#e8f0fb] text-[#174f96] dark:bg-[#1b2a3d] dark:text-[#9cc2f2]' : 'border-[#2a78d6]/50 bg-card text-[#174f96] hover:bg-[#e8f0fb] dark:text-[#9cc2f2]')}>
          <MapPin className="size-4" /> {point ? t('Near {place}', { place: point.label }) : t('Near me')}
        </button>
        {point && (
          <>
            {RADII.map((r) => <button key={r} type="button" className={chip(radiusKm === r)} onClick={() => setRadius(radiusKm === r ? null : r)}>{t('Within {n} km', { n: r })}</button>)}
            <button type="button" className={chip(radiusKm === null)} onClick={() => setRadius(null)}>{t('Anywhere')}</button>
          </>
        )}
      </div>
        <div className="flex shrink-0 rounded-full bg-muted p-1 text-sm font-semibold">
          <button type="button" aria-label={t('List')} aria-pressed={view === 'list'} onClick={() => onView('list')} className={cn('flex items-center gap-1 rounded-full px-3 py-1 transition', view === 'list' ? 'bg-card shadow-sm' : 'text-muted-foreground')}><List className="size-4" /><span className="hidden sm:inline">{t('List')}</span></button>
          <button type="button" aria-label={t('Map')} aria-pressed={view === 'map'} onClick={() => onView('map')} className={cn('flex items-center gap-1 rounded-full px-3 py-1 transition', view === 'map' ? 'bg-card shadow-sm' : 'text-muted-foreground')}><MapIcon className="size-4" /><span className="hidden sm:inline">{t('Map')}</span></button>
        </div>
      </div>
      <NearSheet open={open} onOpenChange={setOpen} onSet={(p) => { set(p); if (radiusKm === null) setRadius(3) }} onClear={point ? () => { set(null); setRadius(null) } : undefined} />
    </>
  )
}

/** Where are you? GPS once, or an area or place. Nothing is saved on the server. */
export function NearSheet({ open, onOpenChange, onSet, onClear }: { open: boolean; onOpenChange: (o: boolean) => void; onSet: (p: { lat: number; lng: number; label: string; source: 'gps' | 'area' | 'place' }) => void; onClear?: () => void }) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const gps = async () => {
    setBusy(true)
    try {
      const p = await locateOnce()
      onSet({ ...p, label: t('you'), source: 'gps' })
      onOpenChange(false)
    } catch (e) {
      toast.error((e as Error).message === 'DENIED' ? t('Location is blocked in your browser. Choose your area below instead.') : t('Your location could not be found. Choose your area below.'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[88vh] gap-0 overflow-y-auto rounded-t-3xl p-0 sm:mx-auto sm:max-w-lg">
        <SheetHeader className="border-b p-5 pb-4">
          <SheetTitle className="flex items-center gap-2"><MapPin className="size-5 text-primary" /> {t('Where are you?')}</SheetTitle>
          <p className="text-sm text-muted-foreground">{t('See items near you first, with how far they are.')}</p>
        </SheetHeader>
        <div className="space-y-5 p-5">
          <Button className="h-12 w-full rounded-2xl text-base" disabled={busy} onClick={() => void gps()}><LocateFixed /> {busy ? t('Finding you…') : t('Use my location')}</Button>
          <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-wide text-muted-foreground"><span className="h-px flex-1 bg-border" />{t('or choose')}<span className="h-px flex-1 bg-border" /></div>
          <PlaceSearch onPick={(p) => { onSet({ lat: p.lat, lng: p.lng, label: p.label, source: p.kind }); onOpenChange(false) }} />
          <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">🔒 {t('Your location is never saved. It stays on your phone; only a rough area (about 1 km) is used to find nearby items.')}</p>
          {onClear && <Button variant="ghost" className="w-full" onClick={() => { onClear(); onOpenChange(false) }}><X /> {t('Stop using my location')}</Button>}
        </div>
      </SheetContent>
    </Sheet>
  )
}
