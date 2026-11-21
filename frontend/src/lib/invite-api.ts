import { request } from '@/lib/api'
import { visitorId } from '@/lib/track'

export type MyInvites = { code: string; joined: number; joinedThisMonth: number; rank: number | null; recent: { name: string; at: string }[]; opened: number; openedFrom: { source: string; people: number }[] }
export type Leader = { rank: number; name: string; joined: number; me: boolean }
export type InviteClaim = { credited: boolean; reason: 'NOT_FOUND' | 'SELF' | 'ALREADY_INVITED' | 'NOT_NEW' | null }

export const inviteApi = {
  mine: () => request<MyInvites>('/me/invites'),
  claim: (code: string) => request<InviteClaim>('/me/invites/claim', { method: 'POST', body: JSON.stringify({ code, visitorId: visitorId() }) }),
  leaderboard: (period: 'month' | 'all') => request<Leader[]>(`/invites/leaderboard?period=${period}`),
}

/** An invite link opened on this phone is remembered for 30 days, until an account is opened. */
const KEY = 'sodo-invite'
const KEEP_MS = 30 * 24 * 60 * 60 * 1000

export function inviteLink(code: string) {
  return `${window.location.origin}/?invite=${encodeURIComponent(code)}`
}

/** Reads ?invite=CODE from the address the person arrived on and keeps it. */
export function captureInvite() {
  try {
    const code = new URLSearchParams(window.location.search).get('invite')?.trim()
    if (code && /^[A-Za-z0-9]{4,12}$/.test(code)) localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() }))
  } catch {
    // storage blocked: the invite can't be remembered on this phone
  }
}

export function pendingInvite(): string | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { code: string; at: number } | null
    if (!v || Date.now() - v.at > KEEP_MS) return null
    return v.code
  } catch {
    return null
  }
}

export function forgetInvite() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // nothing to forget
  }
}
