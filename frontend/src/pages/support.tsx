import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Navigate } from 'react-router'
import { toast } from 'sonner'

import { SupportThread } from '@/components/support-thread'
import { subscribeLive } from '@/lib/live'
import { supportApi } from '@/lib/support-api'
import { useT } from '@/lib/i18n'
import { sessionToken, useSession } from '@/store/session'

/** /support: the customer's chat with the Sodo Gebeya team. Signed-in customers only. */
export function SupportPage() {
  const t = useT()
  const session = useSession((s) => s.session)
  const qc = useQueryClient()
  const key = ['support-thread'] as const
  const thread = useQuery({ queryKey: key, queryFn: () => supportApi.thread(), enabled: !!session, refetchInterval: 10_000 })

  useEffect(
    () =>
      subscribeLive((e) => {
        if (e.type === 'support') qc.invalidateQueries({ queryKey: key })
      }),
    [qc],
  )

  const done = () => qc.invalidateQueries({ queryKey: key })
  const fail = (e: Error) => toast.error(e.message)
  const send = useMutation({ mutationFn: (text: string) => supportApi.send(text), onSuccess: done, onError: fail })
  const image = useMutation({ mutationFn: (file: File) => supportApi.image(file), onSuccess: done, onError: fail })
  const voice = useMutation({ mutationFn: (v: { audio: Blob; seconds: number }) => supportApi.voice(v.audio, v.seconds), onSuccess: done, onError: fail })

  if (!session) return <Navigate to="/login?next=/support" replace />
  return (
    <div className="mx-auto max-w-2xl space-y-3 py-4">
      <div>
        <h1 className="text-xl font-bold">{t('Sodo Gebeya team')}</h1>
        <p className="text-sm text-muted-foreground">{t('Ask us about the market, an order or your account. We reply here.')}</p>
      </div>
      <SupportThread
        messages={thread.data?.messages ?? []}
        token={sessionToken()}
        isMine={(m) => !m.fromTeam}
        writerLabel={(m) => (m.fromTeam ? t('Sodo Gebeya team') : null)}
        onSend={(text) => send.mutate(text)}
        onImage={(file) => image.mutate(file)}
        onVoice={(audio, seconds) => voice.mutate({ audio, seconds })}
        sending={send.isPending || image.isPending || voice.isPending}
        emptyText={t('No messages yet. Say hello.')}
      />
    </div>
  )
}
