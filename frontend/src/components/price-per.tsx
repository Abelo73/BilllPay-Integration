import { useT } from '@/lib/i18n'

/** " / month" after a rent price ("Per month" in the details); nothing for a plain price. */
export function PricePer({ per, className = 'text-xs font-semibold text-muted-foreground' }: { per?: string | null; className?: string }) {
  const t = useT()
  if (!per) return null
  const unit = per.replace(/^per\s+/i, '').toLowerCase()
  return <span className={className}> {t(`/ ${unit}`)}</span>
}

/** The same as text, for titles and share messages. */
export function pricePerText(per?: string | null) {
  return per ? ` / ${per.replace(/^per\s+/i, '').toLowerCase()}` : ''
}
