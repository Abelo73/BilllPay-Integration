import type { CSSProperties, ReactNode } from 'react'

import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

/**
 * Loading placeholders shaped like the real thing (same sizes and gaps), so nothing jumps when the content arrives.
 * Items in a list appear one after another (.sk-stagger). All share the shimmer from components/ui/skeleton.
 */

const stagger = (i: number) => ({ '--i': i }) as CSSProperties

/** Wraps a list so its children fade in one after another. */
function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('sk-stagger', className)} aria-busy="true" aria-label="Loading">{children}</div>
}

/** Same shape as ProductCard: 4:3 photo, category, two-line name, seller, price. */
export function ProductCardSkeleton({ style }: { style?: CSSProperties }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border bg-card" style={style}>
      <Skeleton className="aspect-[4/3] w-full rounded-none" />
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <Skeleton className="h-2.5 w-1/3" />
        <Skeleton className="h-3.5 w-11/12" />
        <Skeleton className="h-3.5 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
        <div className="mt-auto flex items-center justify-between pt-2">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="size-8 rounded-full" />
        </div>
      </div>
    </div>
  )
}

/** A grid of product cards, the same columns as the real grid. */
export function ProductGridSkeleton({ count = 8, className = 'grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4' }: { count?: number; className?: string }) {
  return (
    <Stagger className={className}>
      {Array.from({ length: count }).map((_, i) => <ProductCardSkeleton key={i} style={stagger(i)} />)}
    </Stagger>
  )
}

/** Rows with a round picture and two lines: chats, notifications, orders, people. */
export function ListRowsSkeleton({ count = 6, avatar = true, className }: { count?: number; avatar?: boolean; className?: string }) {
  return (
    <Stagger className={cn('divide-y rounded-2xl border bg-card', className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-4" style={stagger(i)}>
          {avatar && <Skeleton className="size-11 shrink-0 rounded-full" />}
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-4/5" />
          </div>
          <Skeleton className="h-3 w-10 shrink-0" />
        </div>
      ))}
    </Stagger>
  )
}

/** Cards with a picture or icon and text: services, jobs, shops, talent. */
export function CardGridSkeleton({ count = 6, className = 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3' }: { count?: number; className?: string }) {
  return (
    <Stagger className={className}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3 rounded-2xl border bg-card p-4" style={stagger(i)}>
          <div className="flex items-center gap-3">
            <Skeleton className="size-12 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-3 w-2/5" />
            </div>
          </div>
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
          <div className="flex gap-2 pt-1">
            <Skeleton className="h-6 w-16 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
        </div>
      ))}
    </Stagger>
  )
}

/** The product page: photo gallery on the left (top on phones), name, price, seller and buttons on the right. */
export function ProductPageSkeleton() {
  return (
    <div className="grid gap-10 md:grid-cols-2" aria-busy="true" aria-label="Loading">
      <div className="space-y-3">
        <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
        <div className="flex gap-2">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="aspect-[4/3] w-20 rounded-xl" />)}
        </div>
      </div>
      <div className="space-y-4">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-8 w-11/12" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-9 w-40" />
        <div className="flex gap-2"><Skeleton className="h-7 w-20 rounded-full" /><Skeleton className="h-7 w-24 rounded-full" /><Skeleton className="h-7 w-28 rounded-full" /></div>
        <div className="space-y-2 pt-2"><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-3/4" /></div>
        <div className="flex items-center gap-3 rounded-2xl border p-4"><Skeleton className="size-11 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-3.5 w-1/2" /><Skeleton className="h-3 w-1/3" /></div></div>
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    </div>
  )
}

/** A shop or profile page: cover, round logo, name and details, then its products. */
export function ShopPageSkeleton({ products = true }: { products?: boolean }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading">
      <div className="overflow-hidden rounded-3xl border bg-card">
        <Skeleton className="h-28 w-full rounded-none sm:h-40" />
        <div className="space-y-3 p-5 pt-0">
          <Skeleton className="-mt-10 size-20 rounded-2xl ring-4 ring-card" />
          <Skeleton className="h-7 w-1/2" />
          <Skeleton className="h-3.5 w-1/3" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      </div>
      {products && <><Skeleton className="h-6 w-32" /><ProductGridSkeleton count={8} /></>}
    </div>
  )
}

/** Any page while its code or data loads: a title and a few blocks. Used for pages opened for the first time. */
export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-3">
        <Skeleton className="h-9 w-2/3 max-w-md" />
        <Skeleton className="h-4 w-1/2 max-w-sm" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  )
}

/** A chat conversation: bubbles left and right, then the message box. */
export function ChatSkeleton() {
  const sides = [false, true, false, true, true, false]
  return (
    <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading">
      {sides.map((mine, i) => (
        <div key={i} className={cn('flex', mine && 'justify-end')}>
          <Skeleton className={cn('h-10 rounded-2xl', i % 3 === 0 ? 'w-3/5' : i % 3 === 1 ? 'w-2/5' : 'w-1/2')} />
        </div>
      ))}
    </div>
  )
}
