import { useMutation, useQueryClient } from '@tanstack/react-query'
import { LocateFixed, MapPin, Search } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { LocationPicker, type Pin } from '@/components/location-picker'
import { PlaceSearch } from '@/components/place-search'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useT } from '@/lib/i18n'
import { locateOnce } from '@/lib/near'
import { sellerApi, type MyShop } from '@/lib/seller-api'
import { cn } from '@/lib/utils'

/**
 * Where the shop is, for buyers' "near me": the phone's GPS, a place search, or a pin on the map. Buyers see it within
 * about 150 m unless the seller allows the exact spot; "just me" sellers are shown only as their area.
 */
export function ShopLocationCard({ shop }: { shop: MyShop }) {
  const t = useT()
  const qc = useQueryClient()
  const [mode, setMode] = useState<'gps' | 'search' | 'map'>('map')
  const [pin, setPin] = useState<Pin | null>(shop.locationPinned && shop.lat != null && shop.lng != null ? { lat: shop.lat, lng: shop.lng } : null)
  const [label, setLabel] = useState<string>('')
  const [exact, setExact] = useState(shop.locationExact ?? false)
  const [locating, setLocating] = useState(false)
  const individual = shop.kind === 'INDIVIDUAL'
  const save = useMutation({
    mutationFn: () => sellerApi.setLocation(pin ? { lat: pin.lat, lng: pin.lng, exact: exact && !individual } : { lat: null, lng: null, exact: false }),
    onSuccess: (s) => { qc.setQueryData(['seller-shop'], s); toast.success(pin ? t('Location saved. Buyers near you will see your items first.') : t('Location removed.')) },
    onError: (e) => toast.error(e.message),
  })
  const gps = async () => {
    setMode('gps')
    setLocating(true)
    try {
      const p = await locateOnce()
      setPin(p)
      setLabel(t('Your current location'))
    } catch (e) {
      toast.error((e as Error).message === 'DENIED' ? t('Allow location in your browser to use this. Or search or pick on the map.') : t('Your location could not be found. Search or pick on the map.'))
    } finally {
      setLocating(false)
    }
  }
  const opt = (on: boolean) => cn('flex flex-col items-center gap-1 rounded-2xl border-2 px-2 py-3 text-xs font-bold transition', on ? 'border-primary bg-primary/10 text-primary' : 'bg-card hover:border-primary/40')
  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold"><MapPin className="size-5 text-primary" /> {t('Shop location')}</h2>
            <p className="text-sm text-muted-foreground">{t('Buyers near you see your items first, with how far they are.')}</p>
          </div>
          {shop.locationPinned
            ? <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">{t('Set')}</span>
            : <span className="shrink-0 rounded-full bg-amber-soft px-2.5 py-1 text-xs font-bold text-amber-ink">{t('Not set yet')}</span>}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button type="button" className={opt(mode === 'gps')} onClick={() => void gps()} disabled={locating}><LocateFixed className="size-5" />{locating ? t('Finding you…') : t('Use my location')}</button>
          <button type="button" className={opt(mode === 'search')} onClick={() => setMode('search')}><Search className="size-5" />{t('Search a place')}</button>
          <button type="button" className={opt(mode === 'map')} onClick={() => setMode('map')}><MapPin className="size-5" />{t('Pick on map')}</button>
        </div>
        {mode === 'search' && <PlaceSearch autoFocus onPick={(p) => { setPin({ lat: p.lat, lng: p.lng }); setLabel(p.label); setMode('map') }} />}
        {mode !== 'search' && (
          <LocationPicker value={pin} onChange={(p) => { setPin(p); if (p) setLabel('') }}
            note={individual ? t('Buyers only see your area, never this exact spot.') : exact ? t('Buyers see this exact spot.') : t('Buyers see your shop within about 150 m, not the exact door.')} />
        )}
        {label && pin && <p className="text-sm font-semibold">📍 {label}</p>}
        {!individual && (
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border bg-card px-3.5 py-3 text-sm font-semibold">
            <span>{t('Show my exact shop location')}<span className="block text-xs font-normal text-muted-foreground">{t('Off: buyers see it within about 150 m')}</span></span>
            <input type="checkbox" className="peer sr-only" checked={exact} onChange={(e) => setExact(e.target.checked)} />
            <span className="relative h-7 w-12 shrink-0 rounded-full bg-muted transition peer-checked:bg-[#1E7A4E] after:absolute after:left-1 after:top-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" aria-hidden />
          </label>
        )}
        <Button className="h-11 w-full" disabled={save.isPending || (!pin && !shop.locationPinned)} onClick={() => save.mutate()}>{t('Save location')}</Button>
      </CardContent>
    </Card>
  )
}
