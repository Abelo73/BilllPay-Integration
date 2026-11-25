import { useInfiniteQuery } from '@tanstack/react-query'
import { BadgeCheck, ExternalLink, Newspaper, Phone, Ruler, Send, Tag } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatETB } from '@/lib/format'
import { type Post, postsApi } from '@/lib/posts-api'
import { useT } from '@/lib/i18n'

/** Sodo Gebeya's channel on the website: posts with photos, newest first, in a Telegram-style feed. */
export function PostsPage() {
  const t = useT()
  const feed = useInfiniteQuery({
    queryKey: ['channel-posts'],
    initialPageParam: undefined as number | undefined,
    queryFn: ({ pageParam }) => postsApi.list(pageParam),
    getNextPageParam: (last) => (last.length === 10 ? last[last.length - 1].id : undefined),
  })
  const posts = feed.data?.pages.flat() ?? []

  return (
    <div className="mx-auto max-w-xl space-y-4 px-4 py-6">
      <div className="flex items-center gap-3">
        <div className="grid size-11 place-items-center rounded-full bg-primary text-primary-foreground"><Newspaper className="size-5" /></div>
        <div>
          <h1 className="flex items-center gap-1.5 text-lg font-extrabold">Sodo Gebeya <BadgeCheck className="size-4 text-primary" /></h1>
          <p className="text-xs text-muted-foreground">{t('Our channel: new items, prices and sizes')}</p>
        </div>
      </div>

      {feed.isLoading && (
        <div className="space-y-4">{Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-72 rounded-2xl" />)}</div>
      )}
      {feed.isError && <p className="text-sm text-destructive">{t('Could not load the posts. Try again.')}</p>}
      {!feed.isLoading && !feed.isError && posts.length === 0 && (
        <p className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">{t('No posts yet. Check back soon.')}</p>
      )}

      {posts.map((p) => <PostCard key={p.id} post={p} />)}

      {feed.hasNextPage && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={() => feed.fetchNextPage()} disabled={feed.isFetchingNextPage}>
            {feed.isFetchingNextPage ? t('Loading…') : t('Older posts')}
          </Button>
        </div>
      )}
    </div>
  )
}

function Gallery({ images, alt }: { images: Post['images']; alt: string }) {
  if (images.length === 0) return null
  if (images.length === 1) {
    return <img src={images[0].url} alt={alt} loading="lazy" className="aspect-[4/3] w-full object-cover" />
  }
  if (images.length === 2) {
    return (
      <div className="grid grid-cols-2 gap-0.5">
        {images.map((im) => <img key={im.id} src={im.url} alt={alt} loading="lazy" className="aspect-square w-full object-cover" />)}
      </div>
    )
  }
  return (
    <div className="grid grid-cols-2 gap-0.5">
      <img src={images[0].url} alt={alt} loading="lazy" className="col-span-2 aspect-[4/3] w-full object-cover" />
      {images.slice(1, 4).map((im) => <img key={im.id} src={im.url} alt={alt} loading="lazy" className="aspect-square w-full object-cover" />)}
    </div>
  )
}

function PostCard({ post }: { post: Post }) {
  const t = useT()
  const phones = (post.phones ?? '').split('/').map((s) => s.trim()).filter(Boolean)
  const handle = post.handle?.replace(/^@/, '')
  return (
    <article className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="flex items-center justify-between px-4 pt-3">
        <span className="text-sm font-bold text-primary">Sodo Gebeya</span>
        <time className="text-xs text-muted-foreground" dateTime={post.createdAt}>
          {new Date(post.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
        </time>
      </div>
      <div className="mt-2"><Gallery images={post.images} alt={post.title} /></div>
      <div className="space-y-3 p-4">
        <h2 className="text-base font-bold leading-snug">{post.title}</h2>
        {post.tags && <p className="text-sm text-primary">{post.tags}</p>}
        <div className="flex flex-wrap gap-2 text-sm">
          {post.price != null && (
            <span className="inline-flex items-center gap-1 rounded-full bg-market/20 px-3 py-1 font-bold"><Tag className="size-3.5" /> {formatETB(post.price)}</span>
          )}
          {post.sizes && (
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1"><Ruler className="size-3.5" /> {t('Size')}: {post.sizes}</span>
          )}
        </div>
        {post.body && <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">{post.body}</p>}
        {post.footer && <p className="text-xs text-muted-foreground">{post.footer}</p>}

        <div className="flex flex-wrap gap-2 pt-1">
          {phones.map((p) => (
            <a key={p} href={`tel:${p.replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold hover:bg-muted">
              <Phone className="size-4" /> {p}
            </a>
          ))}
          {handle && (
            <a href={`https://t.me/${handle}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold hover:bg-muted">
              <Send className="size-4" /> @{handle}
            </a>
          )}
          {post.link && (
            <a href={post.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground">
              <ExternalLink className="size-4" /> {t('Open')}
            </a>
          )}
        </div>
      </div>
    </article>
  )
}
