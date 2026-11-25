import { ArrowLeft, ArrowRight, BadgeCheck, Check, CircleAlert, Copy, Download, ExternalLink, FileText, Laptop, Lightbulb, Search, ShieldAlert, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'

import { useLang, useT } from '@/lib/i18n'
import { type Block, chapters, GROUPS, type Group, LEVEL, remoteSite, type L, type RemoteSite } from '@/lib/remote-sites'
import { isStaff, useRemoteSites } from '@/lib/remote-visibility'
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
  const [params, setParams] = useSearchParams()
  const group = (params.get('g') ?? '') as Group | ''
  const [q, setQ] = useState('')
  const remote = useRemoteSites()
  const ALL = remote.sites
  useSeo({
    title: 'Work from home: online jobs guide',
    description: `${ALL.length} real websites where people in Wolaita Sodo can earn online: freelance, teaching, translation, tech and Ethiopian job sites. Who can work, skills, how to sign up and how to get paid in Ethiopia.`,
  })
  const setGroup = (g: Group | '') => {
    const n = new URLSearchParams(params)
    if (g) n.set('g', g)
    else n.delete('g')
    setParams(n, { replace: true })
  }
  const words = q.trim().toLowerCase()
  const matches = (s: RemoteSite) =>
    (!group || s.group === group) &&
    (!words || [s.name, s.kind.en, s.kind.am, s.tagline.en, ...s.skills.flatMap((k) => [k.en, k.am])].some((x) => x.toLowerCase().includes(words)))
  const shown = ALL.filter(matches)
  const sections = GROUPS.map((g) => ({ ...g, sites: shown.filter((s) => s.group === g.key) })).filter((g) => g.sites.length > 0)

  if (remote.loaded && !remote.on && !isStaff()) return <NotFoundPage />

  return (
    <>
      <WorkNav />
      {!remote.on && <StaffNote text={t('The Work from home section is turned off: only staff see this page.')} />}
      <section className="relative overflow-hidden bg-[#161616] text-white">
        <div className="gifaata-band h-3" aria-hidden />
        <div className="pointer-events-none absolute -right-24 top-10 size-72 rounded-full bg-[#F2B300]/20 blur-3xl" />
        <div className="relative mx-auto max-w-6xl space-y-3 px-4 py-10 sm:px-6">
          <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.14em] text-[#F2B300]"><Laptop className="size-4" /> {t('Work from home')}</p>
          <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight sm:text-4xl">{t('Earn online from Sodo, with real websites')}</h1>
          <p className="max-w-2xl text-white/75">
            {t('Each guide explains who can work, the skills you need, how it works, how to create your account and how to get paid in Ethiopia.')}
          </p>
          <p className="text-sm font-semibold text-[#F8D35A]">{t('{n} websites, checked by Sodo Gebeya', { n: ALL.length })}</p>
        </div>
      </section>

      <div className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto max-w-6xl space-y-3 px-4 py-3 sm:px-6">
          <label className="flex items-center gap-2 rounded-full border bg-card px-4 py-2.5 focus-within:ring-2 focus-within:ring-primary/30">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('Search a site or a skill: design, translation, teaching…')}
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              aria-label={t('Search')}
            />
            {q && <button type="button" onClick={() => setQ('')} aria-label={t('Clear')}><X className="size-4 text-muted-foreground" /></button>}
          </label>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            {[{ key: '' as const, label: { en: 'All', am: 'ሁሉም' } }, ...GROUPS].map((g) => {
              const n = g.key ? ALL.filter((s) => s.group === g.key).length : ALL.length
              return (
                <button
                  key={g.key || 'all'}
                  type="button"
                  onClick={() => setGroup(g.key)}
                  aria-pressed={group === g.key}
                  className={cn(
                    'shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition',
                    group === g.key ? 'border-primary bg-primary text-primary-foreground' : 'bg-card text-foreground hover:border-primary/40',
                  )}
                >
                  {pick(g.label)} <span className="opacity-70">{n}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6">
        <SafetyNote />
        {sections.length === 0 && (
          <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">{t('No site matches. Try another word.')}</p>
        )}
        {sections.map((g) => (
          <section key={g.key} className="space-y-3">
            <h2 className="flex items-baseline gap-2 text-xl font-extrabold">{pick(g.label)} <span className="text-sm font-semibold text-muted-foreground">{g.sites.length}</span></h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {g.sites.map((s) => <SiteCard key={s.slug} site={s} />)}
            </div>
          </section>
        ))}
        <CvBox />
      </div>
    </>
  )
}

/** A yellow line shown only to staff: what visitors do not see. */
function StaffNote({ text }: { text: string }) {
  return <div className="bg-[#F2B300] px-4 py-2 text-center text-sm font-bold text-[#161616]">{text}</div>
}

function SiteCard({ site: s }: { site: RemoteSite }) {
  const t = useT()
  const pick = usePick()
  return (
    <Link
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
      <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{pick(s.tagline)}</p>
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

function BlockTitle({ title }: { title?: L }) {
  const pick = usePick()
  return title ? <h3 className="font-extrabold text-foreground">{pick(title)}</h3> : null
}

function CopyButton({ text }: { text: string }) {
  const t = useT()
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setDone(true)
          setTimeout(() => setDone(false), 1800)
        })
      }}
      className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1.5 text-xs font-bold"
    >
      {done ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />} {done ? t('Copied') : t('Copy')}
    </button>
  )
}

/** Draws one piece of a guide page. */
function GuideBlock({ b }: { b: Block }) {
  const pick = usePick()
  switch (b.kind) {
    case 'text':
      return <p className="leading-relaxed text-muted-foreground">{pick(b.text)}</p>
    case 'steps':
      return (
        <div className="space-y-3">
          <BlockTitle title={b.title} />
          <ol className="space-y-3">
            {b.items.map((x, i) => (
              <li key={x.en} className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
                <p className="pt-0.5 leading-relaxed">{pick(x)}</p>
              </li>
            ))}
          </ol>
        </div>
      )
    case 'bullets':
    case 'checks':
      return (
        <div className="space-y-3">
          <BlockTitle title={b.title} />
          <ul className="space-y-2">
            {b.items.map((x) => (
              <li key={x.en} className="flex gap-2.5">
                {b.kind === 'checks' ? <BadgeCheck className="mt-0.5 size-4 shrink-0 text-primary" /> : <ArrowRight className="mt-1 size-4 shrink-0 text-primary" />}
                <span className="leading-relaxed">{pick(x)}</span>
              </li>
            ))}
          </ul>
        </div>
      )
    case 'chips':
      return (
        <div className="space-y-3">
          <BlockTitle title={b.title} />
          <div className="flex flex-wrap gap-2">
            {b.items.map((k) => <span key={k.en} className="rounded-full border bg-background px-3 py-1.5 text-sm font-medium">{pick(k)}</span>)}
          </div>
        </div>
      )
    case 'note':
      return (
        <div className="flex gap-3 rounded-2xl border-l-4 border-[#F2B300] bg-amber-soft p-4 text-amber-ink">
          <CircleAlert className="mt-0.5 size-5 shrink-0" />
          <div className="space-y-1">
            <p className="font-bold">{pick(b.title)}</p>
            {b.items.map((c) => <p key={c.en} className="text-sm leading-relaxed">{pick(c)}</p>)}
          </div>
        </div>
      )
    case 'warn':
      return (
        <div className="flex gap-3 rounded-2xl border-l-4 border-primary bg-primary/5 p-4">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-primary" />
          <div className="space-y-1.5">
            <p className="font-bold">{pick(b.title)}</p>
            <ul className="space-y-1 text-sm text-muted-foreground">
              {b.items.map((c) => <li key={c.en} className="flex gap-2"><X className="mt-0.5 size-4 shrink-0 text-primary" /> {pick(c)}</li>)}
            </ul>
          </div>
        </div>
      )
    case 'tip':
      return (
        <div className="flex gap-3 rounded-2xl bg-[#161616] p-4 text-white">
          <Lightbulb className="mt-0.5 size-5 shrink-0 text-[#F2B300]" />
          <p className="text-sm leading-relaxed">{pick(b.text)}</p>
        </div>
      )
    case 'template':
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <BlockTitle title={b.title} />
            <CopyButton text={b.text} />
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap rounded-2xl border bg-muted/50 p-4 font-mono text-[13px] leading-relaxed">{b.text}</pre>
        </div>
      )
    case 'table':
      return (
        <div className="overflow-hidden rounded-2xl border">
          {(b.head[0].en || b.head[1].en) && (
            <div className="grid grid-cols-[7.5rem_1fr] gap-3 bg-muted/60 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-muted-foreground sm:grid-cols-[10rem_1fr]">
              <span>{pick(b.head[0])}</span>
              <span>{pick(b.head[1])}</span>
            </div>
          )}
          <div className="divide-y">
            {b.rows.map(([k, v]) => (
              <div key={k.en + v.en} className="grid grid-cols-[7.5rem_1fr] gap-3 px-4 py-3 text-sm sm:grid-cols-[10rem_1fr]">
                <span className="font-bold">{pick(k)}</span>
                <span className="leading-relaxed text-muted-foreground">{pick(v)}</span>
              </div>
            ))}
          </div>
        </div>
      )
    case 'compare':
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          {[{ side: b.left, good: false }, { side: b.right, good: true }].map(({ side, good }) => (
            <div key={side.title.en} className={cn('space-y-2 rounded-2xl border p-4', good ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-primary/30 bg-primary/5')}>
              <p className={cn('flex items-center gap-1.5 text-sm font-extrabold', good ? 'text-emerald-700 dark:text-emerald-400' : 'text-primary')}>
                {good ? <Check className="size-4" /> : <X className="size-4" />} {pick(side.title)}
              </p>
              {side.items.map((x) => <p key={x.en} className="text-sm leading-relaxed">{pick(x)}</p>)}
            </div>
          ))}
        </div>
      )
    case 'files':
      return (
        <div className="space-y-3">
          <BlockTitle title={b.title} />
          <div className="grid gap-3 sm:grid-cols-2">
            {b.items.map((f) => (
              <a key={f.href} href={f.href} target="_blank" rel="noopener" className="flex items-start gap-3 rounded-2xl border bg-background p-4 transition hover:border-primary/40">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Download className="size-5" /></span>
                <span className="min-w-0">
                  <span className="block font-bold leading-snug">{pick(f.title)}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{pick(f.note)} · PDF</span>
                </span>
              </a>
            ))}
          </div>
        </div>
      )
  }
}

/** /work/remote/:slug and /work/remote/:slug/:chapter: one site's guide, one page at a time. */
export function RemoteSitePage() {
  const t = useT()
  const pick = usePick()
  const { slug = '', chapter = '' } = useParams()
  const remote = useRemoteSites()
  const found = remoteSite(slug)
  const hidden = !!found && (!remote.on || !remote.isVisible(found))
  const site = found && (!hidden || isStaff()) ? found : undefined
  const pages = site ? chapters(site) : []
  const at = chapter ? pages.findIndex((c) => c.slug === chapter) : 0
  const page = pages[at]
  useSeo(
    site && page
      ? {
          title: at === 0 ? `${site.name}: how to work from Ethiopia` : `${site.name}: ${page.title.en}`,
          description: at === 0 ? `${site.tagline.en} Who can work, skills, sign-up and getting paid in Ethiopia.` : `${page.lead?.en ?? site.tagline.en} Part ${at + 1} of ${pages.length} of the ${site.name} guide.`,
        }
      : null,
    site && page ? `/work/remote/${site.slug}${at === 0 ? '' : `/${page.slug}`}` : undefined,
  )
  useEffect(() => {
    window.scrollTo({ top: 0 })
    // keep the current page visible in the swipe row on phones
    document.querySelector('[data-guide-pages] [aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [slug, chapter])
  if (!remote.loaded && found && !isStaff()) return null
  if (!site || !page) return <NotFoundPage />

  const href = (i: number) => `/work/remote/${site.slug}${i === 0 ? '' : `/${pages[i].slug}`}`
  const prev = at > 0 ? at - 1 : null
  const next = at < pages.length - 1 ? at + 1 : null
  const same = remote.sites.filter((s) => s.group === site.group && s.slug !== site.slug)
  const more = [...same, ...remote.sites.filter((s) => s.group !== site.group)].slice(0, 3)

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
      {hidden && <StaffNote text={t('Hidden from visitors. You see it because you are signed in to the admin. Show it in Admin → Work from home.')} />}
      <section className="bg-[#161616] text-white">
        <div className="gifaata-band h-3" aria-hidden />
        <div className="mx-auto max-w-5xl space-y-4 px-4 py-7 sm:px-6">
          <Link to="/work/remote" className="inline-flex items-center gap-1 text-sm font-semibold text-white/70 hover:text-white">
            <ArrowLeft className="size-4" /> {t('Work from home')}
          </Link>
          <div className="flex items-center gap-4">
            <SiteBadge site={site} size="lg" />
            <div className="min-w-0">
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{site.name}</h1>
              <p className="text-[#F8D35A]">{pick(site.kind)} · {pick(LEVEL[site.level])}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {open}
            <span className="text-xs text-white/60">{t('Checked by Sodo Gebeya on {date}', { date: site.checked })}</span>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-white/70">
              <span>{t('Page {n} of {total}', { n: at + 1, total: pages.length })}</span>
              <span>{pick(page.title)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-[#F2B300] transition-all" style={{ width: `${((at + 1) / pages.length) * 100}%` }} />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[15rem_1fr]">
        {/* the pages of this guide: a row to swipe on phones, a list beside the page on big screens */}
        <nav data-guide-pages aria-label={t('Pages of this guide')} className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
          <ol className="flex gap-2 lg:sticky lg:top-4 lg:flex-col lg:gap-1">
            {pages.map((c, i) => (
              <li key={c.slug} className="shrink-0">
                <Link
                  to={href(i)}
                  aria-current={i === at ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold transition lg:rounded-xl lg:border-transparent lg:py-2',
                    i === at ? 'border-primary bg-primary text-primary-foreground' : i < at ? 'bg-card text-foreground lg:bg-transparent' : 'bg-card text-muted-foreground hover:text-foreground lg:bg-transparent',
                  )}
                >
                  <span className={cn('flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold', i === at ? 'bg-white/25' : i < at ? 'bg-primary/15 text-primary' : 'bg-muted')}>
                    {i < at ? <Check className="size-3" /> : i + 1}
                  </span>
                  <span className="whitespace-nowrap lg:whitespace-normal">{pick(c.title)}</span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>

        <article className="min-w-0 space-y-5">
          <header className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary">{t('Page {n} of {total}', { n: at + 1, total: pages.length })}</p>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{pick(page.title)}</h2>
            {page.lead && <p className="text-lg leading-relaxed text-muted-foreground">{pick(page.lead)}</p>}
          </header>
          <div className="space-y-5 rounded-2xl border bg-card p-5 sm:p-6">
            {page.blocks.map((b, i) => <GuideBlock key={i} b={b} />)}
          </div>

          {page.slug === 'create-account' && <div>{open}</div>}

          <div className="grid grid-cols-2 gap-3">
            {prev !== null ? (
              <Link to={href(prev)} className="flex flex-col rounded-2xl border bg-card p-4 transition hover:border-primary/40">
                <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground"><ArrowLeft className="size-3.5" /> {t('Previous')}</span>
                <span className="mt-1 font-bold leading-snug">{pick(pages[prev].title)}</span>
              </Link>
            ) : <span />}
            {next !== null ? (
              <Link to={href(next)} className="flex flex-col items-end rounded-2xl border border-primary/30 bg-primary/5 p-4 text-right transition hover:border-primary">
                <span className="flex items-center gap-1 text-xs font-semibold text-primary">{t('Next')} <ArrowRight className="size-3.5" /></span>
                <span className="mt-1 font-bold leading-snug">{pick(pages[next].title)}</span>
              </Link>
            ) : (
              <Link to="/work/my-cv" className="flex flex-col items-end rounded-2xl bg-[#161616] p-4 text-right text-white">
                <span className="text-xs font-semibold text-[#F2B300]">{t('You finished the guide')}</span>
                <span className="mt-1 font-bold leading-snug">{t('Make my free CV')}</span>
              </Link>
            )}
          </div>

          {next === null && (
            <>
              <CvBox />
              {more.length > 0 && (
                <section className="space-y-3 pt-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="text-lg font-extrabold">{t('More sites like this')}</h2>
                    <Link to="/work/remote" className="text-sm font-bold text-primary">{t('See all {n} sites', { n: remote.sites.length })}</Link>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    {more.map((s) => <SiteCard key={s.slug} site={s} />)}
                  </div>
                </section>
              )}
            </>
          )}

          <p className="border-t pt-4 text-sm text-muted-foreground">
            {t('Rules and fees can change. We check them, but always read the official site.')}{' '}
            {site.sources.map((u, n) => (
              <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">{t('Source')} {n + 1}{n < site.sources.length - 1 ? ', ' : ''}</a>
            ))}
          </p>
        </article>
      </div>
    </>
  )
}
