import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ChevronDown, ChevronRight, Copy, Link2, QrCode, Search } from 'lucide-react'
import { Fragment, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { QrShare } from '@/components/qr-share'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { adminApi, type TrafficSummary, type TrafficVisit } from '@/lib/admin-api'
import { cn } from '@/lib/utils'
import { Donut, LineChart, RankedBars, lastDays } from './people-charts'
import { PageHeader } from './shared'

/** One headline number. */
function Kpi({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="px-5 py-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{note}</p>
    </div>
  )
}

/** The two biggest groups and "Other" (three colours at most, so each stays easy to tell apart). */
function top3(rows: { name: string; visitors: number }[]) {
  const top = rows.slice(0, 2).map((r) => ({ name: r.name, value: r.visitors }))
  const rest = rows.slice(2).reduce((a, r) => a + r.visitors, 0)
  return rest > 0 ? [...top, { name: 'Other', value: rest }] : top
}

const RANGES = [
  { days: 1, label: 'Today' },
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
]

const countryName = (() => {
  try {
    const names = new Intl.DisplayNames(['en'], { type: 'region' })
    return (code: string) => (code && code !== 'Unknown' ? names.of(code) ?? code : 'Unknown')
  } catch {
    return (code: string) => code
  }
})()

const n = (v: number | null | undefined) => (v ?? 0).toLocaleString()
const duration = (s: number) => (s < 60 ? `${Math.round(s)}s` : `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`)
const when = (iso: string) => new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

/**
 * Who visits the website: how many people, where they came from (Telegram, Facebook, a QR poster, an invite link...),
 * what they looked at and searched for, their phones and places, and each visit page by page. Counted on our own
 * server only. The team's own pages are not counted.
 */
export function AdminTrafficPage() {
  const [days, setDays] = useState(7)
  const [source, setSource] = useState('')
  const q = useQuery({ queryKey: ['admin-traffic', days], queryFn: () => adminApi.traffic(days), refetchInterval: 30_000, placeholderData: keepPreviousData })
  const d = q.data

  return (
    <>
      <PageHeader title="Traffic" description="Who visits Sodo Gebeya, where they come from and what they look at. Updates every 30 seconds." />
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-full bg-muted p-1 text-sm font-semibold">
          {RANGES.map((r) => (
            <button key={r.days} type="button" aria-pressed={days === r.days} onClick={() => setDays(r.days)}
              className={cn('rounded-full px-3.5 py-1.5 transition', days === r.days ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
              {r.label}
            </button>
          ))}
        </div>
        {d && (
          <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-sm font-semibold">
            <span className="relative flex size-2.5">
              {d.totals.live_now > 0 && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />}
              <span className={cn('relative inline-flex size-2.5 rounded-full', d.totals.live_now > 0 ? 'bg-emerald-500' : 'bg-muted-foreground/40')} />
            </span>
            {n(d.totals.live_now)} on the site now
          </span>
        )}
      </div>

      {!d ? <Skeleton className="h-96 rounded-2xl" /> : (
        <>
          <Card className="overflow-hidden"><CardContent className="p-0">
            <div className="grid grid-cols-2 divide-x divide-y lg:grid-cols-4 lg:divide-y-0">
              <Kpi label="Visitors" value={n(d.totals.visitors)} note="different phones and computers" />
              <Kpi label="Visits" value={n(d.totals.visits)} note={`${(d.totals.visits / Math.max(1, d.totals.visitors)).toFixed(1)} per visitor`} />
              <Kpi label="Pages viewed" value={n(d.totals.pageviews)} note={`${(d.totals.pageviews / Math.max(1, d.totals.visits)).toFixed(1)} per visit`} />
              <Kpi label="New accounts" value={n(d.totals.signups)} note={`${d.totals.visitors ? ((d.totals.signups / d.totals.visitors) * 100).toFixed(1) : 0}% of visitors joined`} />
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-1 border-t bg-muted/40 px-5 py-3 text-sm text-muted-foreground">
              <span><strong className="text-foreground tabular-nums">{n(d.totals.new_visitors)}</strong> first-time visitors</span>
              <span><strong className="text-foreground tabular-nums">{duration(Number(d.totals.avg_seconds))}</strong> average visit</span>
              <span><strong className="text-foreground tabular-nums">{n(d.sources.length)}</strong> sources</span>
              <span><strong className="text-foreground tabular-nums">{n(d.searches.reduce((a, x) => a + x.times, 0))}</strong> searches, <strong className="text-foreground tabular-nums">{n(d.emptySearches.reduce((a, x) => a + x.times, 0))}</strong> found nothing</span>
            </div>
          </CardContent></Card>

          <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
            <Card><CardContent className="p-5">
              <h2 className="font-bold">Visitors and visits</h2>
              <p className="mb-4 text-xs text-muted-foreground">{days === 1 ? 'Per hour today (Sodo time).' : `Per day, ${RANGES.find((r) => r.days === days)?.label.toLowerCase()}.`} Hover the chart for each {days === 1 ? 'hour' : 'day'}.</p>
              {(() => {
                const keys = days === 1 ? Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0')) : lastDays(days)
                const pick = (at: string) => (days === 1 ? at.slice(11, 13) : at.slice(0, 10))
                const by = new Map(d.series.map((r) => [pick(r.at), r]))
                const label = days === 1 ? (k: string) => `${k}:00` : undefined
                return <LineChart days={keys} label={label} height={290} series={[
                  { name: 'Visitors', values: keys.map((k) => by.get(k)?.visitors ?? 0), summary: `${n(d.totals.visitors)} different` },
                  { name: 'Visits', values: keys.map((k) => by.get(k)?.visits ?? 0) },
                ]} />
              })()}
            </CardContent></Card>
            <Card><CardContent className="space-y-6 p-5">
              <Donut title="New or returning" centerLabel="visitors"
                parts={[{ name: 'First time', value: d.totals.new_visitors }, { name: 'Came back', value: Math.max(0, d.totals.visitors - d.totals.new_visitors) }]} />
              <div className="border-t" />
              <Donut title="Device" centerLabel="visitors" parts={top3(d.devices)} />
            </CardContent></Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <Card><CardContent className="p-5">
              <h2 className="font-bold">Where they came from</h2>
              <p className="mb-4 text-xs text-muted-foreground">Visitors per source, with the new accounts each brought. Tap a source to see its visits below. "Direct": typed in, a bookmark, or an app that hides the link.</p>
              <ul className="space-y-2.5">
                {d.sources.map((x) => (
                  <li key={x.source}>
                    <button type="button" onClick={() => setSource(source === x.source ? '' : x.source)}
                      className={cn('grid w-full grid-cols-[7rem_1fr_auto] items-center gap-3 rounded-lg px-1 py-0.5 text-left text-sm transition hover:bg-muted/60', source === x.source && 'bg-primary/5')}>
                      <span className={cn('truncate', source === x.source ? 'font-semibold text-primary' : 'text-muted-foreground')}>{x.source}</span>
                      <span className="flex items-center gap-2">
                        <span className="h-3 rounded-r-[4px]" style={{ width: `${Math.max(2, (x.visitors / Math.max(1, d.sources[0]?.visitors ?? 1)) * 85)}%`, background: 'var(--series-1)' }} />
                        <strong className="tabular-nums">{n(x.visitors)}</strong>
                      </span>
                      <span className="w-20 text-right text-xs tabular-nums text-muted-foreground">{x.signups > 0 ? <><strong className="text-foreground">{n(x.signups)}</strong> joined</> : '–'}</span>
                    </button>
                  </li>
                ))}
                {d.sources.length === 0 && <li className="py-6 text-sm text-muted-foreground">No visits yet in this period.</li>}
              </ul>
              {d.referrers.length > 0 && (
                <p className="mt-4 text-xs text-muted-foreground">Linked from: {d.referrers.slice(0, 6).map((r) => `${r.host} (${n(r.visitors)})`).join(' · ')}</p>
              )}
            </CardContent></Card>
            <LinkMaker campaigns={d.campaigns} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card><CardContent className="p-5">
              <h2 className="font-bold">Most viewed pages</h2>
              <p className="mb-4 text-xs text-muted-foreground">Views, with how many different people.</p>
              <RankedBars nameWidth="11rem" empty="No pages yet." rows={d.pages.slice(0, 10).map((p) => ({ name: p.name ?? (p.path === '/' ? 'Home page' : p.path), sub: p.name ? p.path : undefined, value: p.views, note: `${n(p.visitors)} people` }))} />
            </CardContent></Card>
            <Card><CardContent className="p-5">
              <h2 className="font-bold">What people search for</h2>
              <p className="mb-4 text-xs text-muted-foreground">Times searched, with how many results. "Nothing found" means nobody sells it yet.</p>
              <RankedBars nameWidth="9rem" empty="No searches yet." rows={d.searches.slice(0, 10).map((x) => ({ name: x.term, value: x.times, note: x.results === 0 ? 'nothing found' : `${n(x.results)} results` }))} />
              {d.emptySearches.length > 0 && (
                <div className="mt-4 border-t pt-3">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Wanted but not sold yet</p>
                  <p className="mt-1.5 text-sm">{d.emptySearches.map((x, i) => <span key={x.term}>{i > 0 && ' · '}<strong>{x.term}</strong> <span className="text-muted-foreground">({n(x.times)})</span></span>)}</p>
                </div>
              )}
            </CardContent></Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card><CardContent className="p-5">
              <h2 className="mb-4 font-bold">Phone system and browser</h2>
              <RankedBars empty="No data yet." rows={d.os.slice(0, 5).map((x) => ({ name: x.name, value: x.visitors }))} />
              <div className="my-4 border-t" />
              <RankedBars empty="No data yet." rows={d.browsers.slice(0, 5).map((x) => ({ name: x.name, value: x.visitors }))} />
            </CardContent></Card>
            <Card><CardContent className="p-5">
              <h2 className="font-bold">Places</h2>
              <p className="mb-4 text-xs text-muted-foreground">From the IP address. Mobile data often shows Addis Ababa even for people in Sodo; the country is reliable.</p>
              <RankedBars empty="No places yet." rows={d.countries.slice(0, 4).map((c) => ({ name: countryName(c.name), value: c.visitors }))} />
              <div className="my-4 border-t" />
              <RankedBars empty="No cities yet." rows={d.cities.slice(0, 5).map((c) => ({ name: c.name, value: c.visitors }))} />
            </CardContent></Card>
            <Card><CardContent className="p-5">
              <h2 className="font-bold">Invite links</h2>
              <p className="mb-4 text-xs text-muted-foreground">People who opened each inviter's link, and how many joined.</p>
              <RankedBars nameWidth="8rem" empty="No invite links opened in this period." rows={d.invites.slice(0, 8).map((x) => ({ name: x.inviter ?? x.code, value: x.visitors, note: `${n(x.joined)} joined` }))} />
            </CardContent></Card>
          </div>
        </>
      )}

      <Visits source={source} onSource={setSource} sources={d?.sources.map((s) => s.source) ?? []} />

      <p className="text-xs text-muted-foreground">
        Counted on Sodo Gebeya's own server, nothing is sent to Google or anyone else. Full IP addresses are kept {d?.fullIpDays ?? 30} days,
        then shortened (196.188.12.0). <a className="underline" href="https://db-ip.com" target="_blank" rel="noreferrer">IP Geolocation by DB-IP</a>.
      </p>
    </>
  )
}

const CHANNELS = [['telegram', 'Telegram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok'], ['instagram', 'Instagram'], ['whatsapp', 'WhatsApp'], ['qr', 'QR poster'], ['sms', 'SMS'], ['flyer', 'Flyer'], ['radio', 'Radio'], ['other', 'Other']]
const PAGES = [['/', 'Home'], ['/shop', 'Marketplace'], ['/sell', 'Sell on Sodo Gebeya'], ['/work', 'Jobs'], ['/invite', 'Invite friends']]

/**
 * Tracked links: one link per post or group ("telegram / wsu-students"), so the Traffic page shows exactly which post
 * brought people. Telegram often hides where a link was opened, so this is the reliable way to count it.
 */
function LinkMaker({ campaigns }: { campaigns: TrafficSummary['campaigns'] }) {
  const [channel, setChannel] = useState('telegram')
  const [name, setName] = useState('')
  const [page, setPage] = useState('/')
  const [qr, setQr] = useState(false)
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
  const link = useMemo(() => {
    const u = new URL(page, window.location.origin)
    u.searchParams.set('src', channel)
    if (slug) u.searchParams.set('c', slug)
    return u.toString()
  }, [channel, slug, page])
  return (
    <Card><CardContent className="space-y-3 p-5">
      <h2 className="flex items-center gap-2 font-bold"><Link2 className="size-5 text-primary" /> Make a tracked link</h2>
      <p className="text-xs text-muted-foreground">Use a different link for each post or group, then see below which one brought the most people.</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs font-semibold">Where you post it
          <select value={channel} onChange={(e) => setChannel(e.target.value)} className="mt-1 block h-10 w-full rounded-lg border bg-card px-2 text-sm">
            {CHANNELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold">Opens
          <select value={page} onChange={(e) => setPage(e.target.value)} className="mt-1 block h-10 w-full rounded-lg border bg-card px-2 text-sm">
            {PAGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>
      <label className="block text-xs font-semibold">Name of the post or group
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. WSU students group" className="mt-1 h-10" />
      </label>
      <p className="break-all rounded-xl bg-muted px-3 py-2 text-sm font-semibold text-primary">{link}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={() => void navigator.clipboard.writeText(link).then(() => toast.success('Link copied'), () => toast.error('Copy did not work'))}><Copy /> Copy link</Button>
        <Button variant="outline" onClick={() => setQr(true)}><QrCode /> QR poster</Button>
      </div>
      {campaigns.length > 0 && (
        <div className="border-t pt-3">
          <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Your tracked links</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {campaigns.map((c) => (
              <li key={c.source + c.campaign} className="flex justify-between gap-2"><span className="truncate"><strong>{c.source}</strong> · {c.campaign}</span><span className="tabular-nums">{n(c.visitors)} people</span></li>
            ))}
          </ul>
        </div>
      )}
      <Dialog open={qr} onOpenChange={setQr}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle>QR poster for this link</DialogTitle></DialogHeader>
          <QrShare url={link} title="Buy and sell in Wolaita Sodo" subtitle="Shops, people, jobs and services, on your phone" amharic="በስልክዎ ካሜራ ስካን ያድርጉ" fileName={`sodo-gebeya-${channel}-${slug || 'link'}`} />
        </DialogContent>
      </Dialog>
    </CardContent></Card>
  )
}

/** Each visit: when, who (if signed in), where from, the IP and place, the device, and its pages in order. */
function Visits({ source, onSource, sources }: { source: string; onSource: (s: string) => void; sources: string[] }) {
  const [signedIn, setSignedIn] = useState(false)
  const [term, setTerm] = useState('')
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState<string | null>(null)
  const q = useQuery({
    queryKey: ['admin-traffic-visits', source, signedIn, term, page],
    queryFn: () => adminApi.trafficVisits({ source, signedIn, q: term, page }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  })
  return (
    <Card><CardContent className="space-y-3 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto font-bold">Visits</h2>
        <select value={source} onChange={(e) => { onSource(e.target.value); setPage(0) }} className="h-9 rounded-lg border bg-card px-2 text-sm">
          <option value="">All sources</option>
          {[...new Set([source, ...sources].filter(Boolean))].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={signedIn} onChange={(e) => { setSignedIn(e.target.checked); setPage(0) }} /> Signed in only</label>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={term} onChange={(e) => { setTerm(e.target.value); setPage(0) }} placeholder="IP, name, phone, city, invite code" className="h-9 w-64 pl-8" />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground">
            <tr><th className="p-2" /><th className="p-2">When</th><th className="p-2">Who</th><th className="p-2">From</th><th className="p-2">IP and place</th><th className="p-2">Device</th><th className="p-2 text-right">Pages</th><th className="p-2">First page</th></tr>
          </thead>
          <tbody className="divide-y">
            {q.data?.map((v) => (
              <Fragment key={v.id}>
                <tr className="cursor-pointer align-top hover:bg-muted/50" onClick={() => setOpen(open === v.id ? null : v.id)}>
                  <td className="p-2 text-muted-foreground">{open === v.id ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}</td>
                  <td className="whitespace-nowrap p-2">{when(v.started_at)}<span className="block text-xs text-muted-foreground">{duration((new Date(v.last_seen_at).getTime() - new Date(v.started_at).getTime()) / 1000)}</span></td>
                  <td className="p-2">{v.user_name ? <><span className="font-semibold">{v.user_name}</span><span className="block text-xs text-muted-foreground">{v.user_phone}</span></> : <span className="text-muted-foreground">Visitor</span>}
                    <span className="block text-[11px] text-muted-foreground">{v.new_visitor ? 'first visit' : `visit ${v.visits_by_this_phone} from this phone`}</span></td>
                  <td className="p-2"><span className="font-semibold">{v.source}</span>{v.campaign && <span className="block text-xs text-muted-foreground">{v.campaign}</span>}
                    {v.invite_code && <span className="block text-xs text-primary">invite {v.invite_code}</span>}{v.referrer_host && <span className="block text-xs text-muted-foreground">{v.referrer_host}</span>}</td>
                  <td className="p-2"><span className="font-mono text-xs">{v.ip ?? '–'}</span>{v.ip_trimmed && <span className="text-[11px] text-muted-foreground"> (shortened)</span>}
                    <span className="block text-xs text-muted-foreground">{[v.city, v.country && countryName(v.country)].filter(Boolean).join(', ')}</span></td>
                  <td className="p-2">{v.device}<span className="block text-xs text-muted-foreground">{v.os} · {v.browser}</span></td>
                  <td className="p-2 text-right font-semibold tabular-nums">{v.pages}</td>
                  <td className="max-w-48 truncate p-2 text-xs text-muted-foreground">{v.landing_path}</td>
                </tr>
                {open === v.id && <tr><td colSpan={8} className="bg-muted/30 p-3"><Trail visit={v} /></td></tr>}
              </Fragment>
            ))}
            {q.data?.length === 0 && <tr><td colSpan={8} className="p-6 text-center text-muted-foreground">No visits match.</td></tr>}
          </tbody>
        </table>
        {q.isLoading && <Skeleton className="h-40" />}
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Newer</Button>
        <Button variant="outline" size="sm" disabled={(q.data?.length ?? 0) < 50} onClick={() => setPage(page + 1)}>Older</Button>
      </div>
    </CardContent></Card>
  )
}

function Trail({ visit }: { visit: TrafficVisit }) {
  const q = useQuery({ queryKey: ['admin-traffic-trail', visit.id], queryFn: () => adminApi.trafficTrail(visit.id) })
  if (!q.data) return <Skeleton className="h-16" />
  return (
    <ol className="space-y-1 text-sm">
      {q.data.map((e, i) => (
        <li key={i} className="flex gap-3">
          <span className="w-20 shrink-0 whitespace-nowrap tabular-nums text-muted-foreground">{new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          {e.kind === 'SEARCH'
            ? <span>Searched <strong>“{e.term}”</strong> <span className={cn('text-xs', e.results === 0 ? 'font-semibold text-amber-ink' : 'text-muted-foreground')}>{e.results === 0 ? 'nothing found' : `${n(e.results)} results`}</span></span>
            : <span>{e.name ? <><strong>{e.name}</strong> <span className="text-xs text-muted-foreground">{e.path}</span></> : e.path}</span>}
        </li>
      ))}
    </ol>
  )
}
