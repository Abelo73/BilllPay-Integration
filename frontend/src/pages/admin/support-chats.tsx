import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { SupportThread } from '@/components/support-thread'
import { ApiError } from '@/lib/api'
import { adminToken, supportAdminApi } from '@/lib/admin-api'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { PageHeader } from './shared'

const msg = (e: unknown) => (e instanceof ApiError ? (e.body as { message?: string }).message : undefined) ?? (e as Error).message

/** Admin → Support chats: the team's side. Pick a chat, or open one with a customer by their email. */
export function AdminSupportChatsPage() {
  const t = useT()
  const qc = useQueryClient()
  const [selected, setSelected] = useState<number | null>(null)
  const [email, setEmail] = useState('')
  const threads = useQuery({ queryKey: ['admin', 'support', 'threads'], queryFn: () => supportAdminApi.threads(), refetchInterval: 15_000 })
  const detail = useQuery({
    queryKey: ['admin', 'support', 'thread', selected],
    queryFn: () => supportAdminApi.thread(selected as number),
    enabled: selected !== null,
    refetchInterval: 8_000,
  })

  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'support'] })
  const fail = (e: unknown) => toast.error(msg(e))
  const open = useMutation({
    mutationFn: () => supportAdminApi.open(email.trim()),
    onSuccess: (d) => {
      setSelected(d.customer.id)
      setEmail('')
      refresh()
    },
    onError: fail,
  })
  const send = useMutation({ mutationFn: (text: string) => supportAdminApi.send(selected as number, text), onSuccess: refresh, onError: fail })
  const image = useMutation({ mutationFn: (file: File) => supportAdminApi.image(selected as number, file), onSuccess: refresh, onError: fail })
  const voice = useMutation({
    mutationFn: (v: { audio: Blob; seconds: number }) => supportAdminApi.voice(selected as number, v.audio, v.seconds),
    onSuccess: refresh,
    onError: fail,
  })

  const customer = detail.data?.customer
  return (
    <div className="space-y-4">
      <PageHeader
        title={t('Support chats')}
        description={t('Talk with a customer as the Sodo Gebeya team. Your name is shown to you only, never to the customer.')}
      />
      <div className="grid gap-4 md:grid-cols-[300px_1fr]">
        <Card>
          <CardContent className="space-y-3 p-3">
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (email.trim()) open.mutate()
              }}
            >
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('Customer email')}
                aria-label={t('Customer email')}
                className="h-10"
              />
              <Button type="submit" disabled={open.isPending || !email.trim()} className="h-10">{t('Open')}</Button>
            </form>
            <ul className="max-h-[60svh] divide-y overflow-y-auto" aria-label={t('Chats')}>
              {(threads.data ?? []).map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(r.id)}
                    className={cn('flex w-full items-start gap-2 px-2 py-3 text-left hover:bg-muted', selected === r.id && 'bg-muted')}
                  >
                    <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', r.unread ? 'bg-primary' : 'bg-transparent')} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{r.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{r.email}</span>
                      <span className="block truncate text-xs">{r.lastPreview ?? ''}</span>
                    </span>
                  </button>
                </li>
              ))}
              {threads.data?.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">{t('No chats yet.')}</li>}
            </ul>
          </CardContent>
        </Card>

        <div className="min-w-0">
          {selected === null || !customer ? (
            <p className="rounded-2xl border p-10 text-center text-sm text-muted-foreground">{t('Pick a chat, or open one with a customer’s email.')}</p>
          ) : (
            <div className="space-y-2">
              <div className="rounded-xl border bg-card px-4 py-2">
                <p className="font-bold">{customer.name}</p>
                <p className="text-xs text-muted-foreground">{customer.email}</p>
              </div>
              <SupportThread
                messages={detail.data?.messages ?? []}
                token={adminToken.get()}
                isMine={(m) => m.fromTeam}
                writerLabel={(m) => (m.fromTeam ? m.staffEmail ?? t('Sodo Gebeya team') : null)}
                onSend={(text) => send.mutate(text)}
                onImage={(file) => image.mutate(file)}
                onVoice={(audio, seconds) => voice.mutate({ audio, seconds })}
                sending={send.isPending || image.isPending || voice.isPending}
                emptyText={t('No messages yet.')}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
