import { Link } from 'react-router'

import { cn } from '@/lib/utils'

const PIN = 'M50 97 C50 97 16 64 16 44 A34 34 0 0 1 84 44 C84 64 50 97 50 97 Z'
const S = 'M61 33 C61 26 39 25 39 36 C39 46 61 44 61 55 C61 66 39 66 39 58'
/** The woven rings, outside in, as on the collar trim of Wolaita Gifaata clothing. */
const RINGS: [number, string][] = [[50, '#161616'], [48.5, '#C1121F'], [44, '#F2B300'], [41.5, '#C1121F'], [37, '#161616'], [35.5, '#FBF8F1']]

/**
 * The Sodo Gebeya symbol, Gifaata theme: the market pin with its S, inside the woven rings of the collar trim
 * (black, Wolaita red, Gifaata gold). The same colours on light and dark backgrounds; `onDark` is kept for callers.
 */
export function LogoSymbol({ className }: { className?: string; onDark?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={cn('shrink-0', className)}>
      {RINGS.map(([r, fill]) => <circle key={r} cx="50" cy="50" r={r} fill={fill} />)}
      <g transform="translate(25 24) scale(.5)">
        <path d={PIN} fill="#C1121F" />
        <path d={S} transform="translate(0,-2)" fill="none" stroke="#FBF8F1" strokeWidth="10" strokeLinecap="round" />
      </g>
    </svg>
  )
}

/** Square brand mark for small places (admin sidebar, sign-in). */
export function LogoMark({ className }: { className?: string }) {
  return <LogoSymbol className={cn('h-8 w-auto', className)} />
}

/** The full horizontal logo (symbol, "Sodo Gebeya", ሶዶ ገበያ); swaps to the on-dark version in the dark theme. */
export function Logo({ className, onDark = false }: { withPlace?: boolean; className?: string; onDark?: boolean }) {
  return (
    <Link to="/" aria-label="Sodo Gebeya, home" className={cn('flex shrink-0 items-center', className)}>
      {onDark ? (
        <img src="/brand/logo-horizontal-white-text.svg" alt="Sodo Gebeya" className="h-10 w-auto" width={167} height={40} />
      ) : (
        <>
          <img src="/brand/logo-horizontal-color.svg" alt="Sodo Gebeya" className="h-10 w-auto dark:hidden" width={167} height={40} />
          <img src="/brand/logo-horizontal-white-text.svg" alt="Sodo Gebeya" className="hidden h-10 w-auto dark:block" width={167} height={40} />
        </>
      )}
    </Link>
  )
}
