import 'leaflet/dist/leaflet.css'

import L from 'leaflet'
import { MapPin } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { NearSheet } from '@/components/near-bar'
import { useT } from '@/lib/i18n'
import { formatKm, km, useDistance, useNear } from '@/lib/near'

/** "📍 Arada · 1.2 km" on a product card. */
export function DistanceTag({ lat, lng, area }: { lat?: number | null; lng?: number | null; area?: string | null }) {
  const d = useDistance(lat, lng)
  if (d == null) return null
  return (
    <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#e8f0fb] px-2 py-0.5 text-[11px] font-bold text-[#174f96] dark:bg-[#1b2a3d] dark:text-[#9cc2f2]">
      <MapPin className="size-3" /> {area ? `${area} · ` : ''}{formatKm(d)}
    </span>
  )
}

/**
 * On the product page: how far the seller is and a small map from the buyer to the seller (rounded for privacy).
 * Without the buyer's location: a button to set it.
 */
export function ProductDistance({ lat, lng, area, sellerName }: { lat?: number | null; lng?: number | null; area?: string | null; sellerName?: string }) {
  const t = useT()
  const { point, set } = useNear()
  const [open, setOpen] = useState(false)
  const el = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!el.current || lat == null || lng == null) return
    const m = L.map(el.current, { zoomAnimation: false, fadeAnimation: false, zoomControl: false, attributionControl: true, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(m)
    L.circle([lat, lng], { radius: 150, color: '#C1121F', weight: 2, dashArray: '4 4', fillColor: '#C1121F', fillOpacity: 0.12 }).addTo(m)
    L.marker([lat, lng], { icon: L.divIcon({ className: 'sodo-pin', html: '<span class="sodo-pin-dot sodo-pin-home">📍</span>', iconSize: [30, 30], iconAnchor: [15, 30] }) }).addTo(m)
    if (point) {
      L.polyline([[point.lat, point.lng], [lat, lng]], { color: '#2a78d6', weight: 3, dashArray: '6 6' }).addTo(m)
      L.marker([point.lat, point.lng], { icon: L.divIcon({ className: '', html: '<span class="near-me-dot"></span>', iconSize: [22, 22], iconAnchor: [11, 11] }) }).addTo(m)
      m.fitBounds(L.latLngBounds([[point.lat, point.lng], [lat, lng]]), { padding: [28, 28], maxZoom: 16, animate: false })
    } else {
      m.setView([lat, lng], 15, { animate: false })
    }
    const resize = window.setTimeout(() => m.invalidateSize(), 50)
    return () => {
      window.clearTimeout(resize)
      m.stop()
      m.off()
      m.remove()
    }
  }, [lat, lng, point])
  if (lat == null || lng == null) return null
  const d = point ? km(point.lat, point.lng, lat, lng) : null
  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div>
          <p className="flex items-center gap-1.5 font-bold"><MapPin className="size-4 text-primary" /> {d != null ? t('About {d} from you', { d: formatKm(d) }) : t('Where it is')}</p>
          <p className="text-xs text-muted-foreground">{[area, sellerName].filter(Boolean).join(' · ')}</p>
        </div>
        {d == null && <button type="button" onClick={() => setOpen(true)} className="shrink-0 rounded-full border border-[#2a78d6]/50 px-3 py-1.5 text-xs font-bold text-[#174f96] hover:bg-[#e8f0fb] dark:text-[#9cc2f2]">{t('How far is it?')}</button>}
      </div>
      <div ref={el} className="h-40 w-full" aria-label={t('Map')} />
      <p className="px-4 py-2 text-[11px] text-muted-foreground">🔒 {t('Shown within about 150 m for the seller’s privacy. Your location is never saved.')}</p>
      <NearSheet open={open} onOpenChange={setOpen} onSet={set} />
    </section>
  )
}
