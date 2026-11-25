import { ArrowLeft, ArrowRight, BadgeCheck, CircleAlert, ExternalLink, FileText, Laptop, Lightbulb, ShieldAlert, UserPlus, Users, Wallet, Wrench } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'

import { useLang, useT } from '@/lib/i18n'
import { LEVEL, REMOTE_SITES, remoteSite, type L, type RemoteSite } from '@/lib/remote-sites'
import { useSeo } from '@/lib/seo'
import { cn } from '@/lib/utils'
import { NotFoundPage } from '@/pages/not-found'
import { WorkNav } from '@/pages/work/shared'

/** The text in the reader's language (Amharic when chosen, else English). */
function usePick() {
  const lang = useLang((s) => s.lang)
  return (l: L) => (lang === 'am' ? l.am : l.en)
}

/** The site's initial on its colour: our own badge, never the site's logo. */
function SiteBadge({ site, size = 'md' }: { site: RemoteSite; size?: 'md' | 'lg' }) {
  return (
    <span
      aria-hidden
      className={cn('flex shrink-0 items-center justify-center rounded-2xl font-extrabold text-white shadow-sm', size === 'lg' ? 'size-16 text-3xl' : 'size-12 text-xl')}
      style={{ background: site.color }}
    >
      {site.name.charAt(0).toUpperCase()}
    </span>
  )
}

function SafetyNote() {
  const t = useT()
  return (
    <div className="flex gap-3 rounded-2xl border-l-4 border-primary bg-primary/5 p-4 text-sm">
      <ShieldAlert className="mt-0.5 size-5 shrink-0 text-primary" />
      <div className="space-y-1">
        <p className="font-bold text-foreground">{t('Real sites never ask you to pay to get work')}</p>
        <p className="text-muted-foreground">
          {t('Sign up only on the official site (use the button on each guide). Never send money, your password or a code from SMS to someone who promises you a job.')}
        </p>
      </div>
    </div>
  )
}

/** /work/remote: the list of guides. */
export function RemoteSitesPage() {
  const t = useT()
  const pick = usePick()
  useSeo({
    title: 'Work from home: online jobs guide',
    description: 'Real websites where people in Wolaita Sodo can earn online: Upwork, Fiverr, italki, Andela and Afriwork. Who can work, skills, how to sign up and how to get paid in Ethiopia.',
  })
  return (
    <>
      <WorkNav />
      <section className="relative overflow-hidden bg-[#161616] text-white">
        <div className="gifaata-band h-3" aria-hidden />
        <div className="pointer-events-none absolute -right-24 top-10 size-72 rounded-full bg-[#F2B300]/20 blur-3xl" />
        <div className="relative mx-auto max-w-6xl space-y-3 px-4 py-10 sm:px-6">
          <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.14em] text-[#F2B300]"><Laptop className="size-4" /> {t('Work from home')}</p>
          <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight sm:text-4xl">{t('Earn online from Sodo, with real websites')}</h1>
          <p className="max-w-2xl text-white/75">
            {t('Each guide explains who can work, the skills you need, how it works, how to create your account and how to get paid in Ethiopia.')}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <SafetyNote />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {REMOTE_SITES.map((s) => (
            <Link
              key={s.slug}
              to={`/work/remote/${s.slug}`}
              className="group flex flex-col gap-3 rounded-2xl border bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <SiteBadge site={s} />
                <div className="min-w-0">
                  <p className="text-lg font-extrabold">{s.name}</p>
                  <p className="text-sm text-muted-foreground">{pick(s.kind)}</p>
                </div>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">{pick(s.tagline)}</p>
              <div className="flex flex-wrap gap-1.5">
                <span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold', s.level === 'experienced' ? 'bg-amber-soft text-amber-ink' : 'bg-primary/10 text-primary')}>
                  {pick(LEVEL[s.level])}
                </span>
                {s.skills.slice(0, 2).map((k) => (
                  <span key={k.en} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{pick(k)}</span>
                ))}
              </div>
              <span className="mt-auto flex items-center gap-1 pt-1 text-sm font-bold text-primary">
                {t('Read the guide')} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
          <div className="flex flex-col justify-center gap-2 rounded-2xl border border-dashed p-5 text-sm text-muted-foreground">
            <p className="font-bold text-foreground">{t('More sites are coming')}</p>
            <p>{t('We are writing guides for more websites: job boards, translation and tutoring sites.')}</p>
          </div>
        </div>
        <CvBox />
      </div>
    </>
  )
}

function CvBox() {
  const t = useT()
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-[#161616] p-5 text-white sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <FileText className="mt-0.5 size-6 shrink-0 text-[#F2B300]" />
        <div>
          <p className="font-bold">{t('Every site asks for a good CV and profile')}</p>
          <p className="text-sm text-white/70">{t('Make your free CV on Sodo Gebeya first, then copy it to these sites.')}</p>
        </div>
      </div>
      <Link to="/work/my-cv" className="shrink-0 rounded-full bg-[#F2B300] px-5 py-2.5 text-center text-sm font-extrabold text-[#161616]">
        {t('Make my free CV')}
      </Link>
    </div>
  )
}

function Part({ icon: Icon, title, children }: { icon: typeof Users; title: string; children: ReactNode }) {
  const t = useT()
  return (
    <section className="space-y-3 rounded-2xl border bg-card p-5">
      <h2 className="flex items-center gap-2 text-lg font-extrabold"><Icon className="size-5 text-primary" /> {t(title)}</h2>
      {children}
    </section>
  )
}

function Steps({ items }: { items: L[] }) {
  const pick = usePick()
  return (
    <ol className="space-y-3">
      {items.map((s, i) => (
        <li key={s.en} className="flex gap-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
          <p className="pt-0.5 leading-relaxed">{pick(s)}</p>
        </li>
      ))}
    </ol>
  )
}

function Bullets({ items, icon: Icon = BadgeCheck }: { items: L[]; icon?: typeof Users }) {
  const pick = usePick()
  return (
    <ul className="space-y-2">
      {items.map((s) => (
        <li key={s.en} className="flex gap-2.5"><Icon className="mt-0.5 size-4 shrink-0 text-primary" /><span className="leading-relaxed">{pick(s)}</span></li>
      ))}
    </ul>
  )
}

/** /work/remote/:slug: one site's full guide. */
export function RemoteSitePage() {
  const t = useT()
  const pick = usePick()
  const { slug = '' } = useParams()
  const site = remoteSite(slug)
  useSeo(site ? { title: `${site.name}: how to work from Ethiopia`, description: `${site.tagline.en} Who can work, skills, sign-up and getting paid in Ethiopia.` } : null)
  if (!site) return <NotFoundPage />
  const i = REMOTE_SITES.indexOf(site)
  const next = REMOTE_SITES[(i + 1) % REMOTE_SITES.length]

  const open = (
    <a
      href={site.url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-full bg-[#F2B300] px-5 py-3 text-sm font-extrabold text-[#161616] shadow-sm"
    >
      {t('Open {name}', { name: site.name })} <ExternalLink className="size-4" />
    </a>
  )

  return (
    <>
      <WorkNav />
      <section className="bg-[#161616] text-white">
        <div className="gifaata-band h-3" aria-hidden />
        <div className="mx-auto max-w-4xl space-y-4 px-4 py-8 sm:px-6">
          <Link to="/work/remote" className="inline-flex items-center gap-1 text-sm font-semibold text-white/70 hover:text-white">
            <ArrowLeft className="size-4" /> {t('Work from home')}
          </Link>
          <div className="flex items-center gap-4">
            <SiteBadge site={site} size="lg" />
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{site.name}</h1>
              <p className="text-[#F8D35A]">{pick(site.kind)} · {pick(LEVEL[site.level])}</p>
            </div>
          </div>
          <p className="max-w-2xl text-lg text-white/85">{pick(site.tagline)}</p>
          <div className="flex flex-wrap items-center gap-3">
            {open}
            <span className="text-xs text-white/60">{t('Checked by Sodo Gebeya on {date}', { date: site.checked })}</span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8 sm:px-6">
        <Part icon={Lightbulb} title="What it is">
          <p className="leading-relaxed text-muted-foreground">{pick(site.what)}</p>
        </Part>

        <div className="grid gap-4 md:grid-cols-2">
          <Part icon={Users} title="Who can work">
            <Bullets items={site.who} />
          </Part>
          <Part icon={Wrench} title="Skills that sell">
            <div className="flex flex-wrap gap-2">
              {site.skills.map((k) => <span key={k.en} className="rounded-full border bg-background px-3 py-1.5 text-sm font-medium">{pick(k)}</span>)}
            </div>
          </Part>
        </div>

        <Part icon={Laptop} title="How it works">
          <Steps items={site.how} />
        </Part>

        <Part icon={UserPlus} title="How to create your account">
          <Steps items={site.signup} />
          <div className="pt-1">{open}</div>
        </Part>

        <Part icon={Wallet} title="Getting paid in Ethiopia">
          <Bullets items={site.pay} />
        </Part>

        {site.check && site.check.length > 0 && (
          <div className="flex gap-3 rounded-2xl border-l-4 border-[#F2B300] bg-amber-soft p-5 text-amber-ink">
            <CircleAlert className="mt-0.5 size-5 shrink-0" />
            <div className="space-y-1">
              <p className="font-bold">{t('Check before you start')}</p>
              {site.check.map((c) => <p key={c.en} className="text-sm leading-relaxed">{pick(c)}</p>)}
            </div>
          </div>
        )}

        <Part icon={Lightbulb} title="Tips to get your first work">
          <Bullets items={site.tips} icon={ArrowRight} />
        </Part>

        <SafetyNote />
        <CvBox />

        <div className="flex flex-col gap-3 border-t pt-5 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted-foreground">
            {t('Rules and fees can change. We check them, but always read the official site.')}{' '}
            {site.sources.map((u, n) => (
              <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">{t('Source')} {n + 1}{n < site.sources.length - 1 ? ', ' : ''}</a>
            ))}
          </p>
          <Link to={`/work/remote/${next.slug}`} className="inline-flex shrink-0 items-center gap-1 font-bold text-primary">
            {t('Next: {name}', { name: next.name })} <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </>
  )
}
