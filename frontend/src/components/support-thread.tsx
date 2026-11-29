import { useQuery } from '@tanstack/react-query'
import { Camera, Loader2, Mic, Send, Square, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { clock, useVoiceRecorder, VoicePlayer } from '@/components/voice-note'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { fetchMedia, type SupportMessage } from '@/lib/support-api'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Addis_Ababa' })

/** A photo or voice note. The file is fetched with the sign-in token, so it is never a public link. */
function MediaBubble({ m, token, mine }: { m: SupportMessage; token: string | null; mine: boolean }) {
  const t = useT()
  const q = useQuery({
    queryKey: ['support-media', m.mediaUrl, token ? token.slice(-12) : ''],
    queryFn: () => fetchMedia(m.mediaUrl as string, token),
    enabled: !!m.mediaUrl,
    staleTime: Infinity,
    retry: false,
  })
  if (q.isLoading) return <div className="h-32 w-56 animate-pulse rounded-xl bg-background/40" aria-label={t('Loading')} />
  if (!q.data) return <p className="text-xs opacity-70">{t('This file could not be opened.')}</p>
  if (m.kind === 'IMAGE') {
    return (
      <a href={q.data} target="_blank" rel="noreferrer">
        <img src={q.data} alt={t('Photo')} className="max-h-72 max-w-full rounded-xl object-cover" />
      </a>
    )
  }
  return <VoicePlayer src={q.data} seconds={m.seconds} mine={mine} />
}

/**
 * One conversation with the Sodo Gebeya team, used by the customer page and the admin page. Text, photos and voice
 * notes; the composer sends each kind through the callbacks it is given.
 */
export function SupportThread({
  messages,
  token,
  isMine,
  writerLabel,
  onSend,
  onImage,
  onVoice,
  sending,
  emptyText,
}: {
  messages: SupportMessage[]
  token: string | null
  isMine: (m: SupportMessage) => boolean
  /** small line above a message, for example the staff member's email on the team side */
  writerLabel?: (m: SupportMessage) => string | null
  onSend: (text: string) => void
  onImage: (file: File) => void
  onVoice: (audio: Blob, seconds: number) => void
  sending: boolean
  emptyText: string
}) {
  const t = useT()
  const [text, setText] = useState('')
  const bottom = useRef<HTMLDivElement | null>(null)
  const fileInput = useRef<HTMLInputElement | null>(null)
  const voice = useVoiceRecorder((audio, seconds) => onVoice(audio, seconds))

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  const send = () => {
    const v = text.trim()
    if (!v || sending) return
    onSend(v)
    setText('')
  }

  return (
    <div className="flex h-[calc(100svh-12rem)] min-h-[360px] flex-col rounded-2xl border bg-card">
      <div className="flex-1 space-y-3 overflow-y-auto p-3" aria-live="polite">
        {messages.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">{emptyText}</p>}
        {messages.map((m) => {
          const mine = isMine(m)
          const label = writerLabel?.(m) ?? null
          return (
            <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
              <div
                className={cn(
                  'max-w-[82%] rounded-2xl px-3 py-2 text-sm shadow-sm',
                  mine ? 'rounded-br-md bg-primary text-primary-foreground' : 'rounded-bl-md bg-muted',
                )}
              >
                {label && <p className="mb-0.5 text-[11px] opacity-70">{label}</p>}
                {m.kind === 'TEXT' ? (
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                ) : (
                  <MediaBubble m={m} token={token} mine={mine} />
                )}
                <p className="mt-1 text-right text-[10px] opacity-60">{time(m.createdAt)}</p>
              </div>
            </div>
          )
        })}
        <div ref={bottom} />
      </div>

      <div className="border-t p-2">
        {voice.recording ? (
          <div className="flex h-11 items-center justify-between gap-2 rounded-full bg-red-50 px-3 text-sm font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300">
            <span className="flex items-center gap-2"><span className="size-2.5 animate-pulse rounded-full bg-red-600" /> {t('Recording')} {clock(voice.seconds)}</span>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="size-9" onClick={voice.cancel} aria-label={t('Cancel recording')}><X /></Button>
              <Button size="icon" className="size-9" onClick={voice.stop} aria-label={t('Send voice message')}><Square /></Button>
            </div>
          </div>
        ) : (
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0" onClick={() => fileInput.current?.click()} aria-label={t('Send a photo')} disabled={sending}>
              <Camera />
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (f) onImage(f)
              }}
            />
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  send()
                }
              }}
              rows={1}
              maxLength={2000}
              placeholder={t('Write a message')}
              className="min-h-11 flex-1 resize-none text-base"
              aria-label={t('Write a message')}
            />
            {text.trim() ? (
              <Button type="submit" size="icon" className="size-11 shrink-0" disabled={sending} aria-label={t('Send')}>
                {sending ? <Loader2 className="animate-spin" /> : <Send />}
              </Button>
            ) : (
              <Button type="button" variant="outline" size="icon" className="size-11 shrink-0" onClick={voice.start} aria-label={t('Record a voice message')} disabled={sending}>
                <Mic />
              </Button>
            )}
          </form>
        )}
      </div>
    </div>
  )
}
