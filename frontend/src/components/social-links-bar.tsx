import { useFeatures } from '@/lib/features'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'

/**
 * Social links for the footer (dark) and for shop and product pages (light). Shows nothing unless a platform is
 * switched on in Admin → Features. Pills are 44 px tall (easy to tap) and scroll sideways on phones.
 */
export function SocialLinksBar({ variant }: { variant: 'footer' | 'inline' }) {
  const t = useT()
  const { social } = useFeatures()
  if (social.length === 0) return null
  const footer = variant === 'footer'
  return (
    <nav aria-label={t('Follow us')} className={cn(footer ? '' : 'my-6 rounded-2xl border bg-card p-4')}>
      {!footer && <p className="mb-3 font-bold">{t('Follow Sodo Gebeya')}</p>}
      <ul className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
        {social.map((s) => (
          <li key={s.key} className="shrink-0 snap-start">
            <a
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${s.label} (${t('opens in a new tab')})`}
              className={cn(
                'inline-flex h-11 items-center gap-2 rounded-full pl-1.5 pr-4 text-sm font-semibold transition-colors',
                footer ? 'border border-white/25 text-white hover:bg-white/10' : 'border bg-background hover:bg-muted',
              )}
            >
              <span aria-hidden className="grid size-8 place-items-center rounded-full text-[11px] font-black uppercase text-white" style={{ background: s.color }}>
                {s.mark}
              </span>
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
