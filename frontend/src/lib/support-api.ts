import { ApiError, request } from '@/lib/api'
import { sessionToken } from '@/store/session'

/** Support chat with the Sodo Gebeya team: text, photos and voice notes. */
export type SupportMessage = {
  id: number
  fromTeam: boolean
  /** TEXT, IMAGE or AUDIO */
  kind: 'TEXT' | 'IMAGE' | 'AUDIO'
  body: string | null
  seconds: number | null
  createdAt: string
  /** private: fetched with the signed-in token (see fetchMedia) */
  mediaUrl: string | null
  /** staff screens only: the staff member who wrote it */
  staffEmail?: string | null
}

export type SupportThread = { id: number; messages: SupportMessage[] }

const json = (body: unknown) => ({ method: 'POST', body: JSON.stringify(body) })

/** Sends a file (photo or voice) with the given sign-in token. */
export async function uploadSupportFile(path: string, token: string | null, file: Blob, name: string): Promise<SupportMessage> {
  const form = new FormData()
  form.append('file', file, name)
  const res = await fetch(`/api${path}`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  })
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => ({})))
  return res.json()
}

/** Downloads private media with the sign-in token and returns a local URL for <img> or <audio>. */
export async function fetchMedia(path: string, token: string | null): Promise<string> {
  const res = await fetch(`/api${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => ({})))
  return URL.createObjectURL(await res.blob())
}

export const supportApi = {
  thread: (after = 0) => request<SupportThread>(`/support?after=${after}`),
  send: (text: string) => request<SupportMessage>('/support/messages', json({ text })),
  image: (file: File) => uploadSupportFile('/support/images', sessionToken(), file, 'photo'),
  voice: (audio: Blob, seconds: number) => uploadSupportFile(`/support/voice?seconds=${seconds}`, sessionToken(), audio, 'voice'),
  unread: () => request<{ unread: number }>('/support/unread'),
}
