import { useQuery } from '@tanstack/react-query'
import { Check, Copy, Crown, Gift, QrCode, Share2, UserPlus, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'

import { QrShare } from '@/components/qr-share'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { useT } from '@/lib/i18n'
import { inviteApi, inviteLink } from '@/lib/invite-api'
import { cn } from '@/lib/utils'
import { useSession } from '@/store/session'

/**
 * Invite friends: your own link (copy, share, QR), how many joined through it, and the top inviters this month and of
 * all time. Rewards for the top inviters can be added later; the page says so without promising anything.
 */
export function InvitePage() {
  const t = useT()
  const session = useSession((s) => s.session)
  const customer = session?.user.role === 'CUSTOMER'
  const [period, setPeriod] = useState<'month' | 'all'>('month')
  const [qrOpen, setQrOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const mine = useQuery({ queryKey: ['my-invites'], queryFn: inviteApi.mine, enabled: customer })
  const board = useQuery({ queryKey: ['invite-board', period, session?.user.id], queryFn: () => inviteApi.leaderboard(period) })
  const link = mine.data ? inviteLink(mine.data.code) : ''

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error(t('Copy did not work. Press and hold the link above to copy it.'))
    }
  }
  const share = () => {
    const text = t('Join me on Sodo Gebeya, the online market of Wolaita Sodo:')
    if (typeof navigator.share === 'function') void navigator.share({ title: 'Sodo Gebeya', text, url: link }).catch(() => undefined)
    else void copy()
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="overflow-hidden rounded-3xl bg-[#161616] text-white">
        <div className="gifaata-band h-2" aria-hidden />
        <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-[1.3fr_1fr] md:items-center">
          <div className="space-y-3">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-[#F2B300]">
              <UserPlus className="size-4" /> {t('Invite friends')}
            </p>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{t('Bring your friends to Sodo Gebeya')}</h1>
            <p className="text-white/75">{t('Share your own link. Everyone who opens an account from it counts for you, and the top inviters are shown below.')}</p>
          </div>
          {customer ? (
            mine.isLoading || !mine.data ? (
              <Skeleton className="h-44 rounded-2xl bg-white/10" />
            ) : (
              <div className="space-y-3 rounded-2xl bg-white/10 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-white/60">{t('Your invite link')}</p>
                <p className="break-all rounded-xl bg-white px-3 py-2 text-sm font-bold text-[#C1121F]">{link}</p>
                <div className="grid grid-cols-3 gap-2">
                  <Button variant="secondary" className="h-11" onClick={() => void copy()}>{copied ? <Check /> : <Copy />} {copied ? t('Copied') : t('Copy')}</Button>
                  <Button className="h-11" onClick={share}><Share2 /> {t('Share')}</Button>
                  <Button variant="secondary" className="h-11" onClick={() => setQrOpen(true)}><QrCode /> {t('QR code')}</Button>
                </div>
              </div>
            )
          ) : (
            <div className="space-y-3 rounded-2xl bg-white/10 p-5">
              <p className="font-semibold">{t('Sign in to get your own invite link.')}</p>
              <Button asChild className="h-11 w-full"><Link to="/login?next=/invite">{t('Sign in')}</Link></Button>
            </div>
          )}
        </div>
      </div>

      {customer && mine.data && (
        <div className="mt-5 grid grid-cols-3 gap-3">
          <Stat icon={Users} value={mine.data.joined} label={t('Joined from your link')} />
          <Stat icon={UserPlus} value={mine.data.joinedThisMonth} label={t('This month')} />
          <Stat icon={Crown} value={mine.data.rank ? `#${mine.data.rank}` : '–'} label={t('Your place')} />
        </div>
      )}

      {customer && mine.data && mine.data.opened > 0 && (
        <div className="mt-3 rounded-2xl border bg-card p-4">
          <p className="text-sm font-semibold">{t('{n} people opened your link', { n: mine.data.opened })}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {mine.data.openedFrom.map((o) => (
              <span key={o.source} className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">
                {t(o.source)} <span className="tabular-nums text-muted-foreground">{o.people}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-[1.4fr_1fr]">
        <section className="rounded-3xl border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-bold"><Crown className="size-5 text-[#C98A00]" /> {t('Top inviters')}</h2>
            <div className="flex rounded-full bg-muted p-1 text-sm font-semibold">
              {(['month', 'all'] as const).map((p) => (
                <button key={p} type="button" aria-pressed={period === p} onClick={() => setPeriod(p)}
                  className={cn('rounded-full px-3.5 py-1.5 transition', period === p ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>
                  {p === 'month' ? t('This month') : t('All time')}
                </button>
              ))}
            </div>
          </div>
          <ol className="mt-4 space-y-2">
            {board.isLoading && Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-2xl" />)}
            {board.data?.length === 0 && (
              <li className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t('No one yet. Share your link and be first!')}</li>
            )}
            {board.data?.map((l) => (
              <li key={l.rank} className={cn('flex items-center gap-3 rounded-2xl border p-3', l.me && 'border-primary bg-primary/5')}>
                <span className={cn('grid size-10 shrink-0 place-items-center rounded-full text-sm font-extrabold',
                  l.rank === 1 ? 'bg-[#F2B300] text-[#161616]' : l.rank === 2 ? 'bg-[#D9D4CA] text-[#161616]' : l.rank === 3 ? 'bg-[#C98A5A] text-white' : 'bg-muted text-muted-foreground')}>
                  {l.rank}
                </span>
                <span className="min-w-0 flex-1 truncate font-semibold">{l.name}{l.me && <span className="ml-2 text-xs font-bold text-primary">{t('You')}</span>}</span>
                <span className="shrink-0 text-sm tabular-nums text-muted-foreground"><strong className="text-foreground">{l.joined}</strong> {t(l.joined === 1 ? 'friend' : 'friends')}</span>
              </li>
            ))}
          </ol>
        </section>

        <aside className="space-y-4">
          <section className="rounded-3xl border bg-card p-5">
            <h2 className="text-lg font-bold">{t('How it works')}</h2>
            <ol className="mt-3 space-y-3 text-sm">
              {[t('Share your link or QR code with friends and family.'), t('They open an account on Sodo Gebeya from it.'), t('It counts for you, and you move up the top inviters.')].map((s, i) => (
                <li key={s} className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{i + 1}</span><span className="pt-1">{s}</span></li>
              ))}
            </ol>
          </section>
          <section className="rounded-3xl border border-dashed border-[#C98A00]/50 bg-amber-soft p-5 text-amber-ink">
            <p className="flex items-center gap-2 font-bold"><Gift className="size-5" /> {t('Rewards are coming')}</p>
            <p className="mt-1 text-sm">{t('Keep inviting: every friend who joins is counted from today.')}</p>
          </section>
          {customer && mine.data && mine.data.recent.length > 0 && (
            <section className="rounded-3xl border bg-card p-5">
              <h2 className="text-lg font-bold">{t('Joined from your link')}</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {mine.data.recent.map((r, i) => (
                  <li key={i} className="flex justify-between gap-3"><span className="font-semibold">{r.name}</span><span className="text-muted-foreground">{new Date(r.at).toLocaleDateString()}</span></li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>

      {mine.data && (
        <Dialog open={qrOpen} onOpenChange={setQrOpen}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
            <DialogHeader><DialogTitle>{t('Your invite QR code')}</DialogTitle></DialogHeader>
            <QrShare url={`${link}&ref=qr`} title={t('Join me on Sodo Gebeya')} subtitle={t('The online market of Wolaita Sodo')}
              amharic="በስልክዎ ካሜራ ስካን ያድርጉ" fileName={`sodo-gebeya-invite-${mine.data.code}`} />
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

function Stat({ icon: Icon, value, label }: { icon: typeof Users; value: number | string; label: string }) {
  return (
    <div className="rounded-2xl border bg-card p-4">
      <Icon className="size-5 text-primary" />
      <p className="mt-2 text-2xl font-extrabold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  )
}
