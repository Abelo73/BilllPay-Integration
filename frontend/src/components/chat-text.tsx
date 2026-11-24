import { useQuery } from '@tanstack/react-query'
import { ExternalLink, Store } from 'lucide-react'
import { Fragment } from 'react'
import { Link } from 'react-router'

import { FadeImage } from '@/components/fade-image'
import { api } from '@/lib/api'
import { formatETB } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'

/** Links people type in a chat: with or without https://, and our own address. */
const URL_RE = /((?:https?:\/\/|www\.)[^\s<]+|sodogebeya\.blinkethio\.com[^\s<]*)/gi
const OWN_HOSTS = new Set(['sodogebeya.blinkethio.com', 'www.sodogebeya.blinkethio.com'])

type Piece = { text: string } | { url: URL; raw: string; own: boolean }

/** Splits a message into text and links; trailing punctuation ("see this.") stays text. */
export function splitLinks(body: string): Piece[] {
  const out: Piece[] = []
  let last = 0
  for (const m of body.matchAll(URL_RE)) {
    let raw = m[0]
    const trail = raw.match(/[.,;:!?)\]}'"»]+$/)?.[0] ?? ''
    raw = raw.slice(0, raw.length - trail.length)
    const start = m.index ?? 0
    try {
      const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
      if (start > last) out.push({ text: body.slice(last, start) })
      const own = OWN_HOSTS.has(url.hostname.toLowerCase()) || url.host === window.location.host
      out.push({ url, raw, own })
      last = start + raw.length
    } catch {
      // not a real address: leave it as text
    }
  }
  if (last < body.length) out.push({ text: body.slice(last) })
  return out
}

/**
 * A chat message with working links. Sodo Gebeya links open inside the site (a product or shop also gets a small
 * preview card); other links open in a new tab after a short warning, because links are a common way to cheat people.
 */
export function ChatText({ body, mine }: { body: string; mine: boolean }) {
  const t = useT()
  const pieces = splitLinks(body)
  const firstOwn = pieces.find((p): p is Extract<Piece, { url: URL }> => 'url' in p && p.own)
  const linkCls = cn('break-all font-semibold underline underline-offset-2', mine ? 'text-primary-foreground decoration-primary-foreground/60' : 'text-primary')
  return (
    <>
      <p className="whitespace-pre-wrap break-words">
        {pieces.map((p, i) => {
          if ('text' in p) return <Fragment key={i}>{p.text}</Fragment>
          if (p.own) {
            return <Link key={i} to={p.url.pathname + p.url.search + p.url.hash} className={linkCls}>{p.raw}</Link>
          }
          return (
            <a key={i} href={p.url.href} target="_blank" rel="noopener noreferrer nofollow" className={cn(linkCls, 'inline-flex items-baseline gap-0.5')}
              onClick={(e) => {
                if (!window.confirm(t('This link opens outside Sodo Gebeya: {host}. Never enter your password or pay there. Open it?', { host: p.url.hostname }))) e.preventDefault()
              }}>
              {p.raw}<ExternalLink className="size-3 shrink-0 self-center" />
            </a>
          )
        })}
      </p>
      {firstOwn && <OwnLinkPreview url={firstOwn.url} mine={mine} />}
    </>
  )
}

/** A small card for a shared product or shop link: photo, name and price (or area). */
function OwnLinkPreview({ url, mine }: { url: URL; mine: boolean }) {
  const t = useT()
  const [, kind, slug] = url.pathname.split('/')
  const isProduct = kind === 'product' && !!slug
  const isShop = kind === 'shops' && !!slug
  const product = useQuery({ queryKey: ['product', slug], queryFn: () => api.product(slug), enabled: isProduct, staleTime: 5 * 60_000, retry: false })
  const shop = useQuery({ queryKey: ['shop', slug], queryFn: () => api.shop(slug), enabled: isShop, staleTime: 5 * 60_000, retry: false })
  const box = cn('mt-2 flex items-center gap-3 overflow-hidden rounded-xl border p-2 text-left transition hover:brightness-95', mine ? 'border-white/25 bg-white/10' : 'bg-muted/60')
  if (isProduct && product.data) {
    const p = product.data
    return (
      <Link to={`/product/${p.slug}`} className={box}>
        {p.imageUrl ? <FadeImage src={p.imageUrl} alt="" className="size-14 shrink-0 rounded-lg object-cover" /> : <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-background/60"><Store className="size-6" /></span>}
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{p.name}</span>
          <span className="block text-sm font-bold">{formatETB(p.price)}</span>
          <span className={cn('block text-xs', mine ? 'text-primary-foreground/75' : 'text-muted-foreground')}>{t('Open on Sodo Gebeya')}</span>
        </span>
      </Link>
    )
  }
  if (isShop && shop.data) {
    const s = shop.data
    return (
      <Link to={`/shops/${s.slug}`} className={box}>
        {s.logoUrl ? <FadeImage src={s.logoUrl} alt="" className="size-14 shrink-0 rounded-lg object-cover" /> : <span className="grid size-14 shrink-0 place-items-center rounded-lg bg-background/60"><Store className="size-6" /></span>}
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{s.name}</span>
          {s.area && <span className={cn('block text-xs', mine ? 'text-primary-foreground/75' : 'text-muted-foreground')}>{s.area}</span>}
          <span className={cn('block text-xs', mine ? 'text-primary-foreground/75' : 'text-muted-foreground')}>{t('See the shop')}</span>
        </span>
      </Link>
    )
  }
  return null
}
