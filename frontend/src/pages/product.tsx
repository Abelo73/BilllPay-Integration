import { FadeImage } from '@/components/fade-image'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Lock, MapPin, Minus, Plus, RotateCcw, Store, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'

import { ChatWithSeller } from '@/components/chat-with-seller'
import { PricePer, pricePerText } from '@/components/price-per'
import { ContactSeller, SafetyTips } from '@/components/contact-seller'
import { ProductVisual } from '@/components/product-visual'
import { ReportListing } from '@/components/report-listing'
import { HeartButton } from '@/components/heart-button'
import { ShareButton } from '@/components/share-button'
import { SocialLinksBar } from '@/components/social-links-bar'
import { ReviewsSection } from '@/components/reviews'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { VerifiedBadge } from '@/components/verified-badge'
import { useSeo } from '@/lib/seo'
import { api, ApiError, CONDITION_LABEL } from '@/lib/api'
import { useFeatures } from '@/lib/features'
import { formatETB } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { brandOf, recordInterest } from '@/lib/interests'
import { MAX_QTY, useCart } from '@/store/cart'
import { NotFoundPage } from './not-found'
import { ProductPageSkeleton } from '@/components/skeletons'
import { ProductDistance } from '@/components/near-distance'

/** Main photo with clickable thumbnails; falls back to the category illustration when there are no photos. */
function Gallery({ name, categorySlug, images }: { name: string; categorySlug: string; images: { url: string; thumbUrl: string }[] }) {
  const t = useT()
  const [active, setActive] = useState(0)
  if (images.length === 0) {
    return <ProductVisual categorySlug={categorySlug} name={name} className="aspect-square w-full rounded-3xl" iconClassName="size-32" />
  }
  return (
    <div className="space-y-3">
      <FadeImage key={images[active].url} src={images[active].url} alt={name} loading="eager" className="aspect-square w-full rounded-3xl object-cover ring-1 ring-border" />
      {images.length > 1 && (
        <div className="flex gap-3">
          {images.map((img, i) => (
            <button
              key={img.url}
              type="button"
              aria-label={t('Photo {n}', { n: i + 1 })}
              onClick={() => setActive(i)}
              className={`overflow-hidden rounded-xl ring-2 transition ${i === active ? 'ring-brand' : 'ring-transparent opacity-70 hover:opacity-100'}`}
            >
              <img src={img.thumbUrl} alt="" className="size-20 object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function ProductPage() {
  const t = useT()
  const features = useFeatures()
  const { slug = '' } = useParams()
  const [qty, setQty] = useState(1)
  const add = useCart((s) => s.add)
  const { data: p, isLoading, error } = useQuery({ queryKey: ['product', slug], queryFn: () => api.product(slug) })
  useSeo(p ? {
    title: `${p.name} · ${formatETB(p.price)}${pricePerText(p.pricePer)}`,
    description: [formatETB(p.price) + pricePerText(p.pricePer), p.categoryName, p.area ? `${p.area}, Wolaita Sodo` : 'Wolaita Sodo', p.seller ? `Sold by ${p.seller.name}` : null]
      .filter(Boolean).join(' · ') + (p.description ? `. ${p.description.replace(/\s+/g, ' ').slice(0, 110)}` : ''),
    image: p.images?.[0]?.url ?? p.imageUrl,
  } : error ? { noindex: true } : null, `/product/${slug}`)

  // "For you" on the home page: this visitor looked at this kind of listing (kept on this device only)
  useEffect(() => {
    if (p) recordInterest({ kind: 'view', category: p.categorySlug, categoryName: p.categoryName, brand: brandOf(p.specs), productSlug: p.slug })
  }, [p])

  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 mb-6">
        <Link to="/shop">
          <ChevronLeft /> {t('Back to shop')}
        </Link>
      </Button>
      {isLoading || !p ? (
        <ProductPageSkeleton />
      ) : (
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
          <Gallery key={p.slug} name={p.name} categorySlug={p.categorySlug} images={p.images ?? []} />
          <div className="flex flex-col gap-6">
            <div className="space-y-3">
              <Link to={`/shop?category=${p.categorySlug}`} className="text-sm font-medium text-brand hover:underline">
                {p.categoryName}
              </Link>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{p.name}</h1>
              <p className="text-2xl font-semibold">{p.askPrice ? t('Ask for price') : <>{formatETB(p.price)}<PricePer per={p.pricePer} className="text-base font-semibold text-muted-foreground" /></>}</p>
              <div className="flex flex-wrap gap-2">
                <HeartButton productId={p.id} withLabel product={{ ...p, brand: brandOf(p.specs) }} />
                <ShareButton slug={p.slug} title={`${p.name} · ${formatETB(p.price)}${pricePerText(p.pricePer)}`} />
              </div>
              {p.available > 0 ? (
                <Badge variant="secondary" className={p.lowStock ? 'bg-warning/90 text-foreground' : ''}>
                  {p.lowStock ? t('Only {n} left', { n: p.available }) : t('In stock')}
                </Badge>
              ) : (
                <Badge variant="destructive">{t('Sold out')}</Badge>
              )}
              {(p.condition || p.negotiable || p.area) && (
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  {p.condition && <span className="font-semibold text-foreground">{t(CONDITION_LABEL[p.condition])}</span>}
                  {p.negotiable && <span>{t('Price negotiable')}</span>}
                  {p.area && <span className="flex items-center gap-1"><MapPin className="size-3.5" /> {p.area}</span>}
                </p>
              )}
            </div>
            <ProductDistance lat={p.lat} lng={p.lng} area={p.area} sellerName={p.seller?.name} />
            {!!p.specs?.length && (
              <section aria-labelledby="details-title" className="overflow-hidden rounded-2xl border">
                <h2 id="details-title" className="border-b bg-muted/50 px-4 py-2.5 text-sm font-bold">{t('Details')}</h2>
                <dl className="divide-y text-sm">
                  {p.specs.map((s) => (
                    <div key={s.key} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 px-4 py-2.5">
                      <dt className="text-muted-foreground">{s.label}</dt>
                      <dd className="font-medium">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            <p className="text-muted-foreground text-pretty">{p.description}</p>

            {p.seller ? (
              <Link to={`/shops/${p.seller.slug}`} className="flex items-center gap-3 rounded-2xl border bg-card p-4 transition hover:border-primary/40">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Store className="size-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-muted-foreground">{t('Sold by')}</span>
                  <span className="flex items-center gap-1.5 text-sm font-bold">
                    <span className="truncate">{p.seller.name}</span>
                    {p.seller.verified && <VerifiedBadge />}
                  </span>
                  {p.seller.area && (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3" /> {p.seller.area}</span>
                  )}
                </span>
                <span className="flex items-center text-sm font-semibold text-primary">{t('Visit shop')} <ChevronRight className="size-4" /></span>
              </Link>
            ) : (
              <p className="text-xs text-muted-foreground">{t('Sold and delivered by Sodo Gebeya')}</p>
            )}

            {!features.payments ? (
              <div className="space-y-3">
                <ContactSeller productId={p.id} slug={p.slug} />
                {p.seller && <ChatWithSeller productId={p.id} slug={p.slug} className="h-12 w-full text-base" />}
                <SafetyTips />
              </div>
            ) : (
            <>
            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-lg border">
                <Button variant="ghost" size="icon" aria-label={t('Decrease')} onClick={() => setQty((q) => Math.max(1, q - 1))}>
                  <Minus />
                </Button>
                <span className="w-10 text-center tabular-nums">{qty}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('Increase')}
                  onClick={() => setQty((q) => Math.min(Math.min(MAX_QTY, p.available), q + 1))}
                >
                  <Plus />
                </Button>
              </div>
              <Button size="lg" className="h-10 flex-1" disabled={p.available <= 0} onClick={() => add(p, qty)}>
                {t('Add to cart')}
              </Button>
            </div>
            {p.seller && <ChatWithSeller productId={p.id} slug={p.slug} className="-mt-3 w-full" />}

            <ul className="space-y-3 rounded-2xl border bg-muted/30 p-5 text-sm">
              <li className="flex items-center gap-3"><Lock className="size-4 text-brand" /> {t('Secure payment with BillPay Wallet, Bank or Card')}</li>
              <li className="flex items-center gap-3"><Truck className="size-4 text-brand" /> {t('Delivery in Wolaita Sodo')}</li>
              <li className="flex items-center gap-3"><RotateCcw className="size-4 text-brand" /> {t('Refunds back to your BillPay method')}</li>
            </ul>
            </>
            )}
            {p.seller && <ReportListing productId={p.id} slug={p.slug} />}
            <SocialLinksBar variant="inline" />
          </div>
        </div>
      )}
      {p && (
        <div className="mt-12 max-w-3xl">
          <ReviewsSection productId={p.id} title={t('Reviews from buyers')} />
        </div>
      )}
    </div>
  )
}
