// Pure helpers for social links and phone links (no imports, so the tests can run them directly).

export type SocialPlatform = {
  key: string
  label: string
  /** letter shown in the coloured badge */
  mark: string
  color: string
  /** built from the one username; null = not a username page (WhatsApp uses the Sodo phone) */
  href: ((username: string) => string) | null
  /** a setting with this platform's own username; empty = use the shared username */
  usernameKey?: string
}

export const SOCIAL_PLATFORMS: SocialPlatform[] = [
  { key: 'social_facebook', label: 'Facebook', mark: 'f', color: '#1877F2', href: (u) => `https://www.facebook.com/${u}` },
  { key: 'social_telegram', label: 'Telegram', mark: 't', color: '#229ED9', href: (u) => `https://t.me/${u}` },
  {
    key: 'social_instagram',
    label: 'Instagram',
    mark: 'ig',
    color: '#E1306C',
    href: (u) => `https://www.instagram.com/${u}/`,
    usernameKey: 'social_instagram_username',
  },
  { key: 'social_tiktok', label: 'TikTok', mark: 'tt', color: '#111111', href: (u) => `https://www.tiktok.com/@${u}` },
  { key: 'social_whatsapp', label: 'WhatsApp', mark: 'w', color: '#25D366', href: null },
]

export type SocialLink = { key: string; label: string; mark: string; color: string; href: string }

/** One username: 1 to 30 letters, numbers, dots or underscores. */
export function isUsername(u: string | undefined): boolean {
  return !!u && /^[A-Za-z0-9._]{1,30}$/.test(u)
}

/** wa.me needs digits with the country code: 0912… becomes 251912…. Null if it cannot be made valid. */
export function whatsappHref(phone: string | undefined): string | null {
  let d = (phone ?? '').replace(/\D/g, '')
  if (d.startsWith('0')) d = '251' + d.slice(1)
  return d.length >= 10 && d.length <= 15 ? `https://wa.me/${d}` : null
}

/** A tel: link for a phone number as typed or stored (keeps a leading +). Null if there are too few digits. */
export function phoneHref(phone: string | undefined): string | null {
  const cleaned = (phone ?? '').replace(/[^\d+]/g, '')
  return cleaned.replace(/\D/g, '').length >= 7 ? `tel:${cleaned}` : null
}

/** The links to show: platforms switched on, with a valid username (WhatsApp: the Sodo phone). */
export function socialLinks(values: Record<string, string | undefined>): SocialLink[] {
  const username = values.social_username ?? ''
  return SOCIAL_PLATFORMS.flatMap((p) => {
    if (values[p.key] !== 'true') return []
    const own = p.usernameKey ? values[p.usernameKey] : undefined
    const name = own && own.trim() ? own.trim() : username
    const href = p.href ? (isUsername(name) ? p.href(name) : null) : whatsappHref(values.support_phone)
    return href ? [{ key: p.key, label: p.label, mark: p.mark, color: p.color, href }] : []
  })
}
