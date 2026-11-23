import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, LockOpen, MessageCircle, Phone, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { adminApi, adminToken, type SupportRequest } from '@/lib/admin-api'
import { cn } from '@/lib/utils'
import { PageHeader } from './shared'

const TOPIC: Record<string, { label: string; cls: string }> = {
  FORGOT_PASSWORD: { label: 'Forgot password', cls: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200' },
  LOCKED: { label: 'Locked', cls: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200' },
  BLOCKED: { label: 'Blocked', cls: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200' },
  OTHER: { label: 'Other', cls: 'bg-muted text-foreground' },
}

/**
 * Help requests from the Help page. Call or WhatsApp the person, fix the account (unlock, unblock: admins only),
 * then mark the request done with a short note.
 */
export function AdminSupportPage() {
  const [status, setStatus] = useState('OPEN')
  const qc = useQueryClient()
  const isAdmin = adminToken.session()?.user.role === 'ADMIN'
  const q = useQuery({ queryKey: ['admin-support', status], queryFn: () => adminApi.support(status), refetchInterval: 60_000 })
  const refresh = () => { void qc.invalidateQueries({ queryKey: ['admin-support'] }); void qc.invalidateQueries({ queryKey: ['admin-support-count'] }) }
  const act = useMutation({
    mutationFn: async ({ kind, r }: { kind: 'unblock' | 'unlock' | 'done'; r: SupportRequest }) => {
      if (kind === 'unblock') await adminApi.updateUser(r.account_id!, { enabled: true })
      else if (kind === 'unlock') await adminApi.unlockUser(r.account_id!)
      else {
        const note = window.prompt('Short note (what you did):', '') ?? undefined
        await adminApi.supportDone(r.id, note)
      }
    },
    onSuccess: (_, v) => { toast.success(v.kind === 'done' ? 'Marked done' : v.kind === 'unblock' ? 'Account unblocked' : 'Account unlocked'); refresh() },
    onError: (e) => toast.error(e.message),
  })

  return (
    <>
      <PageHeader title="Help requests" description="People who asked for help on the Help page: forgot password, locked or blocked accounts, other questions. Call or WhatsApp them, fix the account, then mark it done." />
      <div className="flex rounded-full bg-muted p-1 text-sm font-semibold self-start">
        {[['OPEN', 'Open'], ['DONE', 'Done'], ['ALL', 'All']].map(([v, l]) => (
          <button key={v} type="button" aria-pressed={status === v} onClick={() => setStatus(v)}
            className={cn('rounded-full px-3.5 py-1.5 transition', status === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>
            {l}{v === 'OPEN' && q.data ? ` · ${q.data.open}` : ''}
          </button>
        ))}
      </div>
      {q.isLoading ? <Skeleton className="h-40" /> : (
        <div className="space-y-3">
          {q.data?.requests.length === 0 && <Card><CardContent className="p-8 text-center text-muted-foreground">Nothing here. 🎉</CardContent></Card>}
          {q.data?.requests.map((r) => {
            const tp = TOPIC[r.topic] ?? TOPIC.OTHER
            const wa = `https://wa.me/${r.phone.replace('+', '')}`
            return (
              <Card key={r.id}><CardContent className="grid gap-4 p-5 lg:grid-cols-[1.4fr_1fr_auto] lg:items-start">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', tp.cls)}>{tp.label}</span>
                    <span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                    {r.status === 'DONE' && <span className="text-xs font-semibold text-success">Done by {r.done_by}{r.note ? `: ${r.note}` : ''}</span>}
                  </div>
                  <p className="font-bold">{r.full_name}</p>
                  <p className="text-sm text-muted-foreground">{[r.phone, r.email].filter(Boolean).join(' · ')}</p>
                  {r.message && <p className="rounded-lg bg-muted p-3 text-sm">{r.message}</p>}
                </div>
                <div className="space-y-1 text-sm">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Account</p>
                  {r.account_id ? (
                    <>
                      <p className="font-semibold">{r.account_name}{r.account_role !== 'CUSTOMER' && <span className="text-muted-foreground"> · staff</span>}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {!r.account_enabled && <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800 dark:bg-red-950 dark:text-red-200">Blocked</span>}
                        {r.account_locked && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-200">Locked (15 min)</span>}
                        {r.account_enabled && !r.account_locked && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">Can sign in</span>}
                      </div>
                    </>
                  ) : <p className="text-muted-foreground">No account with this email or phone.</p>}
                </div>
                <div className="flex flex-wrap gap-2 lg:flex-col">
                  <Button asChild size="sm" variant="outline"><a href={`tel:${r.phone}`}><Phone /> Call</a></Button>
                  <Button asChild size="sm" variant="outline"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle /> WhatsApp</a></Button>
                  {isAdmin && r.account_id && !r.account_enabled && r.account_role === 'CUSTOMER' && (
                    <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => window.confirm(`Unblock ${r.account_name}? They can sign in again.`) && act.mutate({ kind: 'unblock', r })}><ShieldCheck /> Unblock</Button>
                  )}
                  {isAdmin && r.account_id && r.account_locked && (
                    <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => act.mutate({ kind: 'unlock', r })}><LockOpen /> Unlock</Button>
                  )}
                  {r.status === 'OPEN' && <Button size="sm" disabled={act.isPending} onClick={() => act.mutate({ kind: 'done', r })}><Check /> Mark done</Button>}
                </div>
              </CardContent></Card>
            )
          })}
        </div>
      )}
      {!isAdmin && <p className="text-xs text-muted-foreground">Unblocking or unlocking an account needs an admin.</p>}
    </>
  )
}
