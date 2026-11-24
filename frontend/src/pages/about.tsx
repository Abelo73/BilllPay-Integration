import { BadgeCheck, BriefcaseBusiness, Heart, MapPin, Phone, ShieldCheck, ShoppingCart, Smartphone, Store, Wrench } from 'lucide-react'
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
        <section className="grid gap-8 md:grid-cols-[1.3fr_1fr] md:items-start">
          <div className="space-y-4">
            <h2 className="text-2xl font-extrabold sm:text-3xl">{t('Our story')}</h2>
            <p className="text-lg leading-relaxed text-muted-foreground">
              {t('Sodo Gebeya was started by Abel Adisu, a software developer born in Wolaita Sodo. Abel works for a fintech company in Addis Ababa, building technology people use every day.')}
            </p>
            <p className="text-lg leading-relaxed text-muted-foreground">
              {t('He built Sodo Gebeya so that the people of his home town can buy, sell and find work online as easily as anyone in a big city: no big fees, no heavy apps, and sellers from Sodo first.')}
            </p>
          </div>
          <div className="overflow-hidden rounded-3xl border bg-card shadow-sm">
            <div className="gifaata-band h-2" aria-hidden />
            <div className="flex items-center gap-4 p-6">
              <span className="grid size-20 shrink-0 place-items-center rounded-full bg-[#161616] text-2xl font-extrabold text-[#F2B300] ring-4 ring-[#F2B300]/40">AA</span>
              <div>
                <p className="text-xl font-extrabold">Abel Adisu</p>
                <p className="text-sm font-semibold text-primary">{t('Founder and developer')}</p>
              </div>
            </div>
            <ul className="space-y-2 border-t px-6 py-5 text-sm">
              <li className="flex gap-2"><MapPin className="size-4 shrink-0 text-primary" /> {t('Born in Wolaita Sodo')}</li>
              <li className="flex gap-2"><BriefcaseBusiness className="size-4 shrink-0 text-primary" /> {t('Software developer at a fintech company in Addis Ababa')}</li>
              <li className="flex gap-2"><Heart className="size-4 shrink-0 text-primary" /> {t('Building Sodo Gebeya for his home town')}</li>
            </ul>
            <div className="flex items-center gap-4 border-t p-6">
              <span className="grid size-16 shrink-0 place-items-center rounded-full bg-[#C1121F] text-xl font-extrabold text-white ring-4 ring-[#C1121F]/25">R</span>
              <div>
                <p className="text-lg font-extrabold">Ruth</p>
                <p className="text-sm font-semibold text-primary">{t('Social media manager')}</p>
                <p className="text-xs text-muted-foreground">{t('Runs our Facebook, Telegram and TikTok, and answers your messages')}</p>
              </div>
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
