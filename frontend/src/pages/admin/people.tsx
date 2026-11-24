import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { BadgeCheck, MessageCircle, Search, Send, Store, Users } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { adminApi, type PersonRow } from '@/lib/admin-api'
import { cn } from '@/lib/utils'
import { Donut, LineChart, RankedBars, lastDays } from './people-charts'
import { PageHeader } from './shared'

const RANGES = [
  { days: 1, label: 'Today' },
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
]

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'active', label: 'Active' },
  { value: 'chatting', label: 'Chatting' },
  { value: 'sellers', label: 'Sellers' },
  { value: 'buyers', label: 'Buyers' },
  { value: 'inactive', label: 'Not seen 30+ days' },
]

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'last_seen', label: 'Last seen' },
  { value: 'messages', label: 'Most messages' },
  { value: 'orders', label: 'Most orders' },
  { value: 'visits', label: 'Most visits' },
]

const n = (v: number | null | undefined) => (v ?? 0).toLocaleString()
const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : '–')
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–')

/** "3 min ago", "5 h ago", "2 days ago". */
function ago(iso: string | null) {
  if (!iso) return 'never'
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 90) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} h ago`
  const d = Math.round(s / 86400)
  return d === 1 ? 'yesterday' : `${d} days ago`
}

/**
 * Customers: who registered, who comes back, who chats, sells and buys, and each person's activity. Chat text is not
 * shown here; only who talked with whom and how much (reported chats are on the Chat reports page).
 */
export function AdminPeoplePage() {
  const [days, setDays] = useState(7)
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('newest')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState<string | null>(null)
  const summary = useQuery({ queryKey: ['admin-people-summary', days], queryFn: () => adminApi.peopleSummary(days), placeholderData: keepPreviousData, refetchInterval: 60_000 })
  const list = useQuery({
    queryKey: ['admin-people', days, filter, q, sort, page],
    queryFn: () => adminApi.people({ days, filter, q, sort, page }),
    placeholderData: keepPreviousData,
  })
  const s = summary.data
  const pick = (f: string) => { setFilter(f); setPage(0) }
  const range = RANGES.find((r) => r.days === days)?.label.toLowerCase()
  // "12%" (of all customers) beside the numbers that are part of all customers
  const share = (v: number) => (s && s.totals.customers > 0 ? `${Math.round((v / s.totals.customers) * 100)}%` : undefined)

  return (
    <>
      <PageHeader title="Customers" description="Who registered, who is active, who chats, sells and buys. Tap a person to see their activity." />
      <div className="flex rounded-full bg-muted p-1 text-sm font-semibold self-start">
        {RANGES.map((r) => (
          <button key={r.days} type="button" aria-pressed={days === r.days} onClick={() => { setDays(r.days); setPage(0) }}
            className={cn('rounded-full px-3.5 py-1.5 transition', days === r.days ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
            {r.label}
          </button>
        ))}
      </div>

      {!s ? <Skeleton className="h-72 rounded-2xl" /> : (
        <>
          {/* the headline numbers in one band; the smaller ones as a line of text under them */}
          <Card className="overflow-hidden"><CardContent className="p-0">
            <div className="grid grid-cols-2 divide-x divide-y lg:grid-cols-4 lg:divide-y-0">
              <Kpi label="Customers" value={s.totals.customers} note="all accounts" onClick={() => pick('all')} active={filter === 'all'} />
              <Kpi label="New" value={s.totals.new_customers} note={`joined ${range}`} share={share(s.totals.new_customers)} onClick={() => pick('new')} active={filter === 'new'} />
              <Kpi label="Active" value={s.totals.active} note={`seen ${range}`} share={share(s.totals.active)} onClick={() => pick('active')} active={filter === 'active'} />
              <Kpi label="Chatting" value={s.totals.chatting} note={`sent messages ${range}`} share={share(s.totals.chatting)} onClick={() => pick('chatting')} active={filter === 'chatting'} />
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-1 border-t bg-muted/40 px-5 py-3 text-sm text-muted-foreground">
              <button type="button" onClick={() => pick('sellers')} className="hover:text-foreground"><strong className="text-foreground tabular-nums">{n(s.totals.sellers)}</strong> sellers ({n(s.totals.sellers_with_listings)} with listings)</button>
              <button type="button" onClick={() => pick('buyers')} className="hover:text-foreground"><strong className="text-foreground tabular-nums">{n(s.totals.buyers)}</strong> paid buyers</button>
              <button type="button" onClick={() => pick('inactive')} className="hover:text-foreground"><strong className="text-foreground tabular-nums">{n(s.totals.inactive)}</strong> not seen in 30+ days</button>
              <span><strong className="text-foreground tabular-nums">{n(s.totals.telegram)}</strong> on Telegram</span>
              <span className="lg:ml-auto"><strong className="text-foreground tabular-nums">{n(s.chats.messages)}</strong> messages in <strong className="text-foreground tabular-nums">{n(s.chats.conversations)}</strong> chats · <strong className="text-foreground tabular-nums">{n(s.chats.new_conversations)}</strong> new chats</span>
            </div>
          </CardContent></Card>

          <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
            <Card><CardContent className="p-5">
              <h2 className="font-bold">New accounts and active people</h2>
              <p className="mb-4 text-xs text-muted-foreground">Per day, {range}. Active = opened the site signed in, or sent a chat message.</p>
              {(() => {
                const ds = lastDays(days)
                const signups = new Map(s.signups.map((r) => [r.day, r.people]))
                const active = new Map(s.activeDaily.map((r) => [r.day, r.people]))
                const act = ds.map((d) => active.get(d) ?? 0)
                return <LineChart days={ds} height={290} series={[
                  { name: 'New accounts', values: ds.map((d) => signups.get(d) ?? 0), summary: `${n(s.totals.new_customers)} total` },
                  // the same person is active on many days, so the days are not added up
                  { name: 'Active people', values: act, summary: `up to ${n(Math.max(0, ...act))} a day` },
                ]} />
              })()}
            </CardContent></Card>
            <Card><CardContent className="space-y-6 p-5">
              <Donut title={`How people signed up (${range})`} centerLabel="new accounts"
                parts={['Google', 'Email', 'Phone'].map((m) => ({ name: m, value: s.methods.find((x) => x.method === m)?.people ?? 0 }))} />
              <div className="border-t" />
              <Donut title="Who they are (all customers)" centerLabel="customers"
                parts={[{ name: 'Sellers', value: s.mix.sellers }, { name: 'Buyers', value: s.mix.buyers }, { name: 'Just browsing', value: s.mix.browsing }]} />
            </CardContent></Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card><CardContent className="p-5">
              <h2 className="font-bold">Where new customers came from</h2>
              <p className="mb-4 text-xs text-muted-foreground">Their first visit, {range}. "Not known": joined before visits were counted, or the app hid the link.</p>
              <RankedBars rows={s.sources.map((r) => ({ name: r.source, value: r.people }))} empty="No new customers in this period." />
            </CardContent></Card>
            <Card><CardContent className="p-5">
              <h2 className="font-bold">Most active in chat</h2>
              <p className="mb-3 text-xs text-muted-foreground">Messages sent, {range}. Tap a name to see the person.</p>
              <ul className="divide-y">
                {s.topChatters.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => setOpen(c.id)} className="grid w-full grid-cols-[1fr_7rem_3.5rem] items-center gap-3 py-2.5 text-left text-sm hover:bg-muted/50">
                      <span className="min-w-0 truncate"><span className="font-semibold">{c.full_name}</span>{c.shop_name && <span className="text-muted-foreground"> · {c.shop_name}</span>}</span>
                      <span className="h-2 overflow-hidden rounded-full" style={{ background: 'var(--chart-grid)' }}><span className="block h-full rounded-full" style={{ width: `${Math.max(4, (c.messages / Math.max(1, s.topChatters[0]?.messages ?? 1)) * 100)}%`, background: 'var(--series-1)' }} /></span>
                      <span className="text-right tabular-nums"><strong>{n(c.messages)}</strong> <span className="text-xs text-muted-foreground">/ {n(c.conversations)}</span></span>
                    </button>
                  </li>
                ))}
                {s.topChatters.length === 0 && <li className="py-6 text-sm text-muted-foreground">No messages in this period.</li>}
              </ul>
              {s.topChatters.length > 0 && <p className="mt-2 text-[11px] text-muted-foreground">messages / chats</p>}
            </CardContent></Card>
          </div>
        </>
      )}

      <Card><CardContent className="space-y-3 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="mr-auto flex flex-wrap gap-1.5">
            {FILTERS.map((f) => (
              <button key={f.value} type="button" aria-pressed={filter === f.value} onClick={() => pick(f.value)}
                className={cn('rounded-full border px-3 py-1.5 text-sm font-medium transition', filter === f.value ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted')}>
                {f.label}
              </button>
            ))}
          </div>
          <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(0) }} className="h-9 rounded-lg border bg-card px-2 text-sm">
            {SORTS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} placeholder="Name, phone, email, shop" className="h-9 w-60 pl-8" />
          </div>
        </div>
        <p className="text-sm text-muted-foreground">{list.data ? `${n(list.data.total)} people` : ' '}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-[11px] font-bold uppercase tracking-wide text-muted-foreground [&_th]:py-2.5 [&_th:first-child]:rounded-l-lg [&_th:last-child]:rounded-r-lg">
              <tr><th className="p-2">Person</th><th className="p-2">Joined</th><th className="p-2">Last seen</th><th className="p-2">Came from</th>
                <th className="p-2 text-right">Chat msgs</th><th className="p-2">Shop</th><th className="p-2 text-right">Orders</th><th className="p-2 text-right">Visits</th><th className="p-2">Badges</th></tr>
            </thead>
            <tbody className="divide-y">
              {list.data?.content.map((p) => (
                <tr key={p.id} className="cursor-pointer align-top hover:bg-muted/50" onClick={() => setOpen(p.id)}>
                  <td className="p-2"><div className="flex items-center gap-2.5"><Avatar p={p} size="size-9" /><div className="min-w-0"><span className="font-semibold">{p.full_name}</span>{!p.enabled && <span className="ml-1 text-xs font-bold text-destructive">blocked</span>}
                    <span className="block text-xs text-muted-foreground">{[p.phone, p.email].filter(Boolean).join(' · ')}</span></div></div></td>
                  <td className="whitespace-nowrap p-2">{date(p.created_at)}</td>
                  <td className="whitespace-nowrap p-2">{ago(p.last_seen)}</td>
                  <td className="p-2">{p.first_source ?? <span className="text-muted-foreground">–</span>}{p.invited_by && <span className="block text-xs text-primary">invited by {p.invited_by}</span>}</td>
                  <td className="p-2 text-right tabular-nums"><strong>{n(p.messages_in_period)}</strong><span className="block text-xs text-muted-foreground">{n(p.messages)} all time</span></td>
                  <td className="p-2">{p.shop_name ? <><span className="font-medium">{p.shop_name}</span><span className="block text-xs text-muted-foreground">{p.shop_status?.toLowerCase()} · {n(p.listings)} listings</span></> : <span className="text-muted-foreground">–</span>}</td>
                  <td className="p-2 text-right tabular-nums">{n(p.orders)}{p.paid_orders > 0 && <span className="block text-xs text-muted-foreground">{n(p.paid_orders)} paid</span>}</td>
                  <td className="p-2 text-right tabular-nums">{n(p.visits)}</td>
                  <td className="p-2"><Badges p={p} /></td>
                </tr>
              ))}
              {list.data?.content.length === 0 && <tr><td colSpan={9} className="p-6 text-center text-muted-foreground">No one matches.</td></tr>}
            </tbody>
          </table>
          {list.isLoading && <Skeleton className="h-40" />}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button variant="outline" size="sm" disabled={!list.data || (page + 1) * 50 >= list.data.total} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      </CardContent></Card>

      <PersonSheet id={open} onClose={() => setOpen(null)} />
    </>
  )
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase()

/** One headline number; tap it to show those people in the list below. */
function Kpi({ label, value, note, share, onClick, active }: { label: string; value: number; note: string; share?: string; onClick: () => void; active: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cn('relative px-5 py-4 text-left transition hover:bg-muted/40', active && 'bg-primary/[0.04]')}>
      {active && <span className="absolute inset-x-0 top-0 h-0.5 bg-primary" aria-hidden />}
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 flex items-baseline gap-2">
        <span className="text-3xl font-bold tracking-tight tabular-nums">{n(value)}</span>
        {share && <span className="text-xs font-medium tabular-nums text-muted-foreground">{share} of all</span>}
      </p>
      <p className="text-xs text-muted-foreground">{note}</p>
    </button>
  )
}

function Mini({ icon: Icon, label, value }: { icon?: typeof Users; label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-muted/70 p-3">
      {Icon && <Icon className="mx-auto size-4 text-primary" />}
      <p className="mt-1 text-2xl font-extrabold tabular-nums">{n(value)}</p>
      <p className="text-[11px] text-muted-foreground">{label}</p>
    </div>
  )
}

/** The profile picture (a live camera photo for new sellers), or initials. */
function Avatar({ p, size, link }: { p: PersonRow; size: string; link?: boolean }) {
  if (!p.avatar_key) return <span className={cn('grid shrink-0 place-items-center rounded-full bg-muted text-xs font-bold text-muted-foreground', size)}>{initials(p.full_name)}</span>
  const img = <img src={`/api/media/${p.avatar_key}`} alt="" className={cn('shrink-0 rounded-full object-cover', size, p.avatar_live_at && 'ring-2 ring-success')} />
  return link ? <a href={`/api/media/${p.avatar_key}`} target="_blank" rel="noreferrer" title="Open full size">{img}</a> : img
}

function Badges({ p }: { p: PersonRow }) {
  const items = [
    p.avatar_live_at && 'Live photo ✓',
    p.google && 'Google',
    p.email_verified && 'Email ✓',
    p.phone_verified && 'Phone ✓',
    p.telegram && 'Telegram',
    p.pro && 'Skills',
    p.cv && 'CV',
    p.invited > 0 && `Invited ${p.invited}`,
  ].filter(Boolean) as string[]
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((b) => <span key={b} className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold">{b}</span>)}
    </div>
  )
}

/** One person: contacts, numbers, and lists of their chats (no text), visits, sign-ins, orders, listings and invites. */
function PersonSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const q = useQuery({ queryKey: ['admin-person', id], queryFn: () => adminApi.person(id!), enabled: !!id })
  const d = q.data
  const p = d?.person
  return (
    <Sheet open={!!id} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-xl">
        <SheetHeader className="border-b p-5">
          <div className="flex items-center gap-4">
            {p && <Avatar p={p} size="size-20" link />}
            <div className="min-w-0">
              <SheetTitle>{p?.full_name ?? 'Customer'}</SheetTitle>
              {p?.avatar_live_at && <p className="text-xs font-semibold text-success">Live camera photo, taken {date(p.avatar_live_at)}</p>}
            </div>
          </div>
          {p && (
            <div className="space-y-1 text-sm text-muted-foreground">
              <p>{[p.phone, p.email].filter(Boolean).join(' · ')}</p>
              <p>Joined {date(p.created_at)} · last seen {ago(p.last_seen)}{p.first_source && ` · came from ${p.first_source}`}{p.invited_by && ` · invited by ${p.invited_by}`}</p>
              <Badges p={p} />
            </div>
          )}
        </SheetHeader>
        {!d ? <Skeleton className="m-5 h-64" /> : (
          <div className="space-y-5 p-5">
            <div className="grid grid-cols-4 gap-2 text-center">
              <Mini label="Visits" value={d.person.visits} />
              <Mini label="Messages" value={d.person.messages} />
              <Mini label="Orders" value={d.person.orders} />
              <Mini label="Saved items" value={d.person.favourites} />
            </div>

            {p?.shop_name && (
              <Section icon={Store} title={`Shop: ${p.shop_name}`} note={`${p.shop_status?.toLowerCase()} · ${n(p.listings)} listings shown`}>
                {d.listings.length === 0 ? <Empty>No listings.</Empty> : d.listings.map((l) => (
                  <Row key={l.slug} left={<a className="font-medium hover:underline" href={`/product/${l.slug}`} target="_blank" rel="noreferrer">{l.name}</a>} right={`ETB ${n(l.price)}${l.active ? '' : ' · hidden'}`} />
                ))}
              </Section>
            )}

            <Section icon={MessageCircle} title="Chats" note="Who they talked with and how much. Message text is private.">
              {d.conversations.length === 0 ? <Empty>No chats.</Empty> : d.conversations.map((c) => (
                <Row key={c.id}
                  left={<><span className="font-medium">{c.other_party}</span> <span className="text-xs text-muted-foreground">({c.my_side === 'buyer' ? 'as buyer' : 'as seller'}{c.product ? ` · ${c.product}` : ''}{c.blocked ? ' · blocked' : ''})</span></>}
                  right={`${n(c.my_messages)} of ${n(c.messages)} msgs · ${ago(c.last_message_at)}`} />
              ))}
            </Section>

            <Section icon={Send} title="Visits" note="Latest 20">
              {d.visits.length === 0 ? <Empty>No visits counted yet.</Empty> : d.visits.map((v) => (
                <Row key={v.id} left={<><span className="font-medium">{when(v.started_at)}</span> <span className="text-xs text-muted-foreground">{v.source}{v.campaign ? ` · ${v.campaign}` : ''} · {v.device} {v.os}</span></>}
                  right={`${n(v.pages)} pages · ${[v.city, v.country].filter(Boolean).join(', ') || '–'} · ${v.ip ?? ''}`} />
              ))}
            </Section>

            <Section icon={BadgeCheck} title="Sign-ins" note="Latest 20">
              {d.logins.length === 0 ? <Empty>No sign-ins recorded.</Empty> : d.logins.map((l, i) => (
                <Row key={i} left={<><span className={cn('font-medium', !l.success && 'text-destructive')}>{when(l.created_at)}</span> <span className="text-xs text-muted-foreground">{l.success ? 'signed in' : `failed: ${l.reason ?? ''}`}</span></>}
                  right={`${l.device ?? ''} · ${l.ip ?? ''}`} />
              ))}
            </Section>

            <Section title="Orders">
              {d.orders.length === 0 ? <Empty>No orders.</Empty> : d.orders.map((o) => (
                <Row key={o.order_number} left={<a className="font-medium hover:underline" href={`/admin/orders/${o.order_number}`}>{o.order_number}</a>} right={`${o.status.toLowerCase()} · ${o.currency} ${n(o.total)} · ${date(o.created_at)}`} />
              ))}
            </Section>

            <Section title={`Invited (${n(d.invited.length)})`}>
              {d.invited.length === 0 ? <Empty>No one yet.</Empty> : d.invited.map((r, i) => (
                <Row key={i} left={<span className="font-medium">{r.full_name}</span>} right={`${r.source ?? '–'} · ${date(r.created_at)}`} />
              ))}
            </Section>

            <p className="text-xs text-muted-foreground">Jobs: {n(d.jobs.applications)} applications sent · {n(d.jobs.posts)} job posts.</p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

function Section({ title, note, icon: Icon, children }: { title: string; note?: string; icon?: typeof Store; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="flex items-center gap-2 font-bold">{Icon && <Icon className="size-4 text-primary" />}{title}</h3>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
      <div className="mt-2 divide-y rounded-xl border">{children}</div>
    </section>
  )
}

function Row({ left, right }: { left: React.ReactNode; right: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-3 py-2 text-sm">
      <span className="min-w-0">{left}</span>
      <span className="text-xs text-muted-foreground">{right}</span>
    </div>
  )
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-3 py-3 text-sm text-muted-foreground">{children}</p>
}
