import type { Seller } from '@/lib/api'

/** The badge text for a shop that ships from outside Sodo ("From Addis Ababa", "From Dubai"); null for Sodo shops. */
export function originBadge(seller: Seller): string | null {
  switch (seller.origin) {
    case 'ADDIS_ABABA':
      return 'From Addis Ababa'
    case 'OTHER_ETHIOPIA':
      return seller.originCity ? `From ${seller.originCity}` : 'From other cities'
    case 'ABROAD':
      return seller.originCity ? `From ${seller.originCity}` : 'From abroad'
    default:
      return null
  }
}
