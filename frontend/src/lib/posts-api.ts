import { adminToken } from '@/lib/admin-api'
import { ApiError, request } from '@/lib/api'

/** A channel post: text as written, prices and contacts, and its photos (in order). */
export type PostImage = { id: number; url: string }
export type Post = {
  id: number
  title: string
  body: string | null
  price: number | null
  sizes: string | null
  phones: string | null
  handle: string | null
  link: string | null
  footer: string | null
  tags: string | null
  createdAt: string
  images: PostImage[]
}
export type PostForm = {
  /** shop category key; empty = Shoes */
  category?: string | null
  title: string
  body: string | null
  price: number | null
  sizes: string | null
  phones: string | null
  handle: string | null
  link: string | null
  footer: string | null
  tags: string | null
}

/** Admin writes: same token and /api/admin base as the other admin calls. */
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

export type PostCategory = { key: string; en: string; am: string | null; count: number }

export const postsApi = {
  /** The shop's categories, with how many posts each has. Staff pick one when posting (default: Shoes). */
  categories: () => request<PostCategory[]>('/posts/categories'),
  /** Newest first; pass the id of the oldest post shown to get the next page. */
  list: (before?: number) => request<Post[]>(`/posts?size=10${before ? `&before=${before}` : ''}`),
  create: (f: PostForm) => adminRequest<Post>('/posts', { method: 'POST', body: JSON.stringify(f) }),
  addPhoto: (id: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return adminRequest<Post>(`/posts/${id}/images`, { method: 'POST', body: form })
  },
  removePhoto: (id: number, imageId: number) => adminRequest<Post>(`/posts/${id}/images/${imageId}`, { method: 'DELETE' }),
  remove: (id: number) => adminRequest<void>(`/posts/${id}`, { method: 'DELETE' }),
}
