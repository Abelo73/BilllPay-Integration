import { ArrowRight, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'

import { useT } from '@/lib/i18n'
import { useRemoteSites } from '@/lib/remote-visibility'

/**
 * A slim "what's new" bar above the header on every public page. Change NEWS for the next big feature: a new id
 * shows the bar again to people who closed the old one. Hidden on the page it points to.
 */
const NEWS = {
  id: 'work-from-home-2026-11',
  text: 'Work from home: {n} websites to earn online, with free step-by-step guides',
  short: 'Earn online: {n} work-from-home guides',
  cta: 'See them',
  to: '/work/remote',
}
const KEY = 'sg-news-closed'

function closed() {
  try {
    return localStorage.getItem(KEY) === NEWS.id
  } catch {
    return false
  }
}

export function NewsBar() {
  const t = useT()
  const { pathname } = useLocation()
  const [hidden, setHidden] = useState(closed)
  const remote = useRemoteSites()
  // the news is about Work from home: hidden while that section is off
  if (hidden || pathname.startsWith(NEWS.to) || !remote.loaded || !remote.on) return null
  const n = remote.sites.length
  return (
    <div className="relative bg-[#161616] text-white print:hidden">
      <Link to={NEWS.to} className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-10 py-2 text-sm">
        <span className="shrink-0 rounded-full bg-[#F2B300] px-2 py-0.5 text-[10px] font-extrabold tracking-[0.08em] text-[#161616]">{t('NEW')}</span>
        <span className="truncate font-medium">
          <span className="hidden sm:inline">{t(NEWS.text, { n })}</span>
          <span className="sm:hidden">{t(NEWS.short, { n })}</span>
        </span>
        <span className="hidden shrink-0 items-center gap-1 font-bold text-[#F2B300] sm:inline-flex">{t(NEWS.cta)} <ArrowRight className="size-3.5" /></span>
      </Link>
      <button
        type="button"
        aria-label={t('Close')}
        onClick={() => {
          try {
            localStorage.setItem(KEY, NEWS.id)
          } catch {
            /* private mode: it just shows again next time */
          }
          setHidden(true)
        }}
        className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
      >
        <X className="size-4" />
      </button>
    </div>
  )
}
