import { ArrowUpRight, BadgeCheck, BriefcaseBusiness, Code2, Globe, Heart, MessageCircle, Quote, MapPin, Phone, ShieldCheck, ShoppingCart, Smartphone, Store, Wrench } from 'lucide-react'
import { Link } from 'react-router'

import { LogoSymbol } from '@/components/logo'
import { Button } from '@/components/ui/button'
import { useT } from '@/lib/i18n'

const DOES = [
  { icon: ShoppingCart, title: 'Buy', text: 'Clothes, phones, food, furniture and more from shops and people in Sodo.' },
  { icon: Store, title: 'Sell', text: 'Open your own shop for free and share it with one link or QR code.' },
  { icon: BriefcaseBusiness, title: 'Find work', text: 'See jobs in Sodo, make your CV and apply from your phone.' },
  { icon: Wrench, title: 'Hire', text: 'Find skilled workers near you and ask for a price.' },
]

const WHY = [
  { icon: MapPin, title: 'Local first', text: 'Made in Wolaita Sodo for the people of Wolaita Sodo.' },
  { icon: Heart, title: 'Free to post', text: 'Sellers open a shop and post their items at no cost.' },
  { icon: ShieldCheck, title: 'Safe and private', text: 'Verified sellers, safety tips, and your data kept on our own server.' },
  { icon: Smartphone, title: 'Made for phones', text: 'No app to download. Fast, even on a slow connection.' },
]

/** About Sodo Gebeya: what it is, why it exists, who made it, and how to reach us. */
export function AboutPage() {
  const t = useT()
  return (
    <div className="pb-16">
      <section className="relative overflow-hidden bg-[#C1121F] text-white">
        <div className="gifaata-band h-3" aria-hidden />
        <LogoSymbol className="pointer-events-none absolute -bottom-20 -right-16 size-80 opacity-10" />
        <div className="mx-auto grid max-w-5xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 md:grid-cols-[1.15fr_1fr]">
          <div>
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#F2B300]">{t('About us')}</p>
          <h1 className="mt-2 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl md:text-[2.6rem]">{t('The first online market of Wolaita Sodo')}</h1>
          <p className="mt-4 max-w-2xl text-lg text-white/85">{t('Made in Sodo, for Sodo. One place to buy, sell, find work and hire skilled people, from your phone.')}</p>
          </div>
          <picture className="block overflow-hidden rounded-3xl shadow-2xl shadow-black/30 ring-4 ring-[#F2B300]/40">
            <source media="(max-width: 700px)" srcSet="/brand/promo-phone-900.jpg" />
            <img src="/brand/promo-phone.jpg" alt={t('A woman in Wolaita Gifaata clothing showing Sodo Gebeya on her phone at the market')} width={1536} height={1024} className="aspect-[3/2] w-full object-cover" />
          </picture>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-14 px-4 pt-12 sm:px-6">
        <section className="space-y-4">
          <h2 className="text-2xl font-extrabold sm:text-3xl">{t('Our story')}</h2>
          <p className="max-w-3xl text-lg leading-relaxed text-muted-foreground">
            {t('Sodo Gebeya was started by Abel Adisu, a software engineer born in Wolaita Sodo. Abel works at Atlas Computer Technology in Addis Ababa, building technology people use every day.')}
          </p>
          <p className="max-w-3xl text-lg leading-relaxed text-muted-foreground">
            {t('He built Sodo Gebeya so that the people of his home town can buy, sell and find work online as easily as anyone in a big city: no big fees, no heavy apps, and sellers from Sodo first.')}
          </p>
        </section>

        {/* Meet the team */}
        <section className="relative overflow-hidden rounded-[2rem] bg-[#161616] text-white shadow-2xl shadow-black/20">
          <div className="gifaata-band h-3" aria-hidden />
          <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-[#C1121F]/25 blur-3xl" aria-hidden />
          <div className="pointer-events-none absolute -bottom-32 left-10 size-80 rounded-full bg-[#F2B300]/10 blur-3xl" aria-hidden />
          <div className="relative p-6 sm:p-10">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#F2B300]">{t('Meet the team')}</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{t('The people behind Sodo Gebeya')}</h2>

            <div className="mt-8 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
              {/* Abel */}
              <article className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur sm:p-7">
                <div className="flex flex-wrap items-center gap-5">
                  <span className="relative grid size-24 shrink-0 place-items-center rounded-full p-[3px]" style={{ background: 'conic-gradient(from 200deg, #F2B300, #C1121F, #F2B300, #C1121F, #F2B300)' }}>
                    <span className="grid size-full place-items-center rounded-full bg-[#161616] text-3xl font-extrabold text-[#F2B300]">AA</span>
                    <span className="absolute -bottom-1 -right-1 grid size-8 place-items-center rounded-full bg-[#F2B300] text-[#161616] ring-4 ring-[#161616]"><Code2 className="size-4" /></span>
                  </span>
                  <div className="min-w-0">
                    <p className="text-3xl font-extrabold tracking-tight">Abel Adisu</p>
                    <p className="mt-0.5 font-semibold text-[#F2B300]">{t('Founder and developer')}</p>
                    <p className="text-sm text-white/70">{t('Software Engineer at Atlas Computer Technology, Addis Ababa')}</p>
                  </div>
                </div>

                <blockquote className="relative mt-6 rounded-2xl bg-white/[0.06] p-5 text-lg leading-relaxed text-white/90">
                  <Quote className="absolute -top-3 left-4 size-7 fill-[#C1121F] text-[#C1121F]" aria-hidden />
                  {t('“I was born in Wolaita Sodo. I built Sodo Gebeya so my home town can buy, sell and find work online as easily as anyone in a big city.”')}
                </blockquote>

                <ul className="mt-5 grid gap-2 text-sm text-white/80 sm:grid-cols-3">
                  <li className="flex items-center gap-2"><MapPin className="size-4 shrink-0 text-[#F2B300]" /> {t('Born in Wolaita Sodo')}</li>
                  <li className="flex items-center gap-2"><BriefcaseBusiness className="size-4 shrink-0 text-[#F2B300]" /> {t('Works in Addis Ababa')}</li>
                  <li className="flex items-center gap-2"><Heart className="size-4 shrink-0 text-[#F2B300]" /> {t('Builds for his home town')}</li>
                </ul>

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  {['Java', 'Spring Boot', 'React', 'PostgreSQL', 'Kafka'].map((x) => <span key={x} className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-white/80">{x}</span>)}
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <a href="https://www.linkedin.com/in/abeladisunugatu/" target="_blank" rel="noopener noreferrer" aria-label="Abel Adisu on LinkedIn"
                    className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0A66C2] px-4 py-3 font-bold shadow-lg shadow-[#0A66C2]/30 transition hover:-translate-y-0.5">
                    <LinkedInIcon className="size-5" /> LinkedIn <ArrowUpRight className="size-4 opacity-70 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                  <a href="https://abel-adisu.vercel.app/" target="_blank" rel="noopener noreferrer" aria-label="Abel Adisu's portfolio"
                    className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 font-bold text-[#161616] shadow-lg transition hover:-translate-y-0.5">
                    <Globe className="size-5" /> {t('Portfolio')} <ArrowUpRight className="size-4 opacity-60 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                </div>
              </article>

              {/* Ruth */}
              <article className="flex flex-col rounded-3xl border border-white/10 bg-gradient-to-b from-[#C1121F]/25 to-white/[0.03] p-6 sm:p-7">
                <span className="relative grid size-20 place-items-center rounded-full bg-[#C1121F] text-3xl font-extrabold ring-4 ring-[#C1121F]/30">
                  R<span className="absolute -bottom-1 -right-1 grid size-7 place-items-center rounded-full bg-[#F2B300] text-[#161616] ring-4 ring-[#161616]"><MessageCircle className="size-3.5" /></span>
                </span>
                <p className="mt-4 text-2xl font-extrabold">Ruth</p>
                <p className="font-semibold text-[#F2B300]">{t('Social media manager')}</p>
                <p className="mt-3 text-white/80">{t('The friendly voice of Sodo Gebeya. Ruth runs our Facebook, Telegram and TikTok, and reads every message you send us.')}</p>
                <div className="mt-auto pt-6">
                  <Link to="/help#talk" className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#F2B300] px-4 py-3 font-bold text-[#161616] transition hover:-translate-y-0.5">
                    <MessageCircle className="size-5" /> {t('Message Ruth and the team')}
                  </Link>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="space-y-5">
          <h2 className="text-2xl font-extrabold sm:text-3xl">{t('What you can do')}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DOES.map((d) => (
              <div key={d.title} className="rounded-2xl border bg-card p-5">
                <span className="grid size-12 place-items-center rounded-xl bg-primary text-primary-foreground"><d.icon className="size-6" /></span>
                <p className="mt-3 text-lg font-bold">{t(d.title)}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t(d.text)}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-5">
          <h2 className="text-2xl font-extrabold sm:text-3xl">{t('Why Sodo Gebeya?')}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {WHY.map((w) => (
              <div key={w.title} className="flex gap-4 rounded-2xl border bg-card p-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#F2B300] text-[#161616]"><w.icon className="size-5" /></span>
                <div>
                  <p className="font-bold">{t(w.title)}</p>
                  <p className="text-sm text-muted-foreground">{t(w.text)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-3xl bg-[#161616] text-white">
          <div className="gifaata-band h-3" aria-hidden />
          <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-[auto_1fr] md:items-center">
            <LogoSymbol className="size-24" />
            <div>
              <h2 className="text-2xl font-extrabold">{t('Our name and our colours')}</h2>
              <p className="mt-2 text-white/80">
                {t('"Gebeya" means market. Our colours come from Wolaita Gifaata cultural clothing: woven bands of red, gold and black on white cotton. We wear them with pride.')}
              </p>
            </div>
          </div>
        </section>

        <section className="grid gap-6 rounded-3xl border bg-card p-6 sm:p-8 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <h2 className="text-2xl font-extrabold">{t('Talk to us')}</h2>
            <p className="mt-1 text-muted-foreground">{t('Questions, ideas or a problem? Call or message us. We are in Wolaita Sodo.')}</p>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
              <a href="tel:+251914088572" className="flex items-center gap-2 text-primary hover:underline"><Phone className="size-4" /> +251 914 088 572</a>
              <Link to="/privacy" className="flex items-center gap-2 text-primary hover:underline"><BadgeCheck className="size-4" /> {t('How we protect your data')}</Link>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="lg"><Link to="/shop">{t('Start shopping')}</Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/sell">{t('Start selling')}</Link></Button>
          </div>
        </section>
      </div>
    </div>
  )
}

/** LinkedIn's "in" mark (lucide's brand icons are deprecated). */
export function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
    </svg>
  )
}
