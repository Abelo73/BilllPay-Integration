import type { PostForm } from '@/lib/posts-api'

/**
 * Reads a pasted product text into post fields: name, hashtags, price, sizes, phone numbers, handle and link.
 * Anything it misses is typed in by hand. The whole pasted text becomes the post body.
 */
export function parsePost(text: string): Partial<PostForm> & { freeDelivery: boolean } {
  const out: Partial<PostForm> = {}
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const first = lines.find(
    (l) => !/^#|^(price|size|sizes|delivery)/i.test(l) && !/\d{6,}|https?:|t\.me|@\w/.test(l) && !/\bETB\b|\bbirr\b/i.test(l),
  )
  if (first) out.title = first.replace(/#[\p{L}\p{N}_]+/gu, '').replace(/\s+/g, ' ').trim()
  const tags = [...new Set(text.match(/#[\p{L}\p{N}_]+/gu) ?? [])]
  if (tags.length) out.tags = tags.join(' ')
  const price = text.match(/(?:price|ዋጋ)[\s:-]*([\d][\d,.]*)/i) ?? text.match(/([\d][\d,.]*)\s*(?:ETB|birr|ብር)/i)
  if (price) out.price = Number(price[1].replace(/,/g, ''))
  const sizes = text.match(/sizes?[\s:-]*([\d][\d\s,/-]*)/i)
  if (sizes) {
    const list = sizes[1].split(/[\s,/-]+/).filter((x) => /^\d+$/.test(x))
    if (list.length) out.sizes = list.join(', ')
  }
  const phones = [...new Set((text.match(/(\+?251\s?\d{3}\s?\d{3}\s?\d{3}|0[79]\d{2}\s?\d{3}\s?\d{3})/g) ?? []).map((p) => p.replace(/\s/g, '')))]
  if (phones.length) out.phones = phones.join(' / ')
  const handle = text.match(/@\w{3,}/)
  if (handle) out.handle = handle[0]
  const link = text.match(/(https?:\/\/\S+|t\.me\/\S+)/)
  if (link) out.link = link[0].startsWith('http') ? link[0] : `https://${link[0]}`
  return { ...out, body: text.trim() || null, freeDelivery: /free\s*delivery/i.test(text) }
}
