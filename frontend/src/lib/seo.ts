import { useEffect } from 'react'
import { useLocation } from 'react-router'

/**
 * The page's head for Google and for link previews: title, description, canonical link and whether search engines
 * may list it. Product and shop pages also get this from the server before any JavaScript runs (SeoController via
 * nginx), so Telegram and Facebook previews show the item; this keeps the head right while people move around the
 * app, and Google, which runs the JavaScript, sees the same.
 */

export const SITE = 'https://sodogebeya.blinkethio.com'
const NAME = 'Sodo Gebeya'
const DEFAULT_DESCRIPTION =
  'Sodo Gebeya, the first online market of Wolaita Sodo: buy and sell with local shops and people, find work and hire skilled workers. Free to join.'

export type Seo = {
  /** the page's own title; " | Sodo Gebeya" is added */
  title?: string
  description?: string
  /** an absolute or site path for the preview picture */
  image?: string | null
  /** keep this page out of search results (private or one-off pages) */
  noindex?: boolean
}

/** Fixed pages. Anything not listed and not below is a normal page with the site's own title. */
const PAGES: Record<string, Seo> = {
  '/': { title: 'The first online market of Wolaita Sodo', description: DEFAULT_DESCRIPTION },
  '/categories': { title: 'All categories', description: 'Phones, clothes, food, furniture, cars, houses and more from shops and people in Wolaita Sodo.' },
  '/about': { title: 'About us', description: 'Who built Sodo Gebeya, why, and how it helps buyers and sellers in Wolaita Sodo.' },
  '/privacy': { title: 'Privacy', description: 'What Sodo Gebeya keeps, why, who can see it and how to ask for a copy or deletion.' },
  '/help': { title: 'Help', description: 'Forgot your password, locked out, or need anything? Get help from the Sodo Gebeya team.' },
  '/sell': { title: 'Sell on Sodo Gebeya', description: 'Open your free shop or sell as yourself in Wolaita Sodo. Post an item in four taps.' },
  '/services': { title: 'Services and skilled workers', description: 'Find electricians, tutors, builders, drivers and other skilled workers in Wolaita Sodo.' },
  '/work': { title: 'Jobs in Wolaita Sodo', description: 'Find work or hire people in Wolaita Sodo. Post a job or show your CV for free.' },
  '/invite': { title: 'Invite friends', description: 'Bring your friends to Sodo Gebeya, the online market of Wolaita Sodo.' },
  '/login': { title: 'Sign in', noindex: true },
  '/register': { title: 'Create your account', description: 'Join Sodo Gebeya for free: buy, sell and chat with people in Wolaita Sodo.' },
}

/** Pages that belong to one person, or that set their own head. */
const PRIVATE = /^\/(account|chats|notifications|checkout|orders|rider|problems|searches|favourites|jobs|pro|seller|welcome|forgot-password|qr|work\/(profile|my-cv|applications|cv|post|employer))(\/|$)/
const OWN_HEAD = /^\/(product|shops)\/|^\/shop$/

function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = value
}

function setCanonical(href: string | null) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!href) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement('link')
    el.rel = 'canonical'
    document.head.appendChild(el)
  }
  el.href = href
}

/** Writes the head. {@code path} is the clean address of the page (no tracking bits), used for the canonical link. */
export function applySeo(seo: Seo, path: string) {
  const title = seo.title ? `${seo.title} | ${NAME}` : `${NAME}: buy and sell in Wolaita Sodo`
  const description = seo.description ?? DEFAULT_DESCRIPTION
  const url = SITE + path
  document.title = title
  setMeta('name', 'description', description)
  setMeta('property', 'og:title', title)
  setMeta('property', 'og:description', description)
  setMeta('property', 'og:url', url)
  if (seo.image) setMeta('property', 'og:image', seo.image.startsWith('http') ? seo.image : SITE + seo.image)
  setMeta('name', 'robots', seo.noindex ? 'noindex, follow' : 'index, follow')
  setCanonical(seo.noindex ? null : url)
}

/** For a page that knows its own head (product, shop, search). Pass null while its data loads. */
export function useSeo(seo: Seo | null, path?: string) {
  const { pathname } = useLocation()
  const key = seo ? JSON.stringify(seo) : ''
  useEffect(() => {
    if (seo) applySeo(seo, path ?? pathname)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, path, pathname])
}

/** Mounted once in the site layout: the head for every page that does not set its own. */
export function RouteSeo() {
  const { pathname } = useLocation()
  useEffect(() => {
    const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
    if (OWN_HEAD.test(clean)) return
    const fixed = PAGES[clean]
    if (fixed) applySeo(fixed, clean)
    else if (PRIVATE.test(clean)) applySeo({ noindex: true }, clean)
    else applySeo({}, clean)
  }, [pathname])
  return null
}
