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
import { PageHeader } from './shared'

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
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Tile label="Visitors" value={n(d.totals.visitors)} hint="different phones/computers" />
            <Tile label="New visitors" value={n(d.totals.new_visitors)} hint="first time here" />
            <Tile label="Visits" value={n(d.totals.visits)} />
            <Tile label="Pages viewed" value={n(d.totals.pageviews)} />
            <Tile label="Time per visit" value={duration(Number(d.totals.avg_seconds))} hint="average" />
            <Tile label="New accounts" value={n(d.totals.signups)} />
          </div>

          <Card><CardContent className="p-5">
            <h2 className="font-bold">Visitors {days === 1 ? 'by hour today' : 'per day'}</h2>
            <Bars series={d.series} hourly={days === 1} />
          </CardContent></Card>

          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <Card><CardContent className="p-5">
              <h2 className="font-bold">Where they came from</h2>
              <p className="text-xs text-muted-foreground">Tap one to see its visits below. "Direct" is typed in, a bookmark, or an app that hides the link (use tracked links for those).</p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Source</th><th className="py-2">Visitors</th><th className="py-2 text-right">Visits</th><th className="py-2 text-right">Pages</th><th className="py-2 text-right">New accounts</th></tr></thead>
                  <tbody className="divide-y">
                    {d.sources.map((s) => (
                      <tr key={s.source} className={cn('cursor-pointer hover:bg-muted/50', source === s.source && 'bg-primary/5')} onClick={() => setSource(source === s.source ? '' : s.source)}>
                        <td className="py-2 font-semibold">{s.source}</td>
                        <td className="w-2/5 py-2"><Meter value={s.visitors} max={d.sources[0]?.visitors ?? 1} /></td>
                        <td className="py-2 text-right tabular-nums">{n(s.visits)}</td>
                        <td className="py-2 text-right tabular-nums">{n(s.pageviews)}</td>
                        <td className="py-2 text-right font-semibold tabular-nums">{n(s.signups)}</td>
                      </tr>
                    ))}
                    {d.sources.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">No visits yet in this period.</td></tr>}
                  </tbody>
                </table>
              </div>
              {d.referrers.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Sites and apps that linked here</h3>
                  <div className="mt-2 flex flex-wrap gap-2">{d.referrers.map((r) => <Chip key={r.host} label={r.host} value={r.visitors} />)}</div>
                </div>
              )}
            </CardContent></Card>
            <LinkMaker campaigns={d.campaigns} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ListCard title="Most viewed pages" rows={d.pages.map((p) => ({ key: p.path, label: p.name ?? (p.path === '/' ? 'Home page' : p.path), sub: p.name ? p.path : undefined, value: p.views, extra: `${n(p.visitors)} people` }))} empty="No pages yet." />
            <Card><CardContent className="p-5">
              <h2 className="font-bold">What people search for</h2>
              <List rows={d.searches.map((s) => ({ key: s.term, label: s.term, value: s.times, extra: s.results === 0 ? 'nothing found' : `${n(s.results)} results` }))} empty="No searches yet." />
              {d.emptySearches.length > 0 && (
                <div className="mt-4 rounded-xl border border-dashed border-amber-500/50 bg-amber-soft p-3 text-amber-ink">
                  <p className="text-sm font-bold">Searched but found nothing</p>
                  <p className="text-xs">People want these and nobody sells them yet: tell sellers, or add them.</p>
                  <div className="mt-2 flex flex-wrap gap-2">{d.emptySearches.map((s) => <Chip key={s.term} label={s.term} value={s.times} />)}</div>
                </div>
              )}
            </CardContent></Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <ListCard title="Device" rows={named(d.devices)} small />
            <ListCard title="Phone system" rows={named(d.os)} small />
            <ListCard title="Browser or app" rows={named(d.browsers)} small />
            <ListCard title="Country" rows={d.countries.map((c) => ({ key: c.name, label: countryName(c.name), value: c.visitors }))} small />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ListCard title="City (from the IP address)" note="Mobile data often shows the network's city (usually Addis Ababa), not where the phone is." rows={d.cities.map((c) => ({ key: c.name + c.country, label: c.name, sub: countryName(c.country), value: c.visitors }))} empty="No places yet." />
            <Card><CardContent className="p-5">
              <h2 className="font-bold">Invite links opened</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Inviter</th><th className="py-2">Code</th><th className="py-2 text-right">People opened</th><th className="py-2 text-right">Joined</th></tr></thead>
                  <tbody className="divide-y">
                    {d.invites.map((i) => (
                      <tr key={i.code}><td className="py-2 font-semibold">{i.inviter ?? 'Unknown code'}</td><td className="py-2 font-mono text-xs">{i.code}</td>
                        <td className="py-2 text-right tabular-nums">{n(i.visitors)}</td><td className="py-2 text-right font-semibold tabular-nums">{n(i.joined)}</td></tr>
                    ))}
                    {d.invites.length === 0 && <tr><td colSpan={4} className="py-6 text-center text-muted-foreground">No invite links opened in this period.</td></tr>}
                  </tbody>
                </table>
              </div>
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

function named(rows: { name: string; visitors: number }[]) {
  return rows.map((r) => ({ key: r.name, label: r.name, value: r.visitors }))
}

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card><CardContent className="p-4">
      <p className="text-2xl font-extrabold tabular-nums">{value}</p>
      <p className="text-xs font-semibold">{label}</p>
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </CardContent></Card>
  )
}

function Meter({ value, max }: { value: number; max: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(2, (value / Math.max(1, max)) * 100)}%` }} /></div>
      <span className="w-10 text-right font-semibold tabular-nums">{n(value)}</span>
    </div>
  )
}

function Chip({ label, value }: { label: string; value: number }) {
  return <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">{label} <span className="tabular-nums text-muted-foreground">{n(value)}</span></span>
}

type Row = { key: string; label: string; sub?: string; value: number; extra?: string }
function List({ rows, empty }: { rows: Row[]; empty?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  if (rows.length === 0) return <p className="mt-3 text-sm text-muted-foreground">{empty ?? 'Nothing yet.'}</p>
  return (
    <ul className="mt-3 space-y-2">
      {rows.map((r) => (
        <li key={r.key} className="relative overflow-hidden rounded-lg px-3 py-2 text-sm">
          <div className="absolute inset-y-0 left-0 rounded-lg bg-primary/10" style={{ width: `${(r.value / max) * 100}%` }} aria-hidden />
          <div className="relative flex items-center gap-3">
            <span className="min-w-0 flex-1"><span className="block truncate font-medium">{r.label}</span>{r.sub && <span className="block truncate text-xs text-muted-foreground">{r.sub}</span>}</span>
            {r.extra && <span className="shrink-0 text-xs text-muted-foreground">{r.extra}</span>}
            <span className="w-12 shrink-0 text-right font-bold tabular-nums">{n(r.value)}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}
function ListCard({ title, rows, empty, note, small }: { title: string; rows: Row[]; empty?: string; note?: string; small?: boolean }) {
  return (
    <Card><CardContent className={small ? 'p-4' : 'p-5'}>
      <h2 className="font-bold">{title}</h2>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
      <List rows={rows} empty={empty} />
    </CardContent></Card>
  )
}

/** Visitors per day (or hour), one bar each, with the number on hover. */
function Bars({ series, hourly }: { series: TrafficSummary['series']; hourly: boolean }) {
  const max = Math.max(1, ...series.map((s) => s.visitors))
  if (series.length === 0) return <p className="py-10 text-center text-sm text-muted-foreground">No visits yet in this period.</p>
  const label = (at: string) => {
    const dt = new Date(at)
    return hourly ? `${String(dt.getHours()).padStart(2, '0')}:00` : dt.toLocaleDateString([], { month: 'short', day: 'numeric' })
  }
  const every = Math.ceil(series.length / 10)
  return (
    <div className="mt-4">
      <div className="flex h-44 items-end gap-[2px] border-b">
        {series.map((s) => (
          <div key={s.at} className="group relative flex h-full flex-1 items-end">
            <div className="w-full rounded-t-[4px] bg-primary transition group-hover:bg-primary/80" style={{ height: `${Math.max(2, (s.visitors / max) * 100)}%` }} />
            <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border bg-popover px-2.5 py-1.5 text-xs shadow-md group-hover:block">
              <p className="font-semibold">{label(s.at)}</p>
              <p><strong className="tabular-nums">{n(s.visitors)}</strong> visitors · {n(s.visits)} visits · {n(s.pageviews)} pages</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-[2px] text-[10px] text-muted-foreground">
        {series.map((s, i) => <span key={s.at} className="flex-1 truncate text-center">{i % every === 0 ? label(s.at) : ''}</span>)}
      </div>
    </div>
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
