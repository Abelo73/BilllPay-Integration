import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ImagePlus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ApiError } from '@/lib/api'
import { type Look, type LookForm, looksApi } from '@/lib/looks-api'
import { PageHeader } from './shared'

const msg = (e: unknown) => (e instanceof ApiError ? (e.body as { message?: string }).message : undefined) ?? (e as Error).message

const EMPTY: LookForm = { title: '', caption: '', style: 'casual', productId: null }
const STYLE_CHOICES: { key: string; label: string }[] = [
  { key: 'men', label: 'Men · ለወንዶች' },
  { key: 'women', label: 'Women · ለሴቶች' },
  { key: 'casual', label: 'Casual · ተራ ልብስ' },
  { key: 'traditional', label: 'Traditional · ባህላዊ' },
  { key: 'work', label: 'Work · የስራ ልብስ' },
  { key: 'wedding', label: 'Wedding · ለሰርግ' },
]

/** Admin → Looks: staff add outfit photos, pick the style, optionally link one shop item. */
export function AdminLooksPage() {
  const qc = useQueryClient()
  const [form, setForm] = useState<LookForm>(EMPTY)
  const looks = useQuery({ queryKey: ['admin', 'looks'], queryFn: () => looksApi.list() })
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin', 'looks'] })
  const fail = (e: unknown) => toast.error(msg(e))

  const create = useMutation({
    mutationFn: () =>
      looksApi.create({ ...form, title: form.title.trim(), caption: form.caption?.trim() || null, productId: form.productId || null }),
    onSuccess: () => {
      toast.success('Look created. Now add its photos.')
      setForm(EMPTY)
      refresh()
    },
    onError: fail,
  })

  return (
    <div className="space-y-6">
      <PageHeader title="Looks" description="Outfit photos for the Looks page. Add a look, then add its photos (up to 8)." />

      <Card>
        <CardContent className="grid gap-3 p-4 md:grid-cols-2">
          <label className="space-y-1 md:col-span-2">
            <span className="text-sm font-semibold">Title</span>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={200} placeholder="e.g. Relaxed denim, grey knit" />
          </label>
          <label className="space-y-1">
            <span className="text-sm font-semibold">Style</span>
            <select
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              value={form.style}
              onChange={(e) => setForm({ ...form, style: e.target.value })}
            >
              {STYLE_CHOICES.map((s) => (
                <option key={s.key} value={s.key}>{s.label}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-sm font-semibold">Shop item ID (optional)</span>
            <Input
              inputMode="numeric"
              value={form.productId ?? ''}
              onChange={(e) => setForm({ ...form, productId: e.target.value ? Number(e.target.value) : null })}
              placeholder="Leave empty if the look is photos only"
            />
          </label>
          <label className="space-y-1 md:col-span-2">
            <span className="text-sm font-semibold">Caption (optional)</span>
            <Textarea value={form.caption ?? ''} onChange={(e) => setForm({ ...form, caption: e.target.value })} rows={3} maxLength={2000} />
          </label>
          <div className="md:col-span-2">
            <Button onClick={() => create.mutate()} disabled={create.isPending || !form.title.trim()}>Create look</Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        {(looks.data ?? []).map((l) => (
          <LookRow key={l.id} look={l} onChanged={refresh} />
        ))}
      </div>
      {looks.data?.length === 0 && <p className="text-sm text-muted-foreground">No looks yet.</p>}
    </div>
  )
}

function LookRow({ look, onChanged }: { look: Look; onChanged: () => void }) {
  const input = useRef<HTMLInputElement | null>(null)
  const addPhoto = useMutation({
    mutationFn: (file: File) => looksApi.addPhoto(look.id, file),
    onSuccess: onChanged,
    onError: (e) => toast.error(msg(e)),
  })
  const removePhoto = useMutation({
    mutationFn: (imageId: number) => looksApi.removePhoto(look.id, imageId),
    onSuccess: onChanged,
    onError: (e) => toast.error(msg(e)),
  })
  const remove = useMutation({
    mutationFn: () => looksApi.remove(look.id),
    onSuccess: () => {
      toast.success('Look deleted.')
      onChanged()
    },
    onError: (e) => toast.error(msg(e)),
  })

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-bold">{look.title}</p>
            <p className="text-xs text-muted-foreground">
              {look.styleEn} · {look.styleAm} · {look.images.length} photo(s){look.productName ? ` · ${look.productName}` : ''}
            </p>
          </div>
          <Button variant="ghost" size="icon" className="size-11 shrink-0" onClick={() => {
            if (window.confirm('Delete this look and its photos?')) remove.mutate()
          }} aria-label="Delete look">
            <Trash2 className="size-4" />
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {look.images.map((im) => (
            <div key={im.id} className="relative size-20 overflow-hidden rounded-lg border">
              <img src={im.url} alt="" className="size-full object-cover" />
              <button
                type="button"
                onClick={() => removePhoto.mutate(im.id)}
                className="absolute right-0.5 top-0.5 grid size-6 place-items-center rounded-full bg-background/90 text-xs font-bold"
                aria-label="Remove photo"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <div>
          <input
            ref={input}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) addPhoto.mutate(f)
            }}
          />
          <Button variant="outline" onClick={() => input.current?.click()} disabled={addPhoto.isPending}>
            <ImagePlus className="size-4" /> Add photo
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
