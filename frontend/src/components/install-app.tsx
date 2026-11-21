import { ArrowDown, CheckCircle2, Download, Share, Smartphone, Wifi, X, Zap } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'

import { Button } from '@/components/ui/button'
import { useT } from '@/lib/i18n'
import { canInstall, isInstalled, promptInstall, subscribeInstall } from '@/lib/pwa'
import { cn } from '@/lib/utils'

/** After "Not now" the banner stays away for a week. */
const DISMISS_KEY = 'install-dismissed'
const WEEK_MS = 7 * 24 * 60 * 60 * 1000

function dismissedRecently(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY))
    return Number.isFinite(at) && at > 0 && Date.now() - at < WEEK_MS
  } catch {
    return false
  }
}

function rememberDismiss() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
  } catch {
    // storage blocked: the banner may come back next visit
  }
}

/** iPhone and iPad: Apple does not offer an install button, so we show the steps instead. */
function isIos(): boolean {
  return typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent)
}

/**
 * How the app can be installed here: 'native' (the browser offers an Install button: Android Chrome, desktop Chrome or
 * Edge), 'ios' (show the Add to Home Screen steps), or null (already installed, or not possible here).
 */
function useInstallMode(): 'native' | 'ios' | null {
  const native = useSyncExternalStore(subscribeInstall, canInstall, () => false)
  if (isInstalled()) return null
  if (native) return 'native'
  if (isIos()) return 'ios'
  return null
}

function IosSteps() {
  const t = useT()
  return (
    <ol className="mt-3 space-y-2 text-sm">
      <li className="flex items-center gap-2">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">1</span>
        <span>
          {t('Tap the')} <Share className="inline size-4 align-text-bottom" /> {t('Share button at the bottom of Safari.')}
        </span>
      </li>
      <li className="flex items-center gap-2">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">2</span>
        <span>{t('Choose “Add to Home Screen”.')}</span>
      </li>
      <li className="flex items-center gap-2">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">3</span>
        <span>{t('Tap “Add”. Sodo Gebeya opens from your home screen.')}</span>
      </li>
    </ol>
  )
}

/** The install card at the bottom of the site: stays available after the banner is dismissed. */
export function InstallApp({ className }: { className?: string }) {
  const t = useT()
  const mode = useInstallMode()
  if (!mode) return null
  return (
    <div className={cn('rounded-2xl border bg-accent p-3 text-accent-foreground', className)}>
      <div className="flex items-center gap-3">
        <img src="/icons/icon-192.png" alt="" className="size-10 rounded-xl" />
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-bold">{t('Get the Sodo Gebeya app')}</p>
          <p className="text-xs opacity-80">{t('Opens from your home screen, works on slow connections. Free, no Play Store needed.')}</p>
        </div>
        {mode === 'native' && (
          <Button size="sm" className="h-10 shrink-0" onClick={() => void promptInstall()}>
            <Download /> {t('Install')}
          </Button>
        )}
      </div>
      {mode === 'ios' && <IosSteps />}
    </div>
  )
}

/** Interest before asking: about 2 minutes of browsing (only while the page is visible) or 3 products looked at. */
const ENGAGE_KEY = 'install-engagement'
const ENGAGED_MS = 2 * 60 * 1000
const PRODUCTS_SEEN = 3
const TICK_MS = 5000
/** Never interrupt someone paying, signing in or writing to a seller. */
const QUIET_PATHS = ['/checkout', '/auth', '/login', '/forgot-password', '/chat', '/admin', '/seller']

type Engagement = { ms: number; products: string[] }

function readEngagement(): Engagement {
  try {
    const e = JSON.parse(localStorage.getItem(ENGAGE_KEY) ?? '') as Engagement
    return { ms: Number(e.ms) || 0, products: Array.isArray(e.products) ? e.products.slice(-10) : [] }
  } catch {
    return { ms: 0, products: [] }
  }
}

function saveEngagement(e: Engagement) {
  try {
    localStorage.setItem(ENGAGE_KEY, JSON.stringify(e))
  } catch {
    // storage blocked: interest is counted for this visit only
  }
}

/**
 * The install prompt, shown once someone is clearly interested: after about 2 minutes of browsing or 3 products
 * looked at (counted across visits on this phone), never on checkout, sign-in, chat or the seller and admin pages.
 * A bottom sheet on a phone, a card on a computer. Not again for a week after "Not now".
 */
export function InstallBanner() {
  const t = useT()
  const mode = useInstallMode()
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!mode || dismissedRecently()) return
    let engagement = readEngagement()
    const due = () => engagement.ms >= ENGAGED_MS || engagement.products.length >= PRODUCTS_SEEN
    const tick = () => {
      if (document.visibilityState !== 'visible') return
      const path = window.location.pathname
      engagement = { ...engagement, ms: engagement.ms + TICK_MS }
      if (path.startsWith('/product/') && !engagement.products.includes(path)) {
        engagement = { ...engagement, products: [...engagement.products, path] }
      }
      saveEngagement(engagement)
      if (due() && !QUIET_PATHS.some((q) => path.startsWith(q))) setOpen(true)
    }
    const id = window.setInterval(tick, TICK_MS)
    return () => window.clearInterval(id)
  }, [mode])

  if (done) {
    return (
      <div role="status" className="fixed inset-x-3 bottom-20 z-40 flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-xl md:inset-x-auto md:bottom-6 md:right-6 md:w-96">
        <CheckCircle2 className="size-8 shrink-0 text-success" />
        <div className="text-sm">
          <p className="font-bold">{t('Sodo Gebeya is installed')}</p>
          <p className="text-muted-foreground">{t('Find it on your home screen next time.')}</p>
        </div>
      </div>
    )
  }
  if (!open || !mode) return null
  const close = () => {
    rememberDismiss()
    setOpen(false)
  }
  const install = async () => {
    const installed = await promptInstall()
    if (installed) {
      setOpen(false)
      setDone(true)
      window.setTimeout(() => setDone(false), 5000)
    } else close()
  }

  return (
    <div
      role="dialog"
      aria-label={t('Install the app')}
      className="fixed inset-x-0 bottom-0 z-50 overflow-hidden rounded-t-3xl border-t bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_40px_-12px_rgb(0_0_0/0.35)] animate-in slide-in-from-bottom-10 duration-300 md:inset-x-auto md:bottom-6 md:right-6 md:w-[26rem] md:rounded-3xl md:border"
    >
      <div className="gifaata-band h-1.5" aria-hidden />
      <div className="p-5">
        <div className="flex items-start gap-4">
          <div className="relative shrink-0">
            <img src="/icons/icon-192.png" alt="" className="size-16 rounded-2xl shadow-md" />
            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground">
              {t('Free')}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold leading-tight">{t('Sodo Gebeya on your phone')}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t('Install the app in one tap. No Play Store, no big download.')}</p>
          </div>
          <button type="button" onClick={close} aria-label={t('Not now')} className="-mr-2 -mt-2 grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-accent">
            <X className="size-5" />
          </button>
        </div>

        <ul className="mt-4 space-y-2.5 text-sm">
          <li className="flex items-center gap-3"><span className="grid size-8 place-items-center rounded-full bg-primary/10 text-primary"><Zap className="size-4" /></span>{t('Opens in one tap from your home screen')}</li>
          <li className="flex items-center gap-3"><span className="grid size-8 place-items-center rounded-full bg-primary/10 text-primary"><Wifi className="size-4" /></span>{t('Works on slow connections')}</li>
          <li className="flex items-center gap-3"><span className="grid size-8 place-items-center rounded-full bg-primary/10 text-primary"><Smartphone className="size-4" /></span>{t('Takes almost no space on your phone')}</li>
        </ul>

        {mode === 'native' ? (
          <div className="mt-5 flex flex-col gap-2">
            <Button className="h-12 rounded-xl text-base font-bold" onClick={() => void install()}>
              <Download className="size-5" /> {t('Install, free')}
            </Button>
            <Button variant="ghost" className="h-10 text-muted-foreground" onClick={close}>
              {t('Not now')}
            </Button>
          </div>
        ) : (
          <>
            <div className="mt-4 rounded-2xl bg-muted p-3">
              <p className="text-sm font-semibold">{t('On iPhone, in Safari:')}</p>
              <IosSteps />
            </div>
            {/* Safari's share button is at the bottom middle of the screen on an iPhone */}
            <div className="mt-2 flex justify-center text-primary md:hidden" aria-hidden>
              <ArrowDown className="size-6 animate-bounce" />
            </div>
            <Button variant="ghost" className="mt-1 h-10 w-full text-muted-foreground" onClick={close}>
              {t('Not now')}
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
