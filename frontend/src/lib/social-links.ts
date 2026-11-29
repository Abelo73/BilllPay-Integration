// Pure helpers for the footer's social links (no imports, so tests can run them directly).
/** Social media links that staff set in Admin → Features (Social media). Empty = hidden. */
export const SOCIAL_LINKS = [
  { key: 'social_facebook', label: 'Facebook' },
  { key: 'social_telegram', label: 'Telegram' },
  { key: 'social_instagram', label: 'Instagram' },
  { key: 'social_tiktok', label: 'TikTok' },
  { key: 'social_whatsapp', label: 'WhatsApp' },
] as const

/** Returns the link only if it is a plain https address with a host and no user name or password; otherwise null. */
export function safeHttpsUrl(raw: string | undefined): string | null {
  const v = (raw ?? '').trim()
  if (!v) return null
  try {
    const u = new URL(v)
    return u.protocol === 'https:' && u.hostname !== '' && !u.username && !u.password ? u.href : null
  } catch {
    return null
  }
}

