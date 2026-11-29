import { Mic, MicOff, Phone, PhoneOff } from 'lucide-react'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { callsApi, type CallSignal } from '@/lib/calls-api'
import { chatApi } from '@/lib/chat-api'
import { subscribeLive } from '@/lib/live'
import { useT } from '@/lib/i18n'

/**
 * In-app voice calls between the two sides of a chat (switch: "In-app voice calls in chat").
 * WebRTC: the browsers exchange their connection details through the server (signals over the live channel);
 * the audio goes straight between the phones, or through a TURN relay when one is configured.
 * One call at a time. The call card stays on screen across pages until the call ends.
 */
type Phase = 'idle' | 'calling' | 'incoming' | 'connecting' | 'in-call' | 'ended'

type CallsContext = { startCall: (conversationId: number, peerName: string) => void; busy: boolean }
const Ctx = createContext<CallsContext>({ startCall: () => {}, busy: false })
export const useCalls = () => useContext(Ctx)

const NO_ANSWER_MS = 45_000

/** Keeps the micro-phone error readable; any other error shows its own message. */
function micProblem(e: unknown): string | null {
  if (e instanceof DOMException && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) {
    return 'Allow the microphone in your browser to make a call.'
  }
  if (e instanceof DOMException && e.name === 'NotFoundError') return 'No microphone was found on this phone.'
  if (e instanceof TypeError) return 'Calls need a secure (https) page and a browser with microphone support.'
  return null
}

export function CallProvider({ children }: { children: ReactNode }) {
  const t = useT()
  const [phase, setPhaseState] = useState<Phase>('idle')
  const [peer, setPeer] = useState('')
  const [muted, setMuted] = useState(false)
  const [note, setNote] = useState('')
  const phaseRef = useRef<Phase>('idle')
  const convRef = useRef<number | null>(null)
  const offerRef = useRef<string | null>(null)
  const pcRef = useRef<RTCPeerConnection | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const pendingIce = useRef<RTCIceCandidateInit[]>([])
  const remoteSet = useRef(false)
  const timer = useRef<number | undefined>(undefined)
  const audio = useRef<HTMLAudioElement | null>(null)

  const setPhase = (p: Phase) => {
    phaseRef.current = p
    setPhaseState(p)
  }

  const teardown = () => {
    window.clearTimeout(timer.current)
    pcRef.current?.close()
    pcRef.current = null
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    pendingIce.current = []
    remoteSet.current = false
    offerRef.current = null
    if (audio.current) audio.current.srcObject = null
  }

  const finish = (message: string) => {
    teardown()
    convRef.current = null
    setNote(message)
    setPhase('ended')
    window.setTimeout(() => {
      if (phaseRef.current === 'ended') setPhase('idle')
    }, 2500)
  }

  /** Sends a signal for the current call. Errors are ignored: the call times out on its own if a signal is lost. */
  const send = (type: 'offer' | 'answer' | 'ice' | 'hangup' | 'decline', payload?: string) => {
    const id = convRef.current
    if (id) void callsApi.signal(id, type, payload).catch(() => {})
  }

  const connection = (iceServers: RTCIceServer[]) => {
    const pc = new RTCPeerConnection({ iceServers })
    pc.onicecandidate = (e) => {
      if (e.candidate) send('ice', JSON.stringify(e.candidate.toJSON()))
    }
    pc.ontrack = (e) => {
      if (audio.current) audio.current.srcObject = e.streams[0] ?? null
    }
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') setPhase('in-call')
      if (pc.connectionState === 'failed') finish(t('The call could not connect. Try again.'))
    }
    pcRef.current = pc
    return pc
  }

  const microphone = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
    streamRef.current = stream
    return stream
  }

  /** Candidates that arrived before the other side's description are added now. */
  const flushIce = () => {
    const pc = pcRef.current
    if (!pc) return
    pendingIce.current.forEach((c) => pc.addIceCandidate(c).catch(() => {}))
    pendingIce.current = []
  }

  const startCall = (conversationId: number, name: string) => {
    if (phaseRef.current !== 'idle' && phaseRef.current !== 'ended') {
      toast.info(t('You are already in a call.'))
      return
    }
    void (async () => {
      setPeer(name)
      convRef.current = conversationId
      setNote('')
      setMuted(false)
      setPhase('calling')
      try {
        const cfg = await callsApi.config()
        if (!cfg.enabled) return finish(t('Calls are not available right now.'))
        const stream = await microphone()
        const pc = connection(cfg.iceServers)
        stream.getTracks().forEach((track) => pc.addTrack(track, stream))
        await pc.setLocalDescription(await pc.createOffer())
        await callsApi.signal(conversationId, 'offer', JSON.stringify(pc.localDescription))
        timer.current = window.setTimeout(() => {
          send('hangup')
          finish(t('No answer.'))
        }, NO_ANSWER_MS)
      } catch (e) {
        finish(t(micProblem(e) ?? 'The call could not start. Try again.'))
      }
    })()
  }

  const accept = () => {
    void (async () => {
      const id = convRef.current
      const offer = offerRef.current
      if (!id || !offer) return
      setPhase('connecting')
      try {
        const cfg = await callsApi.config()
        const stream = await microphone()
        const pc = connection(cfg.iceServers)
        stream.getTracks().forEach((track) => pc.addTrack(track, stream))
        await pc.setRemoteDescription(JSON.parse(offer))
        remoteSet.current = true
        flushIce()
        await pc.setLocalDescription(await pc.createAnswer())
        await callsApi.signal(id, 'answer', JSON.stringify(pc.localDescription))
      } catch (e) {
        send('decline')
        finish(t(micProblem(e) ?? 'The call could not connect. Try again.'))
      }
    })()
  }

  const decline = () => {
    send('decline')
    finish(t('Call declined.'))
  }

  const hangup = () => {
    send('hangup')
    finish(t('Call ended.'))
  }

  const toggleMute = () => {
    const next = !muted
    streamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !next
    })
    setMuted(next)
  }

  /** Handles a signal from the other side. Kept in a ref so the live listener always calls the latest version. */
  const onSignal = async (s: CallSignal) => {
    if (s.type === 'offer') {
      if (phaseRef.current !== 'idle' && phaseRef.current !== 'ended') {
        void callsApi.signal(s.conversationId, 'decline').catch(() => {})
        return
      }
      convRef.current = s.conversationId
      offerRef.current = s.payload
      setNote('')
      setMuted(false)
      setPeer(await peerNameFor(s.conversationId))
      setPhase('incoming')
      return
    }
    if (s.conversationId !== convRef.current) return
    if (s.type === 'answer') {
      const pc = pcRef.current
      if (!pc) return
      await pc.setRemoteDescription(JSON.parse(s.payload))
      remoteSet.current = true
      flushIce()
      window.clearTimeout(timer.current)
      setPhase('connecting')
      return
    }
    if (s.type === 'ice') {
      const candidate = JSON.parse(s.payload) as RTCIceCandidateInit
      if (remoteSet.current && pcRef.current) await pcRef.current.addIceCandidate(candidate).catch(() => {})
      else pendingIce.current.push(candidate)
      return
    }
    if (s.type === 'hangup') return finish(t('The call ended.'))
    if (s.type === 'decline') return finish(t('They did not answer.'))
  }

  const handler = useRef(onSignal)
  handler.current = onSignal

  useEffect(
    () =>
      subscribeLive((e) => {
        if (e.type === 'call') void handler.current(e.data as unknown as CallSignal)
      }),
    [],
  )

  const statusText: Record<Phase, string> = {
    idle: '',
    calling: t('Calling…'),
    incoming: t('Incoming call'),
    connecting: t('Connecting…'),
    'in-call': t('In call'),
    ended: note,
  }

  return (
    <Ctx.Provider value={{ startCall, busy: phase !== 'idle' && phase !== 'ended' }}>
      {children}
      <audio ref={audio} autoPlay />
      {phase !== 'idle' && (
        <div role="dialog" aria-label={t('Call')} className="fixed inset-x-3 bottom-20 z-[60] mx-auto max-w-sm rounded-2xl border bg-card p-4 shadow-xl sm:bottom-6">
          <p className="text-xs text-muted-foreground">{statusText[phase]}</p>
          <p className="truncate text-lg font-bold">{peer || t('Sodo Gebeya')}</p>
          <div className="mt-3 flex items-center justify-center gap-3">
            {phase === 'incoming' ? (
              <>
                <Button size="lg" onClick={accept} className="h-12 flex-1 bg-emerald-600 hover:bg-emerald-700"><Phone /> {t('Accept')}</Button>
                <Button size="lg" variant="destructive" onClick={decline} className="h-12 flex-1"><PhoneOff /> {t('Decline')}</Button>
              </>
            ) : phase === 'ended' ? null : (
              <>
                <Button variant="outline" size="icon" className="size-12" onClick={toggleMute} aria-label={muted ? t('Unmute') : t('Mute')}>
                  {muted ? <MicOff /> : <Mic />}
                </Button>
                <Button size="lg" variant="destructive" onClick={hangup} className="h-12 flex-1"><PhoneOff /> {t('Hang up')}</Button>
              </>
            )}
          </div>
        </div>
      )}
    </Ctx.Provider>
  )
}

/** The other person's name in that chat, as the chat screen shows it (the same privacy rules apply). */
async function peerNameFor(conversationId: number): Promise<string> {
  try {
    const th = await chatApi.thread(conversationId)
    return th.conversation.otherName
  } catch {
    return ''
  }
}
