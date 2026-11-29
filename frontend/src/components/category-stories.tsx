import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

import { cn } from '@/lib/utils'

/**
 * Category circles in a row, like stories. Phones: a sideways row with snap and no scrollbar. Larger screens: the
 * same circles in one line that wraps. Each circle is the whole button (at least 44 px). The ring is the Gifaata
 * weave (red and gold) on hover and focus, so the row stays calm at rest.
 */
export type StoryItem = { key: string; to: string; name: string; icon: LucideIcon; active?: boolean }

export function CategoryStories({ items }: { items: StoryItem[] }) {
  return (
    <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:gap-6 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
      {items.map((it) => {
        const Icon = it.icon
        return (
          <li key={it.key} className="shrink-0 snap-start">
            <Link
              to={it.to}
              aria-current={it.active ? 'page' : undefined}
              className="group flex w-[76px] flex-col items-center text-center sm:w-[92px]"
            >
              <span
                className={cn(
                  'relative grid size-[76px] place-items-center rounded-full p-1 transition duration-200 sm:size-[92px]',
                  it.active
                    ? 'bg-[conic-gradient(var(--color-primary)_0_25%,#F2B300_25%_50%,var(--color-primary)_50%_75%,#F2B300_75%_100%)] shadow-lg shadow-primary/25'
                    : 'bg-border group-hover:bg-[conic-gradient(var(--color-primary)_0_25%,#F2B300_25%_50%,var(--color-primary)_50%_75%,#F2B300_75%_100%)] group-focus-visible:bg-[conic-gradient(var(--color-primary)_0_25%,#F2B300_25%_50%,var(--color-primary)_50%_75%,#F2B300_75%_100%)]',
                )}
              >
                <span
                  className={cn(
                    'grid size-full place-items-center rounded-full bg-card shadow-inner transition',
                    it.active && 'bg-foreground text-[#F2B300]',
                  )}
                >
                  <Icon className={cn('size-7 sm:size-8', it.active ? 'text-[#F2B300]' : 'text-primary')} strokeWidth={2} aria-hidden />
                </span>
              </span>
              <span
                className={cn(
                  'mt-2 block w-full truncate text-[13px] font-bold leading-tight sm:text-sm',
                  it.active ? 'text-primary' : 'text-foreground',
                )}
              >
                {it.name}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** Placeholder circles while the categories load (same size, so the page does not jump). */
export function CategoryStoriesSkeleton({ count = 6 }: { count?: number }) {
  return (
    <ul className="-mx-4 flex gap-4 overflow-hidden px-4 sm:mx-0 sm:gap-6 sm:px-0" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <li key={i} className="shrink-0">
          <span className="block size-[76px] animate-pulse rounded-full bg-muted sm:size-[92px]" />
          <span className="mx-auto mt-3 block h-3 w-14 animate-pulse rounded bg-muted" />
        </li>
      ))}
    </ul>
  )
}
