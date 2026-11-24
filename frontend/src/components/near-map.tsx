import 'leaflet/dist/leaflet.css'

import L from 'leaflet'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'

import { FadeImage } from '@/components/fade-image'
import { PricePer } from '@/components/price-per'
import type { Product } from '@/lib/api'
import { formatETB } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { formatKm, km, useNear } from '@/lib/near'

const SODO: [number, number] = [6.8565, 37.757]
const price = (v: number) => (v >= 1000 ? `${Math.round(v / 100) / 10}k` : String(Math.round(v)))

/**
 * The marketplace as a map: each item's price where its seller is (rounded for privacy), the buyer's spot and how far
 * they look. Tap a price to see the item below; items from one seller share a pin.
 */
export function NearMap({ products }: { products: Product[] }) {
  const t = useT()
  const { point, radiusKm } = useNear()
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const [picked, setPicked] = useState<Product[] | null>(null)
  const groups = useMemo(() => {
    const by = new Map<string, Product[]>()
    for (const p of products) {
      if (p.lat == null || p.lng == null) continue
      const k = `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`
      by.set(k, [...(by.get(k) ?? []), p])
    }
    return [...by.values()]
  }, [products])

  useEffect(() => {
    if (!el.current) return
    const m = L.map(el.current, { zoomControl: true, scrollWheelZoom: true, zoomAnimation: true, fadeAnimation: false, markerZoomAnimation: false })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m)
    m.setView(SODO, 14)
    map.current = m
    layer.current = L.layerGroup().addTo(m)
    const resize = window.setTimeout(() => m.invalidateSize(), 50)
    return () => {
      window.clearTimeout(resize)
      m.stop()
      m.off()
      m.remove()
      map.current = null
      layer.current = null
    }
  }, [])

  useEffect(() => {
    const m = map.current
    const lg = layer.current
    if (!m || !lg) return
    lg.clearLayers()
    const bounds: L.LatLngExpression[] = []
    if (point) {
      if (radiusKm) L.circle([point.lat, point.lng], { radius: radiusKm * 1000, color: '#2a78d6', weight: 2, fillColor: '#2a78d6', fillOpacity: 0.07 }).addTo(lg)
      L.marker([point.lat, point.lng], { icon: L.divIcon({ className: '', html: '<span class="near-me-dot"></span>', iconSize: [22, 22], iconAnchor: [11, 11] }), zIndexOffset: 1000 }).addTo(lg)
      bounds.push([point.lat, point.lng])
    }
    for (const g of groups) {
      const first = g[0]
      const label = g.length > 1 ? `${g.length} · ${price(Math.min(...g.map((x) => x.price)))}+` : price(first.price)
      const mk = L.marker([first.lat!, first.lng!], { icon: L.divIcon({ className: '', html: `<span class="near-price">${label}</span>`, iconSize: [0, 0] }) }).addTo(lg)
      mk.on('click', () => setPicked(g))
      bounds.push([first.lat!, first.lng!])
    }
    if (bounds.length > 1) m.fitBounds(L.latLngBounds(bounds), { padding: [40, 40], maxZoom: 16, animate: false })
    else if (bounds.length === 1) m.setView(bounds[0], 15, { animate: false })
  }, [groups, point, radiusKm])

  return (
    <div className="relative mt-6 overflow-hidden rounded-3xl border shadow-sm">
      <div ref={el} className="h-[68vh] min-h-[420px] w-full" role="application" aria-label={t('Map of items near you')} />
      {groups.length === 0 && (
        <p className="pointer-events-none absolute inset-x-6 top-6 z-[500] rounded-2xl bg-card/95 p-4 text-center text-sm shadow">{t('No items with a location here yet. Try a bigger distance or another category.')}</p>
      )}
      {picked && (
        <div className="absolute inset-x-3 bottom-3 z-[500] max-h-[45%] space-y-2 overflow-y-auto rounded-2xl bg-card p-2 shadow-2xl animate-in slide-in-from-bottom-4 duration-300">
          {picked.map((p) => {
            const d = point && p.lat != null && p.lng != null ? km(point.lat, point.lng, p.lat, p.lng) : null
            return (
              <Link key={p.id} to={`/product/${p.slug}`} className="flex items-center gap-3 rounded-xl p-1.5 hover:bg-muted">
                {p.imageUrl ? <FadeImage src={p.imageUrl} alt="" className="h-16 w-20 shrink-0 rounded-xl object-cover" /> : <span className="h-16 w-20 shrink-0 rounded-xl bg-muted" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{p.name}</span>
                  <span className="block font-extrabold">{formatETB(p.price)}<PricePer per={p.pricePer} /></span>
                  <span className="block truncate text-xs text-muted-foreground">{p.seller?.name}{p.area ? ` · ${p.area}` : ''}{d != null && <> · <strong className="text-[#174f96] dark:text-[#9cc2f2]">{formatKm(d)}</strong></>}</span>
                </span>
              </Link>
            )
          })}
          <button type="button" onClick={() => setPicked(null)} className="w-full py-1 text-xs font-semibold text-muted-foreground">{t('Close')}</button>
        </div>
      )}
    </div>
  )
}
