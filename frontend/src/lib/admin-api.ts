import { ApiError, type Page } from '@/lib/api'
import type { MyShop } from '@/lib/seller-api'
import type { SpecField, SpecType, Specs } from '@/lib/specs-api'
import { type SupportMessage, uploadSupportFile } from '@/lib/support-api'
import type { Session } from '@/store/session'

const STAFF_KEY = 'tenashop-staff-session'

export type StaffSession = Session

function readStaff(): StaffSession | null {
  try {
    const raw = localStorage.getItem(STAFF_KEY)
    const s = raw ? (JSON.parse(raw) as StaffSession) : null
    return s && new Date(s.expiresAt).getTime() > Date.now() ? s : null
  } catch {
    return null
  }
}

/** The staff member's sign-in, kept apart from any customer session in the same browser. */
export const adminToken = {
  get() {
    return readStaff()?.token ?? null
  },
  session: readStaff,
  set(session: StaffSession) {
    try {
      localStorage.setItem(STAFF_KEY, JSON.stringify(session))
    } catch {
      /* private mode: the session lasts until reload */
    }
  },
  clear() {
    try {
      localStorage.removeItem(STAFF_KEY)
    } catch {
      /* ignore */
    }
  },
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = adminToken.get()
  const res = await fetch(`/api/admin${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  })
  if (res.status === 401 && path !== '/auth/login' && path !== '/auth/verify') {
    adminToken.clear()
    window.location.assign(`/admin/login?next=${encodeURIComponent(window.location.pathname)}`)
  }
  if (!res.ok) {
    throw new ApiError(res.status, await res.json().catch(() => ({})))
  }
  return res.json() as Promise<T>
}

const qs = (params: Record<string, string | number | undefined>) => {
  const s = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') s.set(k, String(v))
  return s.toString()
}

export type BillPayEnv = 'SANDBOX' | 'LIVE'

export type BillPayEnvStatus = {
  baseUrl: string
  apiKeyConfigured: boolean
  apiKeyHint: string | null
  webhookSecretConfigured: boolean
  /** what stops this environment from being used; empty when ready */
  problems: string[]
}

export type BillPayModeStatus = {
  mode: BillPayEnv
  changedBy: string | null
  changedAt: string | null
  /** set when live was selected but isn't safe, so the shop fell back to the sandbox */
  fallbackReason: string | null
  environments: Record<BillPayEnv, BillPayEnvStatus>
}

export type AdminConfig = {
  mode: BillPayModeStatus
  billpayBaseUrl: string
  sandbox: boolean
  apiKeyConfigured: boolean
  apiKeyHint: string | null
  webhookVerification: 'NONE' | 'HMAC_SHA256'
  webhookSecretConfigured: boolean
  webhookSignatureHeader: string
  webhookPath: string
  publicBaseUrl: string
  reconcileAfter: string
  paymentExpiry: string
}

export type Dashboard = {
  sandbox: boolean
  paidVolume: number
  ordersByStatus: Record<string, number>
  paymentSuccessRate: number | null
  failuresByReason: Record<string, number>
  pendingPayments: number
  webhooksAwaitingProcessing: number
}

export type OrderRow = {
  id: string
  orderNumber: string
  status: string
  fulfilmentStatus: string | null
  total: number
  currency: string
  customerName: string
  customerPhone: string
  deliveryCity: string | null
  createdAt: string
  paidAt: string | null
  environment: BillPayEnv
  /** CASH = paid to the seller at the door (cash on delivery) */
  paymentMethod: 'BILLPAY' | 'CASH'
}

export type DeliveryDetail = {
  address: string | null
  /** Area of Sodo picked at checkout (M21) */
  area?: string | null
  city: string | null
  notes: string | null
  subtotal: number
  discountCode: string | null
  discountAmount: number
  deliveryFee: number
  fulfilmentStatus: string | null
  nextSteps: string[]
  trackingNote: string | null
  shippedAt: string | null
  deliveredAt: string | null
  cancelledAt: string | null
}

export type Attempt = {
  id: string
  orderNumber: string | null
  attemptNo: number
  merchantReference: string
  idempotencyKey: string
  billpayPaymentId: string | null
  checkoutUrl: string | null
  status: string
  amount: number
  refundable: number | null
  paymentMethod: string | null
  reasonCode: string | null
  error: string | null
  requestPayload: string | null
  responsePayload: string | null
  expiresAt: string | null
  lastCheckedAt: string | null
  createdAt: string
}

export type Webhook = {
  id: number
  billpayEventId: string | null
  billpayPaymentId: string | null
  merchantReference: string | null
  eventType: string | null
  reportedStatus: string | null
  signatureValid: boolean | null
  signatureScheme: string | null
  status: string
  error: string | null
  headers: string | null
  payload: string
  receivedAt: string
  processedAt: string | null
}

export type Refund = {
  id: string
  orderNumber: string | null
  merchantReference: string
  billpayRefundId: string | null
  amount: number
  currency: string
  reason: string | null
  status: string
  reasonCode: string | null
  external: boolean
  error: string | null
  requestPayload: string | null
  responsePayload: string | null
  /** BillPay's own status in its last answer, e.g. UNDER_REVIEW */
  billpayStatus?: string | null
  createdAt: string
  updatedAt: string
  /** calls made to BillPay so far */
  attempts?: number
  /** when it is sent again on its own; null = it won't be */
  nextTryAt?: string | null
  /** plain words for staff: why it waits for them */
  needsStaffWhy?: string | null
  manualReference?: string | null
  staffNote?: string | null
  handledBy?: string | null
  stuckAlertedAt?: string | null
}

export type RefundAttempt = {
  id: string
  attemptNo: number
  idempotencyKey: string
  outcome: 'ACCEPTED' | 'REFUSED' | 'NO_ANSWER'
  httpStatus: number | null
  reasonCode: string | null
  error: string | null
  responsePayload: string | null
  createdAt: string
}

export type TimelineEvent = {
  id: number
  type: string
  fromStatus: string | null
  toStatus: string | null
  detail: string | null
  createdAt: string
}

export type NotificationRow = {
  id: number
  kind: string
  orderNumber: string | null
  recipient: string
  subject: string
  status: 'SENT' | 'FAILED' | 'SKIPPED' | 'SENDING'
  error: string | null
  createdAt: string
  sentAt: string | null
}

export type SmsRow = {
  id: number
  kind: string
  recipient: string
  body: string
  provider: string
  status: 'SENT' | 'FAILED' | 'LOGGED'
  error: string | null
  orderNumber: string | null
  createdAt: string
}

/** delivering=false: test mode (no AfroMessage token), messages are only logged. */
/** switchedOff: AfroMessage is set up but staff turned real sending off (Admin → Features) */
export type SmsSetup = { provider: string; delivering: boolean; sender: string | null; identifierSet: boolean; switchedOff?: boolean }

export type OrderDetail = {
  order: OrderRow
  customerEmail: string
  delivery: DeliveryDetail
  emails: NotificationRow[]
  items: { productId: number; productName: string; unitPrice: number; quantity: number; lineTotal: number }[]
  timeline: TimelineEvent[]
  attempts: Attempt[]
  refunds: Refund[]
  webhooks: Webhook[]
  /** One per seller (seller "Sodo Gebeya" = our own items) */
  parcels: ParcelRow[]
}

export type ParcelRow = {
  number: string
  parcelNo: number
  shopId: number | null
  seller: string
  itemsTotal: number
  discountShare: number
  deliveryFee: number
  fulfilmentStatus: string | null
  nextSteps: string[]
  trackingNote: string | null
  shippedAt: string | null
  deliveredAt: string | null
  cancelledAt: string | null
  /** "2 × Leather shoes" */
  items: string[]
  /** Rider on this parcel (M21) */
  riderId: number | null
  riderName: string | null
  /** Cash orders: what the buyer pays at the door for this parcel (null = paid online) */
  cashToCollect: number | null
  cashCollectedAt: string | null
}

export type CashCollected = { orderNumber: string; parcelNo: number; collected: number; commission: number; orderPaid: boolean }

/** Staff record the cash for one parcel of a cash-on-delivery order (marks it delivered, books the commission). */
export const cashReceived = (orderNumber: string, parcelNo: number) =>
  request<CashCollected>(`/orders/${encodeURIComponent(orderNumber)}/parcels/${parcelNo}/cash-received`, { method: 'POST' })

/** Moves one seller's parcel (staff can move any parcel). */
export const fulfilParcel = (orderNumber: string, parcelNo: number, status: string, note?: string) =>
  request<{ orderNumber: string; parcelNo: number; fulfilmentStatus: string }>(
    `/orders/${encodeURIComponent(orderNumber)}/parcels/${parcelNo}/fulfilment`,
    { method: 'POST', body: JSON.stringify({ status, note }) },
  )

export type AdminInvites = { totals: { joined: number; joinedThisMonth: number; inviters: number }; inviters: { userId: string; fullName: string; email: string | null; phone: string | null; code: string; joined: number; joinedThisMonth: number; lastJoinedAt: string }[]; referrals: { invitee: string; inviteePhone: string | null; inviter: string; inviterPhone: string | null; source: string | null; at: string }[] }

type Named = { name: string; visitors: number }
export type TrafficSummary = {
  days: number
  fullIpDays: number
  totals: { visitors: number; visits: number; pageviews: number; new_visitors: number; avg_seconds: number; signups: number; live_now: number }
  series: { at: string; visitors: number; visits: number; pageviews: number }[]
  sources: { source: string; visitors: number; visits: number; pageviews: number; signups: number }[]
  campaigns: { source: string; campaign: string; visitors: number; visits: number }[]
  referrers: { host: string; visitors: number }[]
  pages: { path: string; name: string | null; views: number; visitors: number }[]
  searches: { term: string; times: number; empty: number; results: number | null }[]
  emptySearches: { term: string; times: number }[]
  devices: Named[]; os: Named[]; browsers: Named[]; countries: Named[]
  cities: { name: string; country: string; visitors: number }[]
  invites: { code: string; inviter: string | null; visitors: number; visits: number; joined: number }[]
}
export type TrafficVisit = { id: string; started_at: string; last_seen_at: string; ip: string | null; ip_trimmed: boolean; country: string | null; region: string | null; city: string | null; source: string; campaign: string | null; referrer_host: string | null; landing_path: string | null; invite_code: string | null; device: string | null; os: string | null; browser: string | null; pages: number; new_visitor: boolean; user_name: string | null; user_phone: string | null; visits_by_this_phone: number }
export type TrafficEvent = { at: string; kind: 'PAGE' | 'SEARCH'; path: string | null; term: string | null; results: number | null; name: string | null }

export type PersonRow = { id: string; avatar_key: string | null; avatar_live_at: string | null; full_name: string; phone: string | null; email: string | null; created_at: string; last_seen: string | null; enabled: boolean; language: string
  google: boolean; phone_verified: boolean; email_verified: boolean; visits: number; messages: number; messages_in_period: number; conversations: number
  shop_name: string | null; shop_slug: string | null; shop_status: string | null; listings: number; orders: number; paid_orders: number; favourites: number
  invited: number; invited_by: string | null; first_source: string | null; telegram: boolean; pro: boolean; cv: boolean }
export type PeopleSummary = {
  totals: { customers: number; new_customers: number; active: number; chatting: number; sellers: number; sellers_with_listings: number; buyers: number; telegram: number; inactive: number }
  signups: { day: string; people: number }[]
  methods: { method: string; people: number }[]
  topChatters: { id: string; full_name: string; shop_name: string | null; messages: number; conversations: number }[]
  chats: { messages: number; conversations: number; new_conversations: number }
  activeDaily: { day: string; people: number }[]
  mix: { sellers: number; buyers: number; browsing: number }
  sources: { source: string; people: number }[]
}
export type PersonDetail = {
  person: PersonRow
  logins: { created_at: string; success: boolean; reason: string | null; portal: string; ip: string | null; device: string | null }[]
  visits: { id: string; started_at: string; last_seen_at: string; source: string; campaign: string | null; pages: number; device: string | null; os: string | null; browser: string | null; city: string | null; country: string | null; ip: string | null; ip_trimmed: boolean }[]
  conversations: { id: number; created_at: string; last_message_at: string | null; my_side: 'buyer' | 'seller'; other_party: string; product: string | null; messages: number; my_messages: number; blocked: boolean }[]
  orders: { order_number: string; status: string; total: number; currency: string; created_at: string; paid_at: string | null }[]
  listings: { name: string; slug: string; price: number; active: boolean; created_at: string }[]
  invited: { full_name: string; source: string | null; created_at: string }[]
  jobs: { applications: number; posts: number }
}

export type SupportRequest = { id: number; topic: string; full_name: string; phone: string; email: string | null; message: string | null; status: 'OPEN' | 'DONE'
  note: string | null; done_by: string | null; created_at: string; account_id: string | null; account_name: string | null; account_enabled: boolean | null; account_locked: boolean | null; account_role: string | null }

export type AnnouncementDraft = { subject: string; headline: string; body: string; headlineAm: string; bodyAm: string; ctaLabel: string; ctaUrl: string; imageUrl: string }
export type AnnouncementSent = {
  id: number; subject: string; headline: string; audience: number; sent: number; failed: number; skipped: number
  status: 'SENDING' | 'DONE'; createdBy: string | null; createdAt: string; finishedAt: string | null
}
export type AnnouncementOverview = { audience: { members: number; withEmail: number; optedOut: number; willGet: number }; sent: AnnouncementSent[] }

export type DigestMode = 'OFF' | 'DAILY' | 'WEEKLY'
export type DigestStatus = { mode: DigestMode; next: { since: string; until: string; products: number; shops: number }; lastUntil: string | null; schedule: string }

export const adminApi = {
  digest: () => request<DigestStatus>('/announcements/digest'),
  digestMode: (mode: DigestMode) => request<DigestStatus>(`/announcements/digest/mode?mode=${mode}`, { method: 'POST' }),
  digestPreview: () => request<{ empty: boolean; html?: string }>('/announcements/digest/preview', { method: 'POST' }),
  digestTest: () => request<{ status: string; to: string }>('/announcements/digest/test', { method: 'POST' }),
  digestSend: () => request<{ id: number }>('/announcements/digest/send', { method: 'POST', body: JSON.stringify({ confirm: 'SEND' }) }),
  announcements: () => request<AnnouncementOverview>('/announcements'),
  announcementPreview: (d: AnnouncementDraft) => request<{ html: string }>('/announcements/preview', { method: 'POST', body: JSON.stringify(d) }),
  announcementTest: (d: AnnouncementDraft) => request<{ status: string; to: string }>('/announcements/test', { method: 'POST', body: JSON.stringify(d) }),
  announcementSend: (d: AnnouncementDraft) => request<{ id: number }>('/announcements/send', { method: 'POST', body: JSON.stringify({ draft: d, confirm: 'SEND' }) }),
  support: (status: string) => request<{ requests: SupportRequest[]; open: number }>(`/support?status=${status}`),
  supportDone: (id: number, note?: string) => request<{ done: boolean }>(`/support/${id}/done`, { method: 'POST', body: JSON.stringify({ note: note ?? null }) }),
  peopleSummary: (days: number) => request<PeopleSummary>(`/people/summary?days=${days}`),
  people: (p: { days: number; filter: string; q: string; sort: string; page: number }) =>
    request<{ content: PersonRow[]; total: number; page: number }>(`/people?${new URLSearchParams({ days: String(p.days), filter: p.filter, q: p.q, sort: p.sort, page: String(p.page) })}`),
  person: (id: string) => request<PersonDetail>(`/people/${id}`),
  invites: () => request<AdminInvites>('/invites'),
  traffic: (days: number) => request<TrafficSummary>(`/traffic?days=${days}`),
  trafficVisits: (p: { source?: string; signedIn?: boolean; q?: string; page?: number }) =>
    request<TrafficVisit[]>(`/traffic/visits?${new URLSearchParams({ source: p.source ?? '', signedIn: String(!!p.signedIn), q: p.q ?? '', page: String(p.page ?? 0), size: '50' })}`),
  trafficTrail: (id: string) => request<TrafficEvent[]>(`/traffic/visits/${id}`),
  /** With 2-step sign-in on, the answer is a challenge; the session comes from verify() after the code. */
  login: (email: string, password: string) =>
    request<StaffSession | StaffChallenge>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, deviceToken: staffDevice.get() ?? undefined }),
    }),
  verify: (challengeId: string, code: string, trustDevice: boolean) =>
    request<StaffSession & { deviceToken: string | null }>('/auth/verify', { method: 'POST', body: JSON.stringify({ challengeId, code, trustDevice }) }),
  config: () => request<AdminConfig>('/config'),
  /** Switch which BillPay new orders use; going live needs confirm === 'LIVE'. */
  switchMode: (mode: BillPayEnv, confirm?: string) =>
    request<BillPayModeStatus>('/billpay/mode', { method: 'POST', body: JSON.stringify({ mode, confirm }) }),
  dashboard: () => request<Dashboard>('/dashboard'),
  orders: (p: { status?: string; fulfilment?: string; env?: string; q?: string; page?: number; size?: number }) =>
    request<Page<OrderRow>>(`/orders?${qs(p)}`),
  order: (orderNumber: string) => request<OrderDetail>(`/orders/${encodeURIComponent(orderNumber)}`),
  fulfil: (orderNumber: string, status: string, note?: string) =>
    request<{ orderNumber: string; fulfilmentStatus: string }>(`/orders/${encodeURIComponent(orderNumber)}/fulfilment`, {
      method: 'POST',
      body: JSON.stringify({ status, note }),
    }),
  cancelOrder: (orderNumber: string, reason?: string) =>
    request<{ orderNumber: string; status: string }>(`/orders/${encodeURIComponent(orderNumber)}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  payments: (p: { status?: string; page?: number }) => request<Page<Attempt>>(`/payments?${qs(p)}`),
  reconcile: (attemptId: string) =>
    request<{ outcome: string; status: string }>(`/payments/${attemptId}/reconcile`, { method: 'POST' }),
  webhooks: (p: { status?: string; page?: number }) => request<Page<Webhook>>(`/webhooks?${qs(p)}`),
  replayWebhook: (id: number) => request<{ replayed: number }>(`/webhooks/${id}/replay`, { method: 'POST' }),
  refunds: (p: { status?: string; page?: number }) => request<Page<Refund>>(`/refunds?${qs(p)}`),
  createRefund: (orderNumber: string, body: { amount: number; reason?: string; paymentAttemptId?: string }) =>
    request<Refund>(`/orders/${encodeURIComponent(orderNumber)}/refunds`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  retryRefund: (id: string) => request<Refund>(`/refunds/${id}/retry`, { method: 'POST' }),
  /** env omitted = the mode new orders use */
  report: (days: number, env?: BillPayEnv) => request<Report>(`/reports?${qs({ days, env })}`),
  discounts: () => request<DiscountRow[]>('/discounts'),
  createDiscount: (body: DiscountInput) => request<DiscountRow[]>('/discounts', { method: 'POST', body: JSON.stringify(body) }),
  updateDiscount: (id: number, body: { active?: boolean; description?: string; expiresAt?: string; clearExpiry?: boolean; usageLimit?: number; clearUsageLimit?: boolean }) =>
    request<DiscountRow[]>(`/discounts/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  /** Downloads a CSV export with the staff token (a plain link can't send the Authorization header). */
  downloadCsv: async (kind: 'orders' | 'payments', days: number, env?: BillPayEnv) => {
    const res = await fetch(`/api/admin/reports/${kind}.csv?${qs({ days, env })}`, {
      headers: adminToken.get() ? { Authorization: `Bearer ${adminToken.get()}` } : {},
    })
    if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => ({})))
    const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') ?? '')?.[1] ?? `tenashop-${kind}.csv`
    const url = URL.createObjectURL(await res.blob())
    const a = Object.assign(document.createElement('a'), { href: url, download: name })
    a.click()
    URL.revokeObjectURL(url)
  },
  notifications: (p: { page?: number }) =>
    request<{ page: Page<NotificationRow>; mailboxUrl: string | null }>(`/notifications?${qs(p)}`),
  sms: (p: { status?: string; q?: string; page?: number }) =>
    request<{ setup: SmsSetup; page: Page<SmsRow> }>(`/sms?${qs(p)}`),

  users: (p: { kind?: string; q?: string; page?: number }) => request<Page<UserRow>>(`/users?${qs(p)}`),
  createStaff: (body: { email: string; fullName: string; role: 'ADMIN' | 'SUPPORT'; password: string }) =>
    request<UserRow>('/users', { method: 'POST', body: JSON.stringify(body) }),
  updateUser: (id: string, body: { fullName?: string; role?: string; enabled?: boolean }) =>
    request<UserRow>(`/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  resetPassword: (id: string, newPassword: string) =>
    request<UserRow>(`/users/${id}/reset-password`, { method: 'POST', body: JSON.stringify({ newPassword }) }),
  unlockUser: (id: string) => request<UserRow>(`/users/${id}/unlock`, { method: 'POST' }),
  revokeSessions: (id: string) => request<UserRow>(`/users/${id}/revoke-sessions`, { method: 'POST' }),
  loginEvents: (p: { userId?: string; page?: number }) => request<Page<LoginEventRow>>(`/login-events?${qs(p)}`),
}

export type UserRow = {
  id: string
  email: string
  fullName: string
  phone: string | null
  role: 'CUSTOMER' | 'SUPPORT' | 'ADMIN'
  enabled: boolean
  locked: boolean
  lockedUntil: string | null
  lastLoginAt: string | null
  createdAt: string
}

export type LoginEventRow = {
  id: number
  userId: string | null
  email: string | null
  portal: 'SHOP' | 'ADMIN'
  success: boolean
  reason: string
  ip: string | null
  userAgent: string | null
  createdAt: string
}

/** Support staff can view everything; only admins see buttons that change things (the API enforces it too). */
export const isAdmin = () => adminToken.session()?.user.role === 'ADMIN'

/** Staff change their own password through /api/me (shared with customers); returns a fresh session. */
export async function changeOwnPassword(currentPassword: string, newPassword: string): Promise<StaffSession> {
  const res = await fetch('/api/me/password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken.get() ?? ''}` },
    body: JSON.stringify({ currentPassword, newPassword }),
  })
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => ({})))
  return res.json() as Promise<StaffSession>
}

// ---------- catalog ----------

export type ProductRow = {
  id: number
  name: string
  slug: string
  categoryName: string
  categoryId: number
  price: number
  stock: number
  reserved: number
  available: number
  lowStockThreshold: number
  lowStock: boolean
  featured: boolean
  active: boolean
  imageUrl: string | null
  updatedAt: string | null
  /** null = sold by Sodo Gebeya itself */
  shopId: number | null
  shopName: string | null
  shopStatus: string | null
  /** Shoppers can see it: switched on, category shown, seller approved, not taken down */
  inStore: boolean
  condition: 'NEW' | 'LIKE_NEW' | 'USED' | null
  negotiable: boolean
  area: string | null
  /** Staff took it down after reports */
  blockedReason: string | null
}

export type ProductImageView = {
  id: number
  position: number
  url: string
  thumbUrl: string
  width: number | null
  height: number | null
  sizeBytes: number | null
}

/** `specs`: answers to the category's detail fields (brand, RAM, ...) */
export type ProductDetail = { product: ProductRow; description: string | null; images: ProductImageView[]; maxImages: number; specs: Specs }

export type CategoryRow = {
  id: number
  name: string
  slug: string
  sortOrder: number
  active: boolean
  productCount: number
  activeProductCount: number
  /** the main category it sits under; null = a main category */
  parentId: number | null
  fieldCount: number
}

export type ChangeRow = { id: number; action: string; detail: string | null; userEmail: string | null; createdAt: string }

export type ProductInput = {
  name: string
  slug?: string
  description?: string
  categoryId: number
  price: number
  stock?: number
  lowStockThreshold: number
  featured: boolean
  active: boolean
  condition?: 'NEW' | 'LIKE_NEW' | 'USED' | null
  negotiable?: boolean
  area?: string
  specs?: Specs
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) })

export const catalogApi = {
  /** seller: '' = everyone, 'house' = Sodo Gebeya's own, or a shop id */
  products: (p: { q?: string; categoryId?: number; status?: string; page?: number; seller?: string }) =>
    request<Page<ProductRow>>(`/products?${qs(p)}`),
  product: (id: number) => request<ProductDetail>(`/products/${id}`),
  create: (body: ProductInput) => request<ProductDetail>('/products', json('POST', body)),
  update: (id: number, body: ProductInput) => request<ProductDetail>(`/products/${id}`, json('PUT', body)),
  setVisible: (id: number, active: boolean) =>
    request<ProductDetail>(`/products/${id}/visibility`, json('PATCH', { active })),
  adjustStock: (id: number, delta: number, reason: string) =>
    request<ProductDetail>(`/products/${id}/stock`, json('POST', { delta, reason })),
  duplicate: (id: number) => request<ProductDetail>(`/products/${id}/duplicate`, { method: 'POST' }),
  changes: (id: number) => request<Page<ChangeRow>>(`/products/${id}/changes`),
  removeImage: (id: number, imageId: number) =>
    request<ProductDetail>(`/products/${id}/images/${imageId}`, { method: 'DELETE' }),
  reorderImages: (id: number, ids: number[]) =>
    request<ProductDetail>(`/products/${id}/images/order`, json('PUT', { ids })),
  /** Multipart upload; lets the browser set the boundary header. */
  async uploadImage(id: number, file: File): Promise<ProductDetail> {
    const form = new FormData()
    form.append('file', file)
    const res = await fetch(`/api/admin/products/${id}/images`, {
      method: 'POST',
      headers: adminToken.get() ? { Authorization: `Bearer ${adminToken.get()}` } : {},
      body: form,
    })
    if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => ({})))
    return res.json() as Promise<ProductDetail>
  },
  categories: () => request<CategoryRow[]>('/categories'),
  createCategory: (name: string, parentId?: number | null) => request<CategoryRow[]>('/categories', json('POST', { name, parentId })),
  updateCategory: (id: number, body: { name?: string; active?: boolean; parentId?: number; mainCategory?: boolean }) =>
    request<CategoryRow[]>(`/categories/${id}`, json('PATCH', body)),
  reorderCategories: (ids: number[]) => request<CategoryRow[]>('/categories/order', json('PUT', { ids })),
  fields: (categoryId: number) => request<SpecField[]>(`/categories/${categoryId}/fields`),
  addField: (categoryId: number, body: FieldInput) => request<SpecField[]>(`/categories/${categoryId}/fields`, json('POST', body)),
  updateField: (categoryId: number, fieldId: number, body: Partial<FieldInput>) =>
    request<SpecField[]>(`/categories/${categoryId}/fields/${fieldId}`, json('PUT', body)),
  deleteField: (categoryId: number, fieldId: number) =>
    request<SpecField[]>(`/categories/${categoryId}/fields/${fieldId}`, { method: 'DELETE' }),
  reorderFields: (categoryId: number, ids: number[]) =>
    request<SpecField[]>(`/categories/${categoryId}/fields/order`, json('PUT', { ids })),
}

/** Labels for customer email kinds (notifications log). */
export const EMAIL_KIND_LABEL: Record<string, string> = {
  ORDER_PLACED: 'Order placed',
  PAYMENT_CONFIRMED: 'Payment confirmed',
  PAYMENT_FAILED: 'Payment failed',
  SHIPPED: 'On the way',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  EXPIRED: 'Expired',
  REFUNDED: 'Refunded',
  PASSWORD_CHANGED: 'Password changed',
  ANNOUNCEMENT: 'News (announcement)',
}

export type ReportTotals = { revenue: number; paidOrders: number; orders: number; averageOrder: number; paymentSuccessRate: number; refunded: number }

export type Report = {
  from: string
  to: string
  environment: BillPayEnv
  totals: ReportTotals
  /** same figures for the equally long period just before */
  previous: ReportTotals
  salesByDay: { day: string; orders: number; paidOrders: number; revenue: number }[]
  topProducts: { productId: number; name: string; quantity: number; revenue: number }[]
  byMethod: { method: string; finished: number; succeeded: number; successRate: number }[]
  failureReasons: { reason: string; count: number }[]
}

export type DiscountRow = {
  id: number
  code: string
  description: string | null
  kind: 'PERCENT' | 'FIXED'
  value: number
  maxDiscount: number | null
  minSubtotal: number
  startsAt: string | null
  expiresAt: string | null
  usageLimit: number | null
  timesUsed: number
  active: boolean
  /** LIVE, or why it can't be used now: INACTIVE, NOT_STARTED, EXPIRED, USED_UP */
  state: string
  paidOrders: number
  discountGiven: number
  revenue: number
  createdAt: string
}

export type DiscountInput = {
  code: string
  description?: string
  kind: 'PERCENT' | 'FIXED'
  value: number
  maxDiscount?: number
  minSubtotal?: number
  startsAt?: string
  expiresAt?: string
  usageLimit?: number
}

export type LoadTestDef = {
  id: string
  title: string
  description: string
  vus: { default: number; min: number; max: number }
  duration: { default: number; min: number; max: number }
  targets?: string[]
}

export type LoadLive = {
  t: string
  vus: number
  requests: number
  rps: number
  p95: number | null
  avg: number | null
  errorRate: number
  checks: number | null
  checkoutsPaid: number | null
  timeToPaidP95: number | null
}

export type LoadRunResult = {
  requests: number | null
  rps: number | null
  p95: number | null
  avg: number | null
  max: number | null
  errorRate: number | null
  checks: number | null
  checkoutsPaid: number | null
  timeToPaidP95: number | null
  iterations: number | null
  thresholds: { metric: string; rule: string; ok: boolean }[]
}

export type LoadRun = {
  id: string
  test: string
  title: string
  vus: number
  duration: number
  startedBy: string | null
  startedAt: string
  finishedAt: string | null
  status: 'running' | 'passed' | 'failed' | 'stopped' | 'error'
  exitCode: number | null
  result: LoadRunResult | null
  error?: string
}

export type LoadStatus = {
  runner: boolean
  target: string
  targetUp: boolean
  fakeBillPayUp: boolean
  metricsToPrometheus: boolean
  tests: LoadTestDef[]
  current: (LoadRun & { live: LoadLive | null; timeline: { t: string; vus: number; rps: number; p95: number | null; errorRate: number }[] }) | null
}

export const loadTestApi = {
  status: () => request<LoadStatus>('/load-tests'),
  runs: () => request<LoadRun[]>('/load-tests/runs'),
  start: (body: { test: string; vus: number; duration: number }) =>
    request<LoadRun>('/load-tests/runs', { method: 'POST', body: JSON.stringify(body) }),
  stop: () => request<{ stopping: boolean }>('/load-tests/stop', { method: 'POST' }),
  /** Opens k6's HTML report in a new tab (fetched with the staff token). */
  openReport: async (id: string) => {
    const win = window.open('', '_blank')
    const res = await fetch(`/api/admin/load-tests/runs/${encodeURIComponent(id)}/report`, {
      headers: adminToken.get() ? { Authorization: `Bearer ${adminToken.get()}` } : {},
    })
    if (!res.ok) {
      win?.close()
      throw new ApiError(res.status, await res.json().catch(() => ({})))
    }
    const url = URL.createObjectURL(new Blob([await res.text()], { type: 'text/html' }))
    if (win) win.location.href = url
    else window.open(url, '_blank')
  },
}

// ---------- sellers (marketplace shops) ----------

export type AdminShopRow = {
  shop: MyShop
  owner: { fullName: string; phone: string | null; email: string | null } | null
  products: number
  productsInStore: number
  decidedBy: string | null
}

export type AdminShopList = { counts: Record<string, number>; page: Page<AdminShopRow> }

export const shopAdminApi = {
  list: (p: { status?: string; q?: string; page?: number }) => request<AdminShopList>(`/shops?${qs(p)}`),
  get: (id: number) => request<AdminShopRow>(`/shops/${id}`),
  decide: (id: number, status: 'APPROVED' | 'REJECTED' | 'SUSPENDED', note?: string) =>
    request<AdminShopRow>(`/shops/${id}/decision`, json('POST', { status, note })),
}

// ---------- payouts and fees (M6) ----------

export type PayoutRow = {
  id: number
  shopId: number
  shopName: string | null
  shopPhone: string | null
  amount: number
  status: 'REQUESTED' | 'PAID' | 'REJECTED'
  method: string
  provider: string | null
  accountName: string
  account: string
  reference: string | null
  note: string | null
  requestedBy: string | null
  decidedBy: string | null
  requestedAt: string
  decidedAt: string | null
  /** what the seller could still withdraw */
  shopAvailable: number
}

export type MoneyTotals = { held: number; available: number; requested: number; requestedCount: number; paidOut: number; commission: number }

export type CommissionRuleRow = {
  id: number
  shopId: number | null
  shopName: string | null
  categoryId: number | null
  categoryName: string | null
  percent: number
  note: string | null
  updatedBy: string | null
  updatedAt: string
}

export const payoutAdminApi = {
  list: (status: string, page = 0) => request<{ totals: MoneyTotals; page: Page<PayoutRow> }>(`/payouts?status=${status}&page=${page}`),
  decide: (id: number, status: 'PAID' | 'REJECTED', reference?: string, note?: string) =>
    request<{ id: number; status: string }>(`/payouts/${id}/decision`, json('POST', { status, reference, note })),
  releaseDue: () => request<{ released: number }>('/payouts/release-due', { method: 'POST' }),
  /** Downloads with the staff token (a plain link would have none). */
  async csv() {
    const res = await fetch('/api/admin/payouts.csv', { headers: { Authorization: `Bearer ${adminToken.get() ?? ''}` } })
    if (!res.ok) throw new ApiError(res.status, {})
    const url = URL.createObjectURL(await res.blob())
    const a = document.createElement('a')
    a.href = url
    a.download = `sodo-gebeya-payouts-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  },
  rules: () => request<CommissionRuleRow[]>('/commission-rules'),
  saveRule: (body: { shopId?: number | null; categoryId?: number | null; percent: number; note?: string }) =>
    request<CommissionRuleRow[]>('/commission-rules', json('PUT', body)),
  deleteRule: (id: number) => request<CommissionRuleRow[]>(`/commission-rules/${id}`, { method: 'DELETE' }),
}

// ---------- feature switches ----------

export type FeatureSetting = {
  key: string
  type: 'SWITCH' | 'NUMBER' | 'TEXT'
  value: string
  defaultValue: string
  group: string
  label: string
  help: string | null
}

export const featureAdminApi = {
  list: () => request<FeatureSetting[]>('/features'),
  set: (key: string, value: string) => request<FeatureSetting[]>(`/features/${key}`, json('PUT', { value })),
}

/** Admin → Categories → Fields: options is a list, or with dependsOn a list per answer of that field. */
export type FieldInput = {
  label: string
  type: SpecType
  unit?: string | null
  options?: string[] | Record<string, string[]> | null
  dependsOn?: string | null
  allowOther?: boolean
  required?: boolean
  filterable?: boolean
  active?: boolean
  help?: string | null
}

/** M23: step 2 of staff sign-in (code sent by SMS and email). devCode only in local test mode. */
export type StaffChallenge = { twoStep: true; challengeId: string; sentTo: string; expiresInSeconds: number; devCode: string | null }

const DEVICE_KEY = 'sodo-staff-device'

/** A device trusted for 30 days after a 2-step sign-in (skips the code). */
export const staffDevice = {
  get(): string | null {
    try {
      return localStorage.getItem(DEVICE_KEY)
    } catch {
      return null
    }
  },
  set(token: string) {
    try {
      localStorage.setItem(DEVICE_KEY, token)
    } catch {
      /* private mode */
    }
  },
}

/** Admin → Support chats: the team's side of the customer chat (text, photos, voice). */
export type SupportThreadRow = { id: number; name: string; email: string; lastPreview: string | null; lastMessageAt: string; unread: boolean }
export type SupportThreadDetail = { customer: SupportThreadRow; messages: SupportMessage[] }

export const supportAdminApi = {
  threads: (page = 0) => request<SupportThreadRow[]>(`/support/threads?page=${page}`),
  open: (email: string) => request<SupportThreadDetail>('/support/threads', json('POST', { email })),
  thread: (id: number, after = 0) => request<SupportThreadDetail>(`/support/threads/${id}?after=${after}`),
  send: (id: number, text: string) => request<SupportMessage>(`/support/threads/${id}/messages`, json('POST', { text })),
  image: (id: number, file: File) => uploadSupportFile(`/admin/support/threads/${id}/images`, adminToken.get(), file, 'photo'),
  voice: (id: number, audio: Blob, seconds: number) =>
    uploadSupportFile(`/admin/support/threads/${id}/voice?seconds=${seconds}`, adminToken.get(), audio, 'voice'),
}

/** Admin → Backups (ADMIN only). Backups run on the server; "Backup now" queues one. */
export type BackupRun = {
  id: number
  kind: 'DB' | 'MEDIA'
  status: 'OK' | 'FAILED'
  fileName: string | null
  bytes: number
  sha256: string | null
  message: string | null
  finishedAt: string
}
export type BackupStatus = { runs: BackupRun[]; requestPending: boolean; lastRequestedAt: string | null }

export const backupAdminApi = {
  status: () => request<BackupStatus>('/backups'),
  backupNow: () => request<{ queued: boolean }>('/backups/now', { method: 'POST' }),
}

/** Downloads one CSV export. The file has personal data: it is saved, not shown. */
export async function downloadExport(name: 'users' | 'shops' | 'products'): Promise<void> {
  const token = adminToken.get()
  const res = await fetch(`/api/admin/exports/${name}.csv`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => ({})))
  const blob = await res.blob()
  const disposition = res.headers.get('Content-Disposition') ?? ''
  const file = /filename="([^"]+)"/.exec(disposition)?.[1] ?? `${name}.csv`
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = file
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
