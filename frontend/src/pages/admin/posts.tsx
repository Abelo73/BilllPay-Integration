import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ImagePlus, Newspaper, Trash2, Wand2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { isAdmin } from '@/lib/admin-api'
import { parsePost } from '@/lib/post-parse'
import { type PostForm, postsApi } from '@/lib/posts-api'
import { PageHeader } from './shared'

const EMPTY: PostForm = { title: '', body: '', price: null, sizes: '', phones: '', handle: '', link: '', footer: 'Buy and sell in Wolaita Sodo · Sodo Gebeya', tags: '', category: 'shoes' }

/** Writes a channel post: paste the product text, check the fields, add photos, publish. Shows on the Posts page. */
export function AdminPostsPage() {
  const qc = useQueryClient()
  const admin = isAdmin()
  const [raw, setRaw] = useState('')
  const [form, setForm] = useState<PostForm>(EMPTY)
  const [freeDelivery, setFreeDelivery] = useState(true)
  const [files, setFiles] = useState<File[]>([])
  const postCategories = useQuery({ queryKey: ['post-categories'], queryFn: postsApi.categories })
  const { data: posts } = useQuery({ queryKey: ['channel-posts-admin'], queryFn: () => postsApi.list() })

  const set = <K extends keyof PostForm>(k: K, v: PostForm[K]) => setForm((f) => ({ ...f, [k]: v }))
  const fill = () => {
    const p = parsePost(raw)
    setForm((f) => ({ ...f, title: p.title ?? f.title, tags: p.tags ?? f.tags, price: p.price ?? f.price, sizes: p.sizes ?? f.sizes, phones: p.phones ?? f.phones, handle: p.handle ?? f.handle, link: p.link ?? f.link, body: p.body ?? f.body }))
    setFreeDelivery(p.freeDelivery)
    toast.success('Filled from the text. Check the fields.')
  }

  const publish = useMutation({
    mutationFn: async () => {
      const body = freeDelivery && form.body && !/free\s*delivery/i.test(form.body) ? `${form.body}\nFree delivery` : form.body
      let post = await postsApi.create({ ...form, body })
      for (const file of files) post = await postsApi.addPhoto(post.id, file)
      return post
    },
    onSuccess: () => {
      toast.success('Posted. It is on the Posts page now.')
      setRaw(''); setForm(EMPTY); setFiles([])
      qc.invalidateQueries({ queryKey: ['channel-posts'] })
      qc.invalidateQueries({ queryKey: ['channel-posts-admin'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })
  const remove = useMutation({
    mutationFn: (id: number) => postsApi.remove(id),
    onSuccess: () => {
      toast.success('Post deleted')
      qc.invalidateQueries({ queryKey: ['channel-posts'] })
      qc.invalidateQueries({ queryKey: ['channel-posts-admin'] })
    },
    onError: (e: Error) => toast.error(e.message),
  })

  if (!admin) return <p className="text-sm text-muted-foreground">Only admins can write posts.</p>
  const canPublish = form.title.trim().length >= 2

  return (
    <div className="space-y-6">
      <PageHeader title="Posts" description="Write a post for the Posts page: paste the product text, add photos, publish." />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3 p-5">
            <h2 className="flex items-center gap-2 font-bold"><Newspaper className="size-4" /> 1. Paste the product text</h2>
            <Textarea rows={6} value={raw} onChange={(e) => setRaw(e.target.value)} placeholder={'Nike Dunk Low Cocoa Unisex Shoes #Nike #Unisex\nPrice: 8500 ETB\nSize: 38 39 40 41 42\nFree delivery\n+251911368274\n@shop_name'} />
            <Button variant="outline" onClick={fill} disabled={!raw.trim()}><Wand2 className="size-4" /> Fill the fields</Button>

            <h2 className="pt-2 font-bold">2. Check the fields</h2>
            <Input placeholder="Title (product name)" value={form.title} onChange={(e) => set('title', e.target.value)} />
            <Input placeholder="Hashtags, e.g. #Nike #Unisex" value={form.tags ?? ''} onChange={(e) => set('tags', e.target.value)} />
            <label className="space-y-1">
              <span className="text-sm font-semibold">Category (shows in the market and search)</span>
              <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={form.category ?? 'shoes'} onChange={(e) => set('category', e.target.value)}>
                {(postCategories.data ?? [{ key: 'shoes', en: 'Shoes', am: null, count: 0 }]).map((c) => (
                  <option key={c.key} value={c.key}>{c.en}</option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <Input type="number" min={0} placeholder="Price (ETB)" value={form.price ?? ''} onChange={(e) => set('price', e.target.value === '' ? null : Number(e.target.value))} />
              <Input placeholder="Sizes, e.g. 38, 39, 40" value={form.sizes ?? ''} onChange={(e) => set('sizes', e.target.value)} />
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={freeDelivery} onChange={(e) => setFreeDelivery(e.target.checked)} /> Free delivery</label>
            <Input placeholder="Phone numbers, separated by /" value={form.phones ?? ''} onChange={(e) => set('phones', e.target.value)} />
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder="Telegram handle, e.g. @shop" value={form.handle ?? ''} onChange={(e) => set('handle', e.target.value)} />
              <Input placeholder="Link (optional)" value={form.link ?? ''} onChange={(e) => set('link', e.target.value)} />
            </div>
            <Textarea rows={4} placeholder="The text shown in the post" value={form.body ?? ''} onChange={(e) => set('body', e.target.value)} />
            <Input placeholder="Footer line" value={form.footer ?? ''} onChange={(e) => set('footer', e.target.value)} />

            <h2 className="pt-2 font-bold">3. Photos</h2>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed p-4 text-sm text-muted-foreground hover:bg-muted">
              <ImagePlus className="size-5" />
              {files.length ? `${files.length} photo(s) ready: the first one is the cover` : 'Choose up to 10 photos (JPG, PNG or WebP)'}
              <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 10))} />
            </label>

            <Button className="w-full" onClick={() => publish.mutate()} disabled={!canPublish || publish.isPending}>
              {publish.isPending ? 'Publishing…' : 'Publish post'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-5">
            <h2 className="font-bold">Posted</h2>
            {(posts ?? []).length === 0 && <p className="text-sm text-muted-foreground">No posts yet.</p>}
            {(posts ?? []).map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-xl border p-3">
                {p.images[0] ? <img src={p.images[0].url} alt="" className="size-14 rounded-lg object-cover" /> : <div className="size-14 rounded-lg bg-muted" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.title}</p>
                  <p className="text-xs text-muted-foreground">{p.images.length} photo(s) · {new Date(p.createdAt).toLocaleDateString('en-GB')}</p>
                </div>
                <Button variant="ghost" size="icon" aria-label="Delete post" onClick={() => { if (confirm('Delete this post?')) remove.mutate(p.id) }}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            ))}
            <a href="/posts" className="inline-block text-sm font-semibold text-primary hover:underline">See the Posts page →</a>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
