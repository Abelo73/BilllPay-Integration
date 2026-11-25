import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarClock, Eye, Loader2, Megaphone, Send, Sparkles, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ApiError } from '@/lib/api'
import { adminApi, type AnnouncementDraft, type DigestMode } from '@/lib/admin-api'
import { cn } from '@/lib/utils'
import { formatDate } from '@/lib/format'
import { PageHeader } from './shared'

/** The first announcement, ready to send: the Work from home guides. */
const WORK_FROM_HOME: AnnouncementDraft = {
  subject: 'New on Sodo Gebeya: earn online with work-from-home guides',
  headline: 'Earn online from Sodo: 31 work-from-home websites',
  body: `We added a new section to Sodo Gebeya: Work from home.

It explains real websites where you can earn online from Wolaita Sodo, step by step: who can work, the skills you need, how to create your account and how to get paid in Ethiopia.

- Upwork: a 12-page course, from your profile to your first client
- Fiverr, Freelancer.com and more freelance websites
- Teach Amharic or English online (italki, Preply)
- Ethiopian job sites: Afriwork, Ethiojobs, HaHu Jobs, Geez Jobs

All guides are free, in English and Amharic. Remember: real websites never ask you to pay to get work.`,
  headlineAm: 'ከሶዶ ሆነው በኦንላይን ያግኙ፦ ከቤት የሚሰሩባቸው 31 ድረ-ገጾች',
  bodyAm: `ሶዶ ገበያ ላይ አዲስ ክፍል ጨምረናል፦ ከቤት ሆነው ይስሩ።

ከወላይታ ሶዶ ሆነው በኦንላይን ገቢ የሚያገኙባቸውን እውነተኛ ድረ-ገጾች ደረጃ በደረጃ ያብራራል፦ ማን መስራት እንደሚችል፣ የሚያስፈልጉ ችሎታዎች፣ ሂሳብ እንዴት እንደሚከፍቱና በኢትዮጵያ ክፍያ እንዴት እንደሚቀበሉ።

ሁሉም መመሪያዎች ነጻ ናቸው። ያስታውሱ፦ እውነተኛ ድረ-ገጾች ስራ ለማግኘት እንዲከፍሉ አይጠይቁም።`,
  ctaLabel: 'See the guides',
  ctaUrl: '/work/remote',
  imageUrl: '/brand/promo-phone-900.jpg',
}

function message(e: unknown) {
  return e instanceof ApiError ? e.message : 'Something went wrong.'
}

/** Admin -> Announcements: write a "what's new" email, preview it, test it on yourself, then send it to members. */
export function AdminAnnouncementsPage() {
  const qc = useQueryClient()
  const [draft, setDraft] = useState<AnnouncementDraft>(WORK_FROM_HOME)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [html, setHtml] = useState('')
  const overview = useQuery({
    queryKey: ['admin-announcements'],
    queryFn: adminApi.announcements,
    refetchInterval: (q) => (q.state.data?.sent.some((s) => s.status === 'SENDING') ? 2000 : false),
  })
  const audience = overview.data?.audience
  const sending = overview.data?.sent.some((s) => s.status === 'SENDING') ?? false

  // the preview follows the text, half a second after typing stops
  useEffect(() => {
    const id = setTimeout(() => {
      adminApi.announcementPreview(draft).then((r) => setHtml(r.html)).catch(() => setHtml(''))
    }, 500)
    return () => clearTimeout(id)
  }, [draft])

  const test = useMutation({
    mutationFn: () => adminApi.announcementTest(draft),
    onSuccess: (r) => toast.success(r.status === 'SENT' ? `Test sent to ${r.to}. Check your inbox.` : `Test not sent (${r.status}). Is email turned on?`),
    onError: (e) => toast.error(message(e)),
  })
  const send = useMutation({
    mutationFn: () => adminApi.announcementSend(draft),
    onSuccess: () => {
      setConfirmOpen(false)
      setTyped('')
      toast.success('Sending started. You can leave this page; it keeps going.')
      void qc.invalidateQueries({ queryKey: ['admin-announcements'] })
    },
    onError: (e) => toast.error(message(e)),
  })

  const set = (k: keyof AnnouncementDraft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft({ ...draft, [k]: e.target.value })
  const field = (k: keyof AnnouncementDraft, label: string, hint?: string, rows?: number) => (
    <div className="space-y-1.5">
      <Label htmlFor={`a-${k}`}>{label}</Label>
      {rows ? <Textarea id={`a-${k}`} rows={rows} value={draft[k]} onChange={set(k)} /> : <Input id={`a-${k}`} value={draft[k]} onChange={set(k)} />}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )

  return (
    <>
      <PageHeader
        title="Announcements"
        description="Tell members by email when something new is added. Every email has a 'Stop these emails' link; members who turned news emails off never get it."
      />

      <AutomaticDigest />

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Will get this email', value: audience?.willGet, icon: Send, strong: true },
          { label: 'Customer accounts', value: audience?.members, icon: Users },
          { label: 'Turned news off', value: audience?.optedOut, icon: Megaphone },
        ].map((s) => (
          <Card key={s.label} className={s.strong ? 'border-primary/40' : undefined}>
            <CardContent className="flex items-center gap-3 pt-6">
              <s.icon className="size-5 text-primary" />
              <div>
                <p className="text-2xl font-extrabold tabular-nums">{s.value ?? '–'}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      {audience && audience.members > audience.withEmail && (
        <p className="text-sm text-muted-foreground">{audience.members - audience.withEmail} members signed up with a phone only, so they have no email.</p>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Write an announcement (for a new feature)</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {field('subject', 'Subject', 'What people see in their inbox list.')}
            {field('imageUrl', 'Photo at the top', 'A picture on the site like /brand/promo-phone-900.jpg, or a full https:// link. Leave empty for no photo.')}
            {field('headline', 'Headline')}
            {field('body', 'Message', 'Leave an empty line between paragraphs. Lines starting with "- " become a list.', 10)}
            <div className="grid gap-4 sm:grid-cols-2">
              {field('ctaLabel', 'Button text')}
              {field('ctaUrl', 'Button link', 'A page of the site like /work/remote, or a full https:// link.')}
            </div>
            <div className="space-y-4 rounded-2xl border border-dashed p-4">
              <p className="text-sm font-semibold">In Amharic (shown under the English; leave empty to skip)</p>
              {field('headlineAm', 'Amharic headline')}
              {field('bodyAm', 'Amharic message', undefined, 6)}
            </div>
            <div className="flex flex-wrap gap-2 border-t pt-4">
              <Button variant="outline" onClick={() => test.mutate()} disabled={test.isPending}>
                {test.isPending ? <Loader2 className="animate-spin" /> : <Eye />} Send a test to me
              </Button>
              <Button onClick={() => setConfirmOpen(true)} disabled={!audience?.willGet || sending}>
                <Send /> Send to {audience?.willGet ?? 0} members
              </Button>
              <Button variant="ghost" onClick={() => setDraft(WORK_FROM_HOME)}>Reset to the Work from home email</Button>
            </div>
            {sending && <p className="text-sm font-semibold text-primary">An announcement is sending now. You can send the next one when it finishes.</p>}
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader><CardTitle className="text-base">Preview: what members get</CardTitle></CardHeader>
          <CardContent className="p-0">
            {html ? (
              <iframe title="Email preview" srcDoc={html} sandbox="" className="h-[760px] w-full border-0 bg-[#F4EFE4]" />
            ) : (
              <p className="p-6 text-sm text-muted-foreground">Write a subject, a headline and a message to see the preview.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Sent announcements</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {(overview.data?.sent ?? []).length === 0 && <p className="text-sm text-muted-foreground">Nothing sent yet.</p>}
          {(overview.data?.sent ?? []).map((a) => {
            const done = a.sent + a.failed + a.skipped
            const pct = a.audience ? Math.round((done / a.audience) * 100) : 100
            return (
              <div key={a.id} className="space-y-2 rounded-xl border p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold">{a.subject}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(a.createdAt)} · {a.createdBy}</p>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {a.status === 'SENDING' ? `Sending… ${done} of ${a.audience}` : `Done: ${a.audience} members`} · <b className="text-foreground">{a.sent} sent</b>
                  {a.failed > 0 && <> · <b className="text-destructive">{a.failed} failed</b></>}
                  {a.skipped > 0 && <> · {a.skipped} skipped</>}
                </p>
              </div>
            )
          })}
          <p className="text-xs text-muted-foreground">Each email is also listed in Settings → Emails. Failed ones are usually wrong addresses.</p>
        </CardContent>
      </Card>

      <Dialog open={confirmOpen} onOpenChange={(o) => { setConfirmOpen(o); setTyped('') }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send to {audience?.willGet ?? 0} members?</DialogTitle>
            <DialogDescription>
              "{draft.subject}" goes to every member who gets news emails. This cannot be undone. Did you send yourself a test first?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="a-confirm">Type SEND to confirm</Label>
            <Input id="a-confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button onClick={() => send.mutate()} disabled={typed !== 'SEND' || send.isPending}>
              {send.isPending ? <Loader2 className="animate-spin" /> : <Send />} Send now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

/** The automatic "New on Sodo Gebeya" email: new shops and items, daily or weekly, chosen here. */
function AutomaticDigest() {
  const qc = useQueryClient()
  const [preview, setPreview] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const status = useQuery({ queryKey: ['admin-digest'], queryFn: adminApi.digest, refetchInterval: 60_000 })
  const s = status.data
  const empty = !!s && s.next.products === 0 && s.next.shops === 0
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['admin-digest'] })
    void qc.invalidateQueries({ queryKey: ['admin-announcements'] })
  }
  const mode = useMutation({
    mutationFn: (m: DigestMode) => adminApi.digestMode(m),
    onSuccess: (r) => {
      qc.setQueryData(['admin-digest'], r)
      toast.success(r.mode === 'OFF' ? 'Automatic email turned off' : `Automatic email: ${r.mode === 'DAILY' ? 'every day' : 'every Friday'} at 09:00`)
    },
    onError: (e) => toast.error(message(e)),
  })
  const show = useMutation({
    mutationFn: adminApi.digestPreview,
    onSuccess: (r) => (r.empty ? toast('Nothing new yet, so there is nothing to show.') : setPreview(r.html ?? null)),
    onError: (e) => toast.error(message(e)),
  })
  const test = useMutation({
    mutationFn: adminApi.digestTest,
    onSuccess: (r) => toast.success(r.status === 'SENT' ? `Test sent to ${r.to}. Check your inbox.` : `Test not sent (${r.status}). Is email turned on?`),
    onError: (e) => toast.error(message(e)),
  })
  const send = useMutation({
    mutationFn: adminApi.digestSend,
    onSuccess: () => {
      setConfirmOpen(false)
      setTyped('')
      toast.success('Sending started. Progress is under Sent announcements.')
      refresh()
    },
    onError: (e) => toast.error(message(e)),
  })
  const modes: { key: DigestMode; label: string }[] = [
    { key: 'OFF', label: 'Off' },
    { key: 'WEEKLY', label: 'Weekly (Fridays)' },
    { key: 'DAILY', label: 'Daily' },
  ]
  return (
    <Card className="overflow-hidden border-primary/30">
      <div className="gifaata-band h-2" aria-hidden />
      <CardContent className="space-y-4 pt-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-1">
            <p className="flex items-center gap-2 font-extrabold"><Sparkles className="size-4 text-primary" /> Automatic email: New on Sodo Gebeya</p>
            <p className="text-sm text-muted-foreground">
              New shops and the newest items with photos and prices, sent to members on its own. Nothing goes out when nothing is new, and at most 250
              emails a day (the rest go the next morning).
            </p>
          </div>
          <div className="inline-flex rounded-full border bg-muted/40 p-1" role="radiogroup" aria-label="How often">
            {modes.map((m) => (
              <button
                key={m.key}
                type="button"
                role="radio"
                aria-checked={s?.mode === m.key}
                disabled={mode.isPending}
                onClick={() => mode.mutate(m.key)}
                className={cn('rounded-full px-4 py-1.5 text-sm font-semibold transition', s?.mode === m.key ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><CalendarClock className="size-3.5" /> When</p>
            <p className="mt-1 text-sm font-semibold">{s?.schedule ?? '…'}</p>
          </div>
          <div className="rounded-xl border p-3">
            <p className="text-xs font-semibold text-muted-foreground">The next email would show</p>
            <p className="mt-1 text-sm font-semibold">{s ? `${s.next.products} new items · ${s.next.shops} new shops` : '…'}</p>
            {s && <p className="text-xs text-muted-foreground">added since {formatDate(s.next.since)}</p>}
          </div>
          <div className="rounded-xl border p-3">
            <p className="text-xs font-semibold text-muted-foreground">Last one covered up to</p>
            <p className="mt-1 text-sm font-semibold">{s?.lastUntil ? formatDate(s.lastUntil) : 'None sent yet'}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => show.mutate()} disabled={show.isPending || empty}>{show.isPending ? <Loader2 className="animate-spin" /> : <Eye />} Preview</Button>
          <Button variant="outline" onClick={() => test.mutate()} disabled={test.isPending || empty}>{test.isPending ? <Loader2 className="animate-spin" /> : <Send />} Send a test to me</Button>
          <Button onClick={() => setConfirmOpen(true)} disabled={empty}><Send /> Send now</Button>
          {empty && <p className="self-center text-sm text-muted-foreground">Nothing new since the last one.</p>}
        </div>
      </CardContent>

      <Dialog open={preview !== null} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-2xl p-0">
          <DialogHeader className="px-5 pt-5"><DialogTitle>Preview: New on Sodo Gebeya</DialogTitle></DialogHeader>
          {preview && <iframe title="Digest preview" srcDoc={preview} sandbox="" className="h-[75vh] w-full border-0 bg-[#F4EFE4]" />}
        </DialogContent>
      </Dialog>

      <Dialog open={confirmOpen} onOpenChange={(o) => { setConfirmOpen(o); setTyped('') }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send "New on Sodo Gebeya" now?</DialogTitle>
            <DialogDescription>It goes to every member who gets news emails, with what was added since the last one. This cannot be undone.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="d-confirm">Type SEND to confirm</Label>
            <Input id="d-confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button onClick={() => send.mutate()} disabled={typed !== 'SEND' || send.isPending}>{send.isPending ? <Loader2 className="animate-spin" /> : <Send />} Send now</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
