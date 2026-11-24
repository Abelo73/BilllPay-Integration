import { useQuery } from '@tanstack/react-query'
import { Loader2, MapPin, Search } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Input } from '@/components/ui/input'
import { useT } from '@/lib/i18n'
import { nearApi, searchPlaces, type Place } from '@/lib/near'

/**
 * Find a place: Sodo's own areas first (from Admin → Areas), then real places around Wolaita Sodo from OpenStreetMap.
 */
export function PlaceSearch({ onPick, autoFocus }: { onPick: (p: { lat: number; lng: number; label: string; kind: 'area' | 'place' }) => void; autoFocus?: boolean }) {
  const t = useT()
  const [q, setQ] = useState('')
  const [places, setPlaces] = useState<Place[]>([])
  const [busy, setBusy] = useState(false)
  const areas = useQuery({ queryKey: ['area-points'], queryFn: nearApi.areaPoints, staleTime: 10 * 60_000 })
  const term = q.trim().toLowerCase()
  const shownAreas = (areas.data ?? []).filter((a) => !term || a.name.toLowerCase().includes(term))

  useEffect(() => {
    if (term.length < 3) { setPlaces([]); return }
    const c = new AbortController()
    const id = window.setTimeout(() => {
      setBusy(true)
      searchPlaces(q.trim(), c.signal).then(setPlaces).catch(() => setPlaces([])).finally(() => setBusy(false))
    }, 450)
    return () => { window.clearTimeout(id); c.abort() }
  }, [q, term])

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input autoFocus={autoFocus} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('e.g. Arada, bus station, university')} className="h-11 pl-9" aria-label={t('Search a place')} />
        {busy && <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>
      {shownAreas.length > 0 && (
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{t('Areas of Sodo')}</p>
          <ul className="mt-1.5 divide-y rounded-xl border bg-card">
            {shownAreas.map((a) => (
              <li key={a.name}><button type="button" onClick={() => onPick({ lat: a.lat, lng: a.lng, label: a.name, kind: 'area' })} className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-muted">
                <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary"><MapPin className="size-4" /></span>
                <span><span className="block font-semibold">{a.name}</span><span className="block text-xs text-muted-foreground">{t('Area · Wolaita Sodo')}</span></span>
              </button></li>
            ))}
          </ul>
        </div>
      )}
      {places.length > 0 && (
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{t('Places on the map')}</p>
          <ul className="mt-1.5 divide-y rounded-xl border bg-card">
            {places.map((p, i) => (
              <li key={i}><button type="button" onClick={() => onPick({ lat: p.lat, lng: p.lng, label: p.name, kind: 'place' })} className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-muted">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-amber-soft text-amber-ink"><MapPin className="size-4" /></span>
                <span className="min-w-0"><span className="block truncate font-semibold">{p.name}</span><span className="block truncate text-xs text-muted-foreground">{p.detail}</span></span>
              </button></li>
            ))}
          </ul>
        </div>
      )}
      {term.length >= 3 && !busy && places.length === 0 && shownAreas.length === 0 && <p className="text-sm text-muted-foreground">{t('No place found. Try another name, or pick on the map.')}</p>}
      <p className="text-[11px] text-muted-foreground">{t('Only places in and around Wolaita Sodo. Map search by OpenStreetMap.')}</p>
    </div>
  )
}
