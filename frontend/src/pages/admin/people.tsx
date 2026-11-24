import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { BadgeCheck, MessageCircle, Search, Send, Store } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { adminApi, type PersonRow } from '@/lib/admin-api'
import { cn } from '@/lib/utils'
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

      {!s ? <Skeleton className="h-64 rounded-2xl" /> : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            <Tile label="Customers" value={s.totals.customers} hint="all accounts" onClick={() => pick('all')} active={filter === 'all'} />
            <Tile label="New" value={s.totals.new_customers} hint={`joined ${range}`} onClick={() => pick('new')} active={filter === 'new'} />
            <Tile label="Active" value={s.totals.active} hint={`seen ${range}`} onClick={() => pick('active')} active={filter === 'active'} />
            <Tile label="Chatting" value={s.totals.chatting} hint={`sent messages ${range}`} onClick={() => pick('chatting')} active={filter === 'chatting'} />
            <Tile label="Sellers" value={s.totals.sellers} hint={`${n(s.totals.sellers_with_listings)} with listings`} onClick={() => pick('sellers')} active={filter === 'sellers'} />
            <Tile label="Buyers" value={s.totals.buyers} hint="paid an order" onClick={() => pick('buyers')} active={filter === 'buyers'} />
            <Tile label="Not seen" value={s.totals.inactive} hint="30+ days" onClick={() => pick('inactive')} active={filter === 'inactive'} />
            <Tile label="On Telegram" value={s.totals.telegram} hint="linked for updates" />
          </div>

          <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <Card><CardContent className="p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-bold">New accounts per day</h2>
                <div className="flex flex-wrap gap-2">
                  {s.methods.map((m) => <span key={m.method} className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">{m.method} <span className="tabular-nums text-muted-foreground">{n(m.people)}</span></span>)}
                </div>
              </div>
              <Signups rows={s.signups} />
            </CardContent></Card>
            <Card><CardContent className="p-5">
              <h2 className="flex items-center gap-2 font-bold"><MessageCircle className="size-5 text-primary" /> Chats {range}</h2>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <Mini label="Messages" value={s.chats.messages} />
                <Mini label="Chats used" value={s.chats.conversations} />
                <Mini label="New chats" value={s.chats.new_conversations} />
              </div>
              <h3 className="mt-4 text-xs font-bold uppercase tracking-wide text-muted-foreground">Most active in chat</h3>
              <ul className="mt-2 space-y-1">
                {s.topChatters.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => setOpen(c.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted">
                      <span className="min-w-0 flex-1 truncate"><strong>{c.full_name}</strong>{c.shop_name && <span className="text-muted-foreground"> · {c.shop_name}</span>}</span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">{n(c.messages)} msgs · {n(c.conversations)} chats</span>
                    </button>
                  </li>
                ))}
                {s.topChatters.length === 0 && <li className="text-sm text-muted-foreground">No messages in this period.</li>}
              </ul>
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
            <thead className="text-left text-xs text-muted-foreground">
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

function Tile({ label, value, hint, onClick, active }: { label: string; value: number; hint?: string; onClick?: () => void; active?: boolean }) {
  const body = (
    <>
      <p className="text-2xl font-extrabold tabular-nums">{n(value)}</p>
      <p className="text-xs font-semibold">{label}</p>
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </>
  )
  return onClick ? (
    <button type="button" onClick={onClick} className={cn('rounded-xl border bg-card p-4 text-left transition hover:border-primary/50', active && 'border-primary ring-1 ring-primary')}>{body}</button>
  ) : <div className="rounded-xl border bg-card p-4">{body}</div>
}

function Mini({ label, value }: { label: string; value: number }) {
  return <div className="rounded-xl bg-muted p-3"><p className="text-xl font-extrabold tabular-nums">{n(value)}</p><p className="text-[11px] text-muted-foreground">{label}</p></div>
}

/** The profile picture (a live camera photo for new sellers), or initials. */
function Avatar({ p, size, link }: { p: PersonRow; size: string; link?: boolean }) {
  const initials = p.full_name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  if (!p.avatar_key) return <span className={cn('grid shrink-0 place-items-center rounded-full bg-muted text-xs font-bold text-muted-foreground', size)}>{initials}</span>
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

/** New accounts per day, one bar each, number on hover. */
function Signups({ rows }: { rows: { day: string; people: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.people))
  if (rows.length === 0) return <p className="py-10 text-center text-sm text-muted-foreground">No new accounts in this period.</p>
  const label = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString([], { month: 'short', day: 'numeric' })
  const every = Math.ceil(rows.length / 10)
  return (
    <div className="mt-4">
      <div className="flex h-36 items-end gap-[2px] border-b">
        {rows.map((r) => (
          <div key={r.day} className="group relative flex h-full flex-1 items-end">
            <div className="w-full rounded-t-[4px] bg-primary group-hover:bg-primary/80" style={{ height: `${Math.max(3, (r.people / max) * 100)}%` }} />
            <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg border bg-popover px-2.5 py-1.5 text-xs shadow-md group-hover:block">
              <strong>{label(r.day)}</strong>: {n(r.people)} new
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-[2px] text-[10px] text-muted-foreground">
        {rows.map((r, i) => <span key={r.day} className="flex-1 truncate text-center">{i % every === 0 ? label(r.day) : ''}</span>)}
      </div>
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
