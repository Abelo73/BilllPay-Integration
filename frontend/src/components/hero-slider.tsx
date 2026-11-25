import { useQuery } from '@tanstack/react-query'
import { BadgeCheck, BriefcaseBusiness, ChevronLeft, GraduationCap, Languages, Laptop, ChevronRight, MapPin, MessageCircle, ShoppingCart, Store, Wrench, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { LogoSymbol } from '@/components/logo'
import { useNavigate } from 'react-router'

import { useFeatures } from '@/lib/features'
import { useT } from '@/lib/i18n'
import { promoApi } from '@/lib/promo-api'
import { cn } from '@/lib/utils'

const SECONDS_PER_SLIDE = 6

type Slide = { id: string; title: string; subtitle: string | null; image: string | null; to: string | null; explainer?: Explainer; ad?: Ad }

/**
 * A photo advert: the picture fills the slide, positioned so its important part stays in view on the phone (5:4) and
 * desktop (4:3) panels. `caption` adds a title and button over a soft dark fade; without it (the picture already has
 * its own words) there is only a small button in the corner.
 */
type Ad = { src: string; srcPhone: string; position: string; alt: string; cta: string; caption?: { title: string; text: string } }
const ADS: Slide[] = [
  { id: 'ad-shop-local', title: '', subtitle: null, image: null, to: '/shop', ad: {
    src: '/brand/promo-shop-local.jpg', srcPhone: '/brand/promo-shop-local-900.jpg', position: 'left center', cta: 'Shop now',
    alt: 'Shop Local. Grow Together. Sodo Gebeya, Wolaita Sodo online marketplace' } },
  { id: 'ad-on-your-phone', title: '', subtitle: null, image: null, to: '/shop', ad: {
    src: '/brand/promo-phone.jpg', srcPhone: '/brand/promo-phone-900.jpg', position: '60% 35%', cta: 'Start shopping',
    alt: 'A woman in Wolaita Gifaata clothing showing Sodo Gebeya on her phone at the market',
    caption: { title: 'Sodo Gebeya, on your phone', text: 'The whole market of Wolaita Sodo in your pocket. Free, no app to download.' } } },
]

/**
 * The website explained in five slides (what, why, how to buy, how to sell, work), drawn in the brand colours, no
 * photos. Banners staff add in Admin (Banners) come after them.
 */
type Explainer = {
  tone: 'red' | 'ink' | 'cloth'
  kicker: string
  /** shows a "NEW" chip before the kicker */
  isNew?: boolean
  title: string
  items?: { icon: LucideIcon; label: string }[]
  steps?: string[]
  cta: string
}
const EXPLAINERS: (Slide & { explainer: Explainer; jobsOnly?: boolean })[] = [
  { id: 'new-work-from-home', title: '', subtitle: null, image: null, to: '/work/remote', explainer: {
    tone: 'ink', isNew: true, kicker: 'Work from home', title: 'Earn online from Sodo, with real websites', cta: 'See the guides',
    items: [{ icon: Laptop, label: 'Freelance' }, { icon: GraduationCap, label: 'Teach online' }, { icon: Languages, label: 'Translate' }, { icon: BriefcaseBusiness, label: 'Ethiopian jobs' }] } },
  { id: 'what', title: '', subtitle: null, image: null, to: '/shop', explainer: {
    tone: 'red', kicker: 'What is Sodo Gebeya?', title: 'The first online market of Wolaita Sodo', cta: 'Explore',
    items: [{ icon: ShoppingCart, label: 'Buy' }, { icon: Store, label: 'Sell' }, { icon: BriefcaseBusiness, label: 'Find work' }, { icon: Wrench, label: 'Hire' }] } },
  { id: 'why', title: '', subtitle: null, image: null, to: '/about', explainer: {
    tone: 'ink', kicker: 'Why Sodo Gebeya?', title: 'Local, free and safe', cta: 'About us',
    items: [{ icon: MapPin, label: 'Sellers near you' }, { icon: MessageCircle, label: 'Chat or call' }, { icon: BadgeCheck, label: 'Verified sellers' }] } },
  { id: 'buy', title: '', subtitle: null, image: null, to: '/shop', explainer: {
    tone: 'cloth', kicker: 'How to buy', title: 'Find it. Ask. Meet.', cta: 'Start shopping', steps: ['Search', 'Chat or call', 'Meet and pay'] } },
  { id: 'sell', title: '', subtitle: null, image: null, to: '/sell', explainer: {
    tone: 'red', kicker: 'How to sell', title: 'Post your item in minutes. Free.', cta: 'Start selling', steps: ['Create account', 'Open your shop', 'Add photos and price'] } },
  { id: 'work', title: '', subtitle: null, image: null, to: '/work', jobsOnly: true, explainer: {
    tone: 'ink', kicker: 'Find work', title: 'Jobs near you in Sodo', cta: 'See jobs', steps: ['See jobs', 'Make your CV', 'Apply'] } },
]

/** Sliding advert for the hero: auto-advances, pauses on hover, has arrows, dots and swipe (scroll-snap). */
export function HeroSlider({ variant = 'hero', jobsOn = true }: { variant?: 'hero' | 'phone'; jobsOn?: boolean }) {
  const t = useT()
  const navigate = useNavigate()
  const { data } = useQuery({ queryKey: ['banners'], queryFn: promoApi.banners, staleTime: 5 * 60_000 })
  // the phone panel uses its own picture (16:10), the desktop panel its own (4:3); each falls back to the one before
  const fromAdmin: Slide[] = (data ?? [])
    .filter((b) => b.active && b.showInHero)
    .map((b) => ({
      id: `b${b.id}`,
      title: b.title,
      subtitle: b.subtitle,
      image: variant === 'phone' ? (b.phoneUrl ?? b.heroUrl ?? b.imageUrl) : (b.heroUrl ?? b.imageUrl),
      to: b.linkUrl,
    }))
  // the five explainers with the two photo adverts in between (2nd and 5th), then banners staff add in the admin
  const features = useFeatures()
  const explain = EXPLAINERS.filter((e) => (jobsOn || !e.jobsOnly) && (e.id !== 'new-work-from-home' || features.on('work_from_home')))
  const slides: Slide[] = [...explain.slice(0, 1), ADS[0], ...explain.slice(1, 3), ADS[1], ...explain.slice(3), ...fromAdmin]

  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduced = usePrefersReducedMotion()
  const count = slides.length
  const current = index % count

  useEffect(() => {
    if (paused || reduced || count < 2) return
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), SECONDS_PER_SLIDE * 1000)
    return () => window.clearInterval(id)
  }, [paused, reduced, count])

  const go = (n: number) => setIndex(((n % count) + count) % count)
  const touchX = useRef<number | null>(null)

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={t('Featured')}
      className="group relative h-full w-full overflow-hidden bg-primary text-primary-foreground"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; setPaused(true) }}
      onTouchEnd={(e) => {
        const from = touchX.current
        touchX.current = null
        setPaused(false)
        if (from == null) return
        const dx = e.changedTouches[0].clientX - from
        if (Math.abs(dx) > 40) go(current + (dx < 0 ? 1 : -1))
      }}
    >
      {/* Slides sit side by side in one track that slides left, so only one slide is ever on screen (no overlapping text). */}
      <div
        className="flex h-full transition-transform duration-700 ease-out motion-reduce:transition-none"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {slides.map((s, i) => (
          <div
            key={s.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${count}`}
            aria-hidden={i !== current}
            className="relative h-full w-full min-w-0 shrink-0 overflow-hidden"
          >
            {s.explainer ? (
              <ExplainerSlide e={s.explainer} variant={variant} active={i === current} onOpen={() => s.to && navigate(s.to)} />
            ) : s.ad ? (
              <AdSlide ad={s.ad} variant={variant} active={i === current} eager={i === 0} onOpen={() => s.to && navigate(s.to)} />
            ) : (<>
            {s.image && (
              <img src={s.image} alt="" className="absolute inset-0 size-full object-cover" loading={i === 0 ? 'eager' : 'lazy'} />
            )}
            {/* Scrim: dark at the bottom where the text sits, so the copy stays readable on bright photos. */}
            <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/15" />
            <span className="absolute inset-0 bg-gradient-to-r from-black/35 to-transparent" />
            <span
              className={cn(
                'absolute inset-x-0 bottom-0 flex max-w-xl flex-col gap-2 p-5 sm:p-7 lg:px-14 lg:pb-16',
                variant === 'phone' && 'pb-16',
              )}
            >
              <span className="text-2xl font-extrabold leading-tight tracking-tight [text-shadow:0_2px_12px_rgb(0_0_0/0.45)] sm:text-3xl">
                {t(s.title)}
              </span>
              {s.subtitle && (
                <span className="text-sm leading-relaxed text-white/95 [text-shadow:0_1px_8px_rgb(0_0_0/0.5)] sm:text-base">
                  {t(s.subtitle)}
                </span>
              )}
              {s.to && (
                <button
                  type="button"
                  tabIndex={i === current ? 0 : -1}
                  onClick={() => (s.to!.startsWith('/') ? navigate(s.to!) : window.open(s.to!, '_blank', 'noopener'))}
                  className="mt-2 w-fit rounded-full bg-market px-5 py-2.5 text-sm font-bold text-[#13201A] shadow-lg ring-1 ring-black/10 transition hover:brightness-95 active:scale-95"
                >
                  {t('Open')}
                </button>
              )}
            </span>
            </>)}
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label={t('Previous')}
            onClick={() => go(current - 1)}
            className="absolute bottom-20 right-16 hidden size-10 sm:grid place-items-center rounded-full bg-black/35 text-white hover:bg-black/55"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label={t('Next')}
            onClick={() => go(current + 1)}
            className="absolute bottom-20 right-4 hidden size-10 sm:grid place-items-center rounded-full bg-black/35 text-white hover:bg-black/55"
          >
            <ChevronRight className="size-5" />
          </button>
          <div className="absolute right-4 top-4 flex gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`${i + 1}`}
                aria-current={i === current}
                onClick={() => go(i)}
                className={cn('h-1.5 rounded-full transition-all', i === current ? 'w-6 bg-market' : 'w-2.5 bg-white/60')}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

/** A photo advert slide (see ADS). */
function AdSlide({ ad, variant, active, eager, onOpen }: { ad: Ad; variant: 'hero' | 'phone'; active: boolean; eager: boolean; onOpen: () => void }) {
  const t = useT()
  const phone = variant === 'phone'
  return (
    <div className="relative h-full bg-[#161616]">
      <img src={phone ? ad.srcPhone : ad.src} alt={t(ad.alt)} loading={eager ? 'eager' : 'lazy'}
        className="absolute inset-0 size-full object-cover" style={{ objectPosition: ad.position }} />
      {ad.caption ? (
        <>
          <span className="absolute inset-0 bg-gradient-to-tr from-black/85 via-black/30 to-transparent" aria-hidden />
          <div className={cn('absolute bottom-0 left-0 flex flex-col items-start gap-2 text-white', phone ? 'max-w-[56%] pb-14 pl-5' : 'max-w-[50%] pb-20 pl-10')}>
            <p className={cn('font-extrabold leading-tight tracking-tight [text-shadow:0_2px_12px_rgb(0_0_0/0.45)]', phone ? 'text-lg' : 'text-3xl')}>{t(ad.caption.title)}</p>
            {!phone && <p className="text-sm text-white/90 [text-shadow:0_1px_8px_rgb(0_0_0/0.5)]">{t(ad.caption.text)}</p>}
            <button type="button" tabIndex={active ? 0 : -1} onClick={onOpen}
              className={cn('mt-1 rounded-full bg-[#F2B300] font-bold text-[#161616] shadow-lg transition hover:brightness-95 active:scale-95', phone ? 'px-4 py-2 text-xs' : 'px-6 py-3 text-base')}>
              {t(ad.cta)}
            </button>
          </div>
        </>
      ) : (
        <button type="button" tabIndex={active ? 0 : -1} onClick={onOpen}
          className={cn('absolute rounded-full bg-[#C1121F] font-bold text-white shadow-lg ring-2 ring-white/70 transition hover:brightness-110 active:scale-95',
            phone ? 'left-5 top-[50%] px-4 py-2 text-xs' : 'bottom-20 left-10 px-6 py-3 text-base')}>
          {t(ad.cta)}
        </button>
      )}
    </div>
  )
}

const TONES = {
  red: { bg: 'bg-[#C1121F] text-white', kicker: 'text-[#F2B300]', chip: 'bg-white/12 ring-1 ring-white/20', icon: 'bg-[#F2B300] text-[#161616]', num: 'bg-[#F2B300] text-[#161616]', line: 'bg-white/35', cta: 'bg-[#F2B300] text-[#161616]', mark: 'opacity-[0.10]' },
  ink: { bg: 'bg-[#161616] text-white', kicker: 'text-[#F2B300]', chip: 'bg-white/8 ring-1 ring-white/15', icon: 'bg-[#C1121F] text-white', num: 'bg-[#C1121F] text-white', line: 'bg-white/25', cta: 'bg-[#F2B300] text-[#161616]', mark: 'opacity-[0.12]' },
  cloth: { bg: 'bg-[#FBF8F1] text-[#161616]', kicker: 'text-[#C1121F]', chip: 'bg-white ring-1 ring-black/10', icon: 'bg-[#C1121F] text-white', num: 'bg-[#161616] text-[#F2B300]', line: 'bg-black/20', cta: 'bg-[#C1121F] text-white', mark: 'opacity-[0.08]' },
} as const

/** One "about the website" slide: a short kicker, a big title, then icons or 1-2-3 steps, and one button. */
function ExplainerSlide({ e, variant, active, onOpen }: { e: Explainer; variant: 'hero' | 'phone'; active: boolean; onOpen: () => void }) {
  const t = useT()
  const c = TONES[e.tone]
  const phone = variant === 'phone'
  return (
    <div className={cn('relative flex h-full flex-col overflow-hidden', c.bg, phone ? 'px-5 pb-14 pt-5' : 'justify-center gap-7 px-12 pb-24 pt-14')}>
      {/* the woven band along the top, and the badge as a large watermark */}
      <span className="gifaata-band absolute inset-x-0 top-0 h-2" aria-hidden />
      <LogoSymbol className={cn('pointer-events-none absolute -right-10 -bottom-10', phone ? 'size-44' : 'size-80', c.mark)} />
      <p className={cn('flex items-center gap-2 font-bold uppercase tracking-[0.14em]', c.kicker, phone ? 'text-[11px]' : 'text-sm')}>
        {e.isNew && <span className={cn('rounded-full bg-[#F2B300] font-extrabold tracking-[0.08em] text-[#161616]', phone ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-xs')}>{t('NEW')}</span>}
        {t(e.kicker)}
      </p>
      <h2 className={cn('mt-1 max-w-[16ch] font-extrabold leading-[1.08] tracking-tight', phone ? 'text-[1.4rem]' : 'text-4xl')}>{t(e.title)}</h2>
      <div className={cn('flex items-center', phone && 'flex-1 py-3')}>
        {e.items && (
          <ul className={cn('grid w-full gap-2', e.items.length === 4 ? 'grid-cols-4' : 'grid-cols-3', !phone && 'gap-3')}>
            {e.items.map((it) => (
              <li key={it.label} className={cn('flex flex-col items-center gap-1.5 rounded-2xl text-center', c.chip, phone ? 'px-1 py-2' : 'px-2 py-4')}>
                <span className={cn('grid place-items-center rounded-xl', c.icon, phone ? 'size-8' : 'size-12')}><it.icon className={phone ? 'size-4' : 'size-6'} /></span>
                <span className={cn('font-semibold leading-tight', phone ? 'text-[11px]' : 'text-base')}>{t(it.label)}</span>
              </li>
            ))}
          </ul>
        )}
        {e.steps && (
          <ol className="flex w-full items-start">
            {e.steps.map((step, n) => (
              <li key={step} className="relative flex flex-1 flex-col items-center text-center">
                {n > 0 && <span className={cn('absolute right-1/2 h-0.5 w-full', c.line, phone ? 'top-4' : 'top-6')} aria-hidden />}
                <span className={cn('relative grid place-items-center rounded-full font-extrabold', c.num, phone ? 'size-8 text-sm' : 'size-12 text-xl')}>{n + 1}</span>
                <span className={cn('mt-1.5 max-w-[11ch] font-semibold leading-tight', phone ? 'text-[11px]' : 'text-base')}>{t(step)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
      <button type="button" tabIndex={active ? 0 : -1} onClick={onOpen}
        className={cn('w-fit rounded-full font-bold shadow-lg transition hover:brightness-95 active:scale-95', c.cta, phone ? 'px-4 py-2 text-xs' : 'px-6 py-3 text-base')}>
        {t(e.cta)}
      </button>
    </div>
  )
}

/** True when the visitor asked for less motion; the slider then stops advancing by itself. */
function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  return reduced
}
