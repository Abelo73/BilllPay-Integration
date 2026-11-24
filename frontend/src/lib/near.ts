import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { request } from '@/lib/api'

/**
 * "Near me" for buyers. The point stays on this phone (localStorage); the server only gets a rough version of it
 * (about 1 km) to find nearby items, and does not keep it. Distances on cards are worked out here, on the phone.
 */
export type NearPoint = { lat: number; lng: number; label: string; source: 'gps' | 'area' | 'place' }
export type AreaPoint = { name: string; lat: number; lng: number }

type NearState = { point: NearPoint | null; radiusKm: number | null; set: (p: NearPoint | null) => void; setRadius: (r: number | null) => void }

export const useNear = create<NearState>()(
  persist((set) => ({ point: null, radiusKm: null, set: (point) => set({ point }), setRadius: (radiusKm) => set({ radiusKm }) }),
    { name: 'sg-near', storage: createJSONStorage(() => localStorage) }),
)

export const nearApi = {
  areaPoints: () => request<AreaPoint[]>('/areas/points'),
}

/** About 1 km: what the server sees. */
export const rough = (v: number) => Math.round(v * 100) / 100

export function km(aLat: number, aLng: number, bLat: number, bLng: number) {
  const r = (d: number) => (d * Math.PI) / 180
  const dLat = r(bLat - aLat)
  const dLng = r(bLng - aLng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

/** "350 m", "1.2 km", "14 km". */
export function formatKm(d: number) {
  if (d < 0.95) return `${Math.max(50, Math.round((d * 1000) / 50) * 50)} m`
  return d < 10 ? `${d.toFixed(1)} km` : `${Math.round(d)} km`
}

/** How far an item is from the buyer, or null when either point is unknown. */
export function useDistance(lat?: number | null, lng?: number | null) {
  const point = useNear((s) => s.point)
  if (!point || lat == null || lng == null) return null
  return km(point.lat, point.lng, lat, lng)
}

/** The phone's location, once. */
export function locateOnce(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('NO_GPS'))
    navigator.geolocation.getCurrentPosition((p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (e) => reject(new Error(e.code === 1 ? 'DENIED' : 'FAILED')), { enableHighAccuracy: true, timeout: 15000, maximumAge: 120000 })
  })
}

/** Places on the map around Wolaita Sodo (OpenStreetMap). Only the typed words are sent. */
export type Place = { name: string; detail: string; lat: number; lng: number }
export async function searchPlaces(q: string, signal?: AbortSignal): Promise<Place[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=et&bounded=1&viewbox=37.62,6.98,37.90,6.72&q=${encodeURIComponent(q)}`
  const res = await fetch(url, { signal, headers: { 'Accept-Language': 'en' } })
  if (!res.ok) return []
  const rows = (await res.json()) as { display_name: string; name?: string; lat: string; lon: string }[]
  return rows.map((r) => {
    const parts = r.display_name.split(',').map((x) => x.trim())
    return { name: r.name || parts[0], detail: parts.slice(1, 3).join(', '), lat: Number(r.lat), lng: Number(r.lon) }
  })
}
