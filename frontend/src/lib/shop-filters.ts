/** Shared by the shop page and its filters sheet. */

/** Everything a shopper can narrow by. Prices in whole birr, as typed; specs keyed by the spec key (without "spec."). */
export type ShopFilterValues = {
  minPrice: string
  maxPrice: string
  condition: string
  area: string
  near: string
  specs: Record<string, string>
}

/** Quick price ranges in birr, so most shoppers never type a number. */
export const PRICE_PRESETS: { label: string; min: string; max: string }[] = [
  { label: 'Under 500', min: '', max: '500' },
  { label: '500 – 2,000', min: '500', max: '2000' },
  { label: '2,000 – 10,000', min: '2000', max: '10000' },
  { label: 'Over 10,000', min: '10000', max: '' },
]

export function activeFilterCount(v: ShopFilterValues) {
  return (v.minPrice || v.maxPrice ? 1 : 0) + (v.condition ? 1 : 0) + (v.area ? 1 : 0) + Object.values(v.specs).filter(Boolean).length
}
