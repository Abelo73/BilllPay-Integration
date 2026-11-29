import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ChevronLeft, MapPin, QrCode, Store, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'

import { ProductCard } from '@/components/product-card'
import { SocialLinksBar } from '@/components/social-links-bar'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { QrShare } from '@/components/qr-share'
import { VerifiedBadge } from '@/components/verified-badge'
import { useSeo } from '@/lib/seo'
import { api, ApiError } from '@/lib/api'
import { useT } from '@/lib/i18n'
import { NotFoundPage } from './not-found'
import { ShopPageSkeleton } from '@/components/skeletons'

const SIZE = 24

/** /shops/:slug: one seller's page with their products. Only approved shops are found. */
export function ShopPublicPage() {
  const t = useT()
  const { slug = '' } = useParams()
  const [page, setPage] = useState(0)
  const shop = useQuery({ queryKey: ['shop', slug], queryFn: () => api.shop(slug), retry: false })
  const [qrOpen, setQrOpen] = useState(false)
  const products = useQuery({
    queryKey: ['products', 'shop', slug, page],
    queryFn: () => api.products({ shop: slug, page, size: SIZE }),
    enabled: !!shop.data,
    placeholderData: keepPreviousData,
  })

  if (shop.error instanceof ApiError && shop.error.status === 404) return <NotFoundPage />
  const s = shop.data
  useSeo(s ? {
    title: `${s.name}${s.area ? ` · ${s.area}` : ''}`,
    description: `${s.name} on Sodo Gebeya${s.area ? `, ${s.area}, Wolaita Sodo` : ', Wolaita Sodo'}. ${s.productCount} items.${s.description ? ' ' + s.description.replace(/\s+/g, ' ').slice(0, 110) : ''}`,
    image: s.coverUrl ?? s.logoUrl,
  } : shop.error ? { noindex: true } : null, `/shops/${slug}`)
  const since = s ? new Date(s.memberSince).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : ''

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <Button asChild variant="ghost" size="sm" className="-ml-2 mb-4">
        <Link to="/shop"><ChevronLeft /> {t('All products')}</Link>
      </Button>
      {!s ? (
        <ShopPageSkeleton />
      ) : (
        <div className="overflow-hidden rounded-3xl border bg-card">
          {s.coverUrl ? (
            <img src={s.coverUrl} alt="" className="h-36 w-full object-cover sm:h-56" />
          ) : (
            <div className="h-20 bg-primary/10 sm:h-28" aria-hidden />
          )}
          {(s.photos?.length ?? 0) > 0 && (
            <div className="grid grid-cols-3 gap-2 px-5 pt-5 sm:grid-cols-6 sm:px-6" aria-label={t('Shop photos')}>
              {s.photos!.map((url, i) => (
                <img key={url} src={url} alt={`${s.name} ${i + 1}`} loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />
              ))}
            </div>
          )}
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:p-6">
            {s.logoUrl ? (
              <img src={s.logoUrl} alt="" className="-mt-14 size-24 rounded-2xl border-4 border-card object-cover sm:-mt-20" />
            ) : (
              <span className="-mt-14 grid size-24 place-items-center rounded-2xl border-4 border-card bg-primary text-2xl font-extrabold text-primary-foreground sm:-mt-20">
                {s.name.trim().slice(0, 2).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1 space-y-1">
              <h1 className="flex flex-wrap items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {s.name} {s.verified && <VerifiedBadge className="text-xs" />}
                {s.pro && <span className="rounded-full bg-market px-2 py-0.5 text-xs font-bold text-[#13201A]">{t('Pro shop')}</span>}
              </h1>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  {s.kind === 'SHOP' ? <Store className="size-4" /> : <UserRound className="size-4" />}
                  {s.kind === 'SHOP' ? t('A shop') : t('Individual seller')}
                </span>
                {s.area && <span className="flex items-center gap-1"><MapPin className="size-4" /> {t('{area}, Wolaita Sodo', { area: s.area })}</span>}
                <span>{t('On Sodo Gebeya since {date}', { date: since })}</span>
              </p>
            </div>
            {/* Customers can share a shop they like: its QR opens this page with all its products */}
            <Button variant="outline" className="shrink-0 rounded-full" onClick={() => setQrOpen(true)}>
              <QrCode className="size-4" /> {t('QR code')}
            </Button>
          </div>
          <Dialog open={qrOpen} onOpenChange={setQrOpen}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
              <DialogHeader><DialogTitle>{t('{name}: QR code', { name: s.name })}</DialogTitle></DialogHeader>
              <QrShare
                url={`${window.location.origin}/shops/${encodeURIComponent(s.slug ?? slug)}?ref=qr`}
                title={s.name}
                subtitle={t('Scan to see all our products')}
                amharic="ሁሉንም ምርቶቻችንን ለማየት ስካን ያድርጉ"
                fileName={s.slug ?? slug}
              />
            </DialogContent>
          </Dialog>
          {s.description && <p className="max-w-3xl whitespace-pre-line px-5 pb-6 text-sm text-pretty sm:px-6">{s.description}</p>}
          {s.socials && (s.socials.instagram || s.socials.facebook || s.socials.telegram) && (
            <div className="space-y-2 px-5 pb-6 sm:px-6">
              <div className="flex flex-wrap gap-2">
                {s.socials.instagram && (
                  <a href={`https://instagram.com/${s.socials.instagram}`} target="_blank" rel="noopener noreferrer nofollow" className="rounded-full border px-3 py-1.5 text-sm font-semibold hover:bg-accent">
                    Instagram · @{s.socials.instagram}
                  </a>
                )}
                {s.socials.facebook && (
                  <a href={`https://facebook.com/${s.socials.facebook}`} target="_blank" rel="noopener noreferrer nofollow" className="rounded-full border px-3 py-1.5 text-sm font-semibold hover:bg-accent">
                    Facebook · {s.socials.facebook}
                  </a>
                )}
                {s.socials.telegram && (
                  <a href={`https://t.me/${s.socials.telegram}`} target="_blank" rel="noopener noreferrer nofollow" className="rounded-full border px-3 py-1.5 text-sm font-semibold hover:bg-accent">
                    Telegram · @{s.socials.telegram}
                  </a>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{t('Pay and order inside Sodo Gebeya. Never send money to a social account.')}</p>
            </div>
          )}
        </div>
      )}

      <h2 className="mb-4 mt-8 text-lg font-bold">
        {t('Products')} {s && <span className="font-normal text-muted-foreground">· {s.productCount}</span>}
      </h2>
      {products.data?.content.length === 0 && <p className="text-sm text-muted-foreground">{t('No products in the store right now.')}</p>}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {products.data?.content.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
      {products.data && products.data.totalPages > 1 && (
        <div className="mt-6 flex justify-center gap-2">
          <Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>{t('Previous')}</Button>
          <Button variant="outline" disabled={page + 1 >= products.data.totalPages} onClick={() => setPage(page + 1)}>{t('Next')}</Button>
        </div>
      )}
      <SocialLinksBar variant="inline" />
    </div>
  )
}
