import { sessionToken } from '@/store/session'

/**
 * Counts visits for the team's Traffic page: each page opened and each search, sent to our own server only (no
 * Google, no third party). A phone keeps a random id; a visit ends after 30 minutes without activity. Where the visit
 * came from (a tracked link's ?src= or ?ref=, the page that linked here) is sent with every event; the server decides
 * once per visit.
 */
const VISITOR = 'sg-visitor'
const VISIT = 'sg-visit'
const IDLE_MS = 30 * 60 * 1000

type Visit = { id: string; last: number; newVisitor: boolean; src?: string; campaign?: string; invite?: string; referrer?: string }

const uuid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
      })

function read<T>(key: string, store: Storage): T | null {
  try {
    return JSON.parse(store.getItem(key) ?? 'null') as T | null
  } catch {
    return null
  }
}
function write(key: string, value: unknown, store: Storage) {
  try {
    store.setItem(key, JSON.stringify(value))
  } catch {
    // storage blocked: the visit still counts, as a new one each page
  }
}

/** This phone's id, kept until the browser's data is cleared. */
export function visitorId(): string {
  const existing = read<string>(VISITOR, localStorage)
  if (existing) return existing
  const id = uuid()
  write(VISITOR, id, localStorage)
  return id
}

function currentVisit(): Visit {
  const now = Date.now()
  const known = read<Visit>(VISIT, localStorage)
  const params = new URLSearchParams(window.location.search)
  const tag = params.get('src') ?? params.get('ref') ?? params.get('utm_source') ?? undefined
  const campaign = params.get('c') ?? params.get('utm_campaign') ?? undefined
  const invite = params.get('invite') ?? undefined
  // a new visit after 30 idle minutes, or when the person arrives again from a new link
  const sameLink = (!tag || tag === known?.src) && (!invite || invite === known?.invite)
  if (known && now - known.last < IDLE_MS && sameLink) {
    known.last = now
    write(VISIT, known, localStorage)
    return known
  }
  const isNew = !read<string>(VISITOR, localStorage)
  const visit: Visit = { id: uuid(), last: now, newVisitor: isNew, src: tag, campaign, invite, referrer: document.referrer || undefined }
  write(VISIT, visit, localStorage)
  return visit
}

function send(body: Record<string, unknown>) {
  const token = sessionToken()
  void fetch('/api/visit', {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  }).catch(() => undefined)
}

function base() {
  const visit = currentVisit()
  return {
    visitId: visit.id,
    visitorId: visitorId(),
    newVisitor: visit.newVisitor,
    src: visit.src,
    campaign: visit.campaign,
    invite: visit.invite,
    referrer: visit.referrer,
  }
}

/** The team's own pages are not counted. */
const skip = () => window.location.pathname.startsWith('/admin')

let lastPage = ''
export function trackPage() {
  if (skip()) return
  const path = window.location.pathname + window.location.search
  if (path === lastPage) return
  lastPage = path
  send({ ...base(), kind: 'PAGE', path })
}

let lastSearch = ''
export function trackSearch(term: string, results: number) {
  if (skip()) return
  const key = `${term.trim().toLowerCase()}|${results}`
  if (!term.trim() || key === lastSearch) return
  lastSearch = key
  send({ ...base(), kind: 'SEARCH', path: window.location.pathname, term: term.trim(), results })
}
