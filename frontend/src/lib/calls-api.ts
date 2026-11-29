import { ApiError, request } from '@/lib/api'
import { sessionToken } from '@/store/session'

/** The connection settings for calls: whether they are on, and the servers to connect through. */
export type CallConfig = { enabled: boolean; iceServers: RTCIceServer[] }

/** A signal relayed from the other side: offer, answer, ice, hangup or decline. */
export type CallSignal = { conversationId: number; type: string; payload: string }

export const callsApi = {
  config: () => request<CallConfig>('/calls/config'),
  /** Sends one signal. The server answers 204 (no body), so this does not parse a response. */
  async signal(conversationId: number, type: 'offer' | 'answer' | 'ice' | 'hangup' | 'decline', payload = ''): Promise<void> {
    const token = sessionToken()
    const res = await fetch(`/api/chats/${conversationId}/call/signal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ type, payload }),
    })
    if (!res.ok && res.status !== 204) throw new ApiError(res.status, await res.json().catch(() => ({})))
  },
}
