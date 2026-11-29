import { adminToken } from '@/lib/admin-api'
import { ApiError, request } from '@/lib/api'

/** Looks: outfit photos grouped by style. Staff add them in Admin → Looks. */
export type LookImage = { id: number; url: string }
export type Look = {
  id: number
  title: string
  caption: string | null
  style: string
  styleEn: string
  styleAm: string
  productId: number | null
  productName: string | null
  createdAt: string
  images: LookImage[]
}
export type LookStyle = { key: string; en: string; am: string; count: number }
export type LookForm = { title: string; caption: string | null; style: string; productId: number | null }

async function adminRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const token = adminToken.get()
  const res = await fetch(`/api/admin${path}`, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => ({})))
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}

export const looksApi = {
  list: (style?: string, before?: number) => {
    const q = new URLSearchParams({ size: '12' })
    if (style) q.set('style', style)
    if (before) q.set('before', String(before))
    return request<Look[]>(`/looks?${q}`)
  },
  styles: () => request<LookStyle[]>('/looks/styles'),
  one: (id: number) => request<Look>(`/looks/${id}`),
  create: (f: LookForm) => adminRequest<Look>('/looks', { method: 'POST', body: JSON.stringify(f) }),
  addPhoto: (id: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return adminRequest<Look>(`/looks/${id}/images`, { method: 'POST', body: form })
  },
  removePhoto: (id: number, imageId: number) => adminRequest<Look>(`/looks/${id}/images/${imageId}`, { method: 'DELETE' }),
  remove: (id: number) => adminRequest<void>(`/looks/${id}`, { method: 'DELETE' }),
}
