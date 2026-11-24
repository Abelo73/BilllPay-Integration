import { BookOpen, BriefcaseBusiness, Globe, Heart, Info, MessageCircle, Phone, ShoppingCart, Store, Wrench } from 'lucide-react'
import { Link } from 'react-router'

import { LogoSymbol } from '@/components/logo'
import { LinkedInIcon } from '@/pages/about'
import { Button } from '@/components/ui/button'
import { useT } from '@/lib/i18n'
import { useSession } from '@/store/session'

const PHONE = '+251914088572'

/** The welcome every new member gets (from their inbox): what they can do, who made Sodo Gebeya, how to reach us. */
export function WelcomePage() {
  const first = useSession((s) => s.session?.user.fullName?.trim().split(/\s+/)[0])
  return (
    <div className="pb-16">
      <WelcomeLetter first={first} />
    </div>
  )
}

/** The letter itself; also shown in the welcome pop-up. */
export function WelcomeLetter({ first, compact = false, onNavigate }: { first?: string; compact?: boolean; onNavigate?: () => void }) {
  const t = useT()
  const wa = `https://wa.me/${PHONE.replace('+', '')}?text=${encodeURIComponent(t('Hello Sodo Gebeya!'))}`
  const can = [
    { icon: ShoppingCart, label: 'Buy', to: '/shop' },
    { icon: Store, label: 'Sell for free', to: '/sell' },
    { icon: BriefcaseBusiness, label: 'Find work', to: '/work' },
    { icon: Wrench, label: 'Hire', to: '/services' },
  ]
  return (
    <div>
      <section className="relative overflow-hidden bg-[#C1121F] text-white">
        <div className="gifaata-band h-3" aria-hidden />
        <LogoSymbol className="pointer-events-none absolute -bottom-16 -right-12 size-64 opacity-10" />
        <div className={compact ? 'px-6 py-8' : 'mx-auto max-w-3xl px-4 py-14 sm:px-6'}>
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#F2B300]">{t('A message from Sodo Gebeya')}</p>
          <h1 className={compact ? 'mt-2 text-3xl font-extrabold tracking-tight' : 'mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl'}>
            {first ? t('Welcome, {name}! 🎉', { name: first }) : t('Welcome to Sodo Gebeya! 🎉')}
          </h1>
          <p className="mt-3 max-w-2xl text-white/85">{t('Thank you for joining the first online market of Wolaita Sodo. We are happy you are here.')}</p>
        </div>
      </section>

      <div className={compact ? 'space-y-6 px-6 py-6' : 'mx-auto max-w-3xl space-y-8 px-4 pt-10 sm:px-6'}>
        <div>
          <h2 className="text-lg font-extrabold">{t('What you can do')}</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {can.map((c) => (
              <Link key={c.to} to={c.to} onClick={onNavigate} className="flex flex-col items-center gap-1.5 rounded-2xl border bg-card p-3 text-center text-sm font-semibold transition hover:border-primary/40">
                <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary"><c.icon className="size-5" /></span>{t(c.label)}
              </Link>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-2xl border bg-card p-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-[#161616] text-lg font-extrabold text-[#F2B300] ring-4 ring-[#F2B300]/35">AA</span>
            <div><p className="font-extrabold">Abel Adisu</p><p className="text-sm font-semibold text-primary">{t('Founder and developer')}</p><p className="text-xs text-muted-foreground">{t('Built Sodo Gebeya for his home town')}</p>
              <p className="mt-1 flex gap-3 text-xs font-semibold">
                <a href="https://www.linkedin.com/in/abeladisunugatu/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#0A66C2] hover:underline"><LinkedInIcon className="size-3" /> LinkedIn</a>
                <a href="https://abel-adisu.vercel.app/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline"><Globe className="size-3" /> {t('Portfolio')}</a>
              </p></div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border bg-card p-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-[#C1121F] text-lg font-extrabold text-white ring-4 ring-[#C1121F]/25">R</span>
            <div><p className="font-extrabold">Ruth</p><p className="text-sm font-semibold text-primary">{t('Social media manager')}</p><p className="text-xs text-muted-foreground">{t('Reads your messages and answers your questions')}</p></div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#161616] p-5 text-white">
          <p className="flex items-center gap-2 text-lg font-extrabold"><Heart className="size-5 text-[#F2B300]" /> {t('Ask us anything')}</p>
          <p className="mt-1 text-sm text-white/75">{t('How to sell, a problem, an idea for the market: message us. Ruth and the team answer, usually the same day.')}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <Button asChild className="h-11 bg-[#F2B300] text-[#161616] hover:bg-[#F2B300]/90"><Link to="/help#talk" onClick={onNavigate}><MessageCircle /> {t('Send a message')}</Link></Button>
            <Button asChild variant="outline" className="h-11 border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle /> WhatsApp</a></Button>
            <Button asChild variant="outline" className="h-11 border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"><a href={`tel:${PHONE}`}><Phone /> {t('Call us')}</a></Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
          <Link to="/about" onClick={onNavigate} className="flex items-center gap-1.5 text-primary hover:underline"><Info className="size-4" /> {t('About us')}</Link>
          <a href="/docs/Sodo_Gebeya_How_To_Use.pdf" className="flex items-center gap-1.5 text-primary hover:underline"><BookOpen className="size-4" /> {t('How to use (PDF)')}</a>
          <Link to="/privacy" onClick={onNavigate} className="flex items-center gap-1.5 text-primary hover:underline">{t('Privacy')}</Link>
        </div>
        <p className="text-sm text-muted-foreground">{t('With love from Wolaita Sodo,')}<br /><strong className="text-foreground">{t('Abel, Ruth and the Sodo Gebeya team')}</strong></p>
      </div>
    </div>
  )
}
