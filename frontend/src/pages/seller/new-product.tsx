import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft, Camera, Check, ChevronRight, Coffee, Copy, Headphones, ImagePlus, Lamp, Laptop, LayoutGrid, Loader2, Minus,
  Package, Plus, QrCode, Send, Shirt, Smartphone, Sofa, Sparkles, Star, Wheat, Wrench, X, type LucideIcon,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router'
import { toast } from 'sonner'

import { CategoryFinder } from '@/components/category-finder'
import { PhotoCropDialog, type CropRequest } from '@/components/photo-cropper'
import { ProductCamera } from '@/components/product-camera'
import { QrShare } from '@/components/qr-share'
import { SpecFields } from '@/components/spec-fields'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import type { Category } from '@/lib/api'
import type { ProductDetail, ProductInput } from '@/lib/admin-api'
import { formatETB } from '@/lib/format'
import { useT } from '@/lib/i18n'
import { sellerCatalog, type MyShop } from '@/lib/seller-api'
import type { Specs } from '@/lib/specs-api'
import { cn } from '@/lib/utils'

/**
 * New product in four steps, photo first (design: "Post in 4 taps"): photos, what it is, price and details, preview
 * and publish. Photos stay on the phone until Publish; then the product is created hidden, the photos are uploaded and
 * it is shown, so buyers never see it half-made. The text is kept as a draft on the phone while the seller works.
 */

const MAX_PHOTOS = 5
const TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_INPUT_BYTES = 25 * 1024 * 1024
const DRAFT_KEY = 'sg-new-product-draft'
const STEPS = ['Photos', 'What is it?', 'Price & details', 'Preview'] as const

type Condition = 'NEW' | 'LIKE_NEW' | 'USED'
type Form = { name: string; categoryId: number | null; condition: Condition | null; price: string; negotiable: boolean; quantity: number; area: string; description: string; specs: Specs }
type Photo = { file: File; url: string }

/** An icon per main category, by words in its slug. */
const ICONS: [RegExp, LucideIcon][] = [
  [/fashion|cloth|shoe|wear/, Shirt], [/phone|mobile/, Smartphone], [/laptop|computer/, Laptop], [/electronic|tv|audio/, Headphones],
  [/coffee|tea/, Coffee], [/pantry|food|grocer/, Wheat], [/furniture|sofa|bed/, Sofa], [/home|living|house/, Lamp],
  [/beauty|health|cosmetic/, Sparkles], [/service|repair|tool/, Wrench],
]
const iconFor = (slug: string) => ICONS.find(([re]) => re.test(slug))?.[1] ?? Package

/** Words that point to a category even when they are not in its name. */
const HINTS: [RegExp, RegExp][] = [
  [/\b(iphone|samsung|tecno|infinix|itel|redmi|xiaomi|pixel|nokia|huawei|oppo|phone)\b/, /phone|mobile/],
  [/\b(laptop|macbook|dell|hp|lenovo|thinkpad|asus|acer)\b/, /laptop/],
  [/\b(tv|television|speaker|headphone|earbuds?|charger|cable)\b/, /tv|accessor|electronic/],
  [/\b(shoes?|sneakers?|boots?|sandals?)\b/, /shoe/],
  [/\b(dress|shirt|t-shirt|jeans|trousers|jacket|kemis|netela|gabi|skirt|suit)\b/, /cloth|fashion/],
  [/\b(sofa|couch)\b/, /sofa/], [/\b(bed|mattress)\b/, /bed|mattress/], [/\b(table|desk)\b/, /table/], [/\b(chair|stool)\b/, /chair/],
  [/\b(wardrobe|cabinet|shelf)\b/, /wardrobe|cabinet/],
  [/\b(coffee|buna|tea)\b/, /coffee/], [/\b(honey|teff|flour|spice|berbere|butter|oil)\b/, /pantry|food/],
  [/\b(perfume|cream|lotion|makeup|soap)\b/, /beauty|health/],
  [/\b(basket|mesob|pot|jebena|lamp|curtain|carpet|mat)\b/, /home|living/],
]

/** The best category for a product name, or null. Sub-categories win over main ones. */
function suggest(name: string, cats: Category[]): Category | null {
  const n = name.toLowerCase()
  if (n.trim().length < 3) return null
  const words = n.split(/[^a-z0-9]+/).filter((w) => w.length >= 3)
  let best: { c: Category; score: number } | null = null
  for (const c of cats) {
    const hay = `${c.name} ${c.slug}`.toLowerCase()
    let score = 0
    for (const w of words) if (hay.includes(w) || hay.includes(w.replace(/s$/, ''))) score += 3
    for (const [want, cat] of HINTS) if (want.test(n) && cat.test(hay)) score += 2
    if (score > 0 && c.parentId) score += 1
    if (score > 0 && (!best || score > best.score)) best = { c, score }
  }
  return best?.c ?? null
}

function readDraft(): Partial<Form> | null {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null') as Partial<Form> | null
  } catch {
    return null
  }
}

export function SellerNewProductPage() {
  const t = useT()
  const qc = useQueryClient()
  const navigate = useNavigate()
  const shop = useOutletContext<MyShop>()
  const blank: Form = { name: '', categoryId: null, condition: 'NEW', price: '', negotiable: false, quantity: 1, area: shop.area ?? '', description: '', specs: {} }
  const [form, setForm] = useState<Form>(() => ({ ...blank, ...(readDraft() ?? {}) }))
  const [restored] = useState(() => !!readDraft()?.name)
  const [step, setStep] = useState(0)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [cameraOpen, setCameraOpen] = useState(false)
  const [finderOpen, setFinderOpen] = useState(false)
  const [crop, setCrop] = useState<CropRequest | null>(null)
  const cropDone = useRef<((f: File | null) => void) | null>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [publishing, setPublishing] = useState<string | null>(null)
  const [done, setDone] = useState<ProductDetail | null>(null)
  const [qrOpen, setQrOpen] = useState(false)
  const cats = useQuery({ queryKey: ['seller-categories'], queryFn: sellerCatalog.categories, staleTime: 10 * 60_000 })
  const all = (cats.data ?? []) as Category[]
  const mains = all.filter((c) => !c.parentId)
  const chosen = all.find((c) => c.id === form.categoryId) ?? null
  const chosenMain = chosen ? (chosen.parentId ? all.find((c) => c.id === chosen.parentId) ?? chosen : chosen) : null
  const subs = chosenMain ? all.filter((c) => c.parentId === chosenMain.id) : []
  const suggestion = useMemo(() => (form.categoryId ? null : suggest(form.name, all)), [form.name, form.categoryId, all])
  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: '' })) }

  // the text is kept on this phone while the seller works (not the photos: they are too big)
  useEffect(() => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(form)) } catch { /* storage full or blocked */ }
  }, [form])
  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }) }, [step, done])

  // each new photo is placed in the 4:3 frame first, like on the edit page
  const place = (file: File, index: number, total: number) => new Promise<File | null>((resolve) => { cropDone.current = resolve; setCrop({ file, index, total }) })
  const addFiles = async (files: File[]) => {
    const room = MAX_PHOTOS - photos.length
    const list = files.slice(0, room)
    if (files.length > room) toast.warning(t('Only {n} more photos allowed (max {max}).', { n: room, max: MAX_PHOTOS }))
    for (const [i, f] of list.entries()) {
      if (!TYPES.includes(f.type)) { toast.error(t('{name}: use JPG, PNG or WebP.', { name: f.name })); continue }
      if (f.size > MAX_INPUT_BYTES) { toast.error(t('{name} is larger than 25 MB.', { name: f.name })); continue }
      const placed = await place(f, i, list.length)
      if (placed) setPhotos((p) => [...p, { file: placed, url: URL.createObjectURL(placed) }])
    }
  }
  const makeCover = (i: number) => setPhotos((p) => [p[i], ...p.filter((_, k) => k !== i)])
  const removePhoto = (i: number) => setPhotos((p) => { URL.revokeObjectURL(p[i].url); return p.filter((_, k) => k !== i) })

  const price = Number(form.price)
  const checks = [
    { ok: photos.length >= 1, weight: 25, tip: t('Add a photo: listings without one are rarely opened') },
    { ok: photos.length >= 3, weight: 15, tip: t('Add {n} more photos for more views', { n: Math.max(0, 3 - photos.length) }) },
    { ok: form.name.trim().length >= 12, weight: 15, tip: t('Make the name clearer: what it is + one detail') },
    { ok: price > 0, weight: 15, tip: t('Add the price') },
    { ok: form.description.trim().length >= 40, weight: 20, tip: t('Write a little more in the description') },
    { ok: Object.keys(form.specs).length > 0 || !!form.condition, weight: 10, tip: t('Fill in the details for this category') },
  ]
  const strength = checks.reduce((n, c) => n + (c.ok ? c.weight : 0), 0)
  const nextTip = checks.find((c) => !c.ok)?.tip

  const validate = (s: number) => {
    const e: Record<string, string> = {}
    if (s === 1) {
      if (form.name.trim().length < 3) e.name = t('Write the name of the item')
      if (!form.categoryId) e.categoryId = t('Choose a category')
    }
    if (s === 2 && !(price > 0)) e.price = t('Write the price in birr')
    setErrors(e)
    return Object.keys(e).length === 0
  }
  const next = () => {
    if (step === 0 && photos.length === 0 && !window.confirm(t('Post without a photo? Listings with photos get far more chats.'))) return
    if (step > 0 && !validate(step)) return
    setStep((s) => Math.min(3, s + 1))
  }

  const publish = async () => {
    if (!validate(1)) return setStep(1)
    if (!validate(2)) return setStep(2)
    const body: ProductInput = {
      name: form.name.trim(), categoryId: form.categoryId!, price, stock: form.quantity, lowStockThreshold: 1, featured: false,
      active: false, condition: form.condition, negotiable: form.negotiable, area: form.area.trim() || undefined,
      description: form.description.trim() || undefined, specs: form.specs,
    }
    try {
      setPublishing(t('Saving your product…'))
      let d = await sellerCatalog.create(body)
      for (const [i, p] of photos.entries()) {
        setPublishing(t('Uploading photo {i} of {n}…', { i: i + 1, n: photos.length }))
        try { d = await sellerCatalog.uploadImage(d.product.id, p.file) } catch (e) { toast.error(`${t('Photo {n}', { n: i + 1 })}: ${(e as Error).message}`) }
      }
      setPublishing(t('Publishing…'))
      d = await sellerCatalog.setVisible(d.product.id, true)
      try { localStorage.removeItem(DRAFT_KEY) } catch { /* nothing to clear */ }
      void qc.invalidateQueries({ queryKey: ['seller-products'] })
      void qc.invalidateQueries({ queryKey: ['seller-summary'] })
      setDone(d)
    } catch (e) {
      const body = (e as { body?: { errors?: Record<string, string> } }).body
      const fe = body?.errors ?? {}
      if (Object.keys(fe).length) {
        setErrors(fe)
        setStep(fe.name || fe.categoryId ? 1 : 2)
      }
      toast.error((e as Error).message)
    } finally {
      setPublishing(null)
    }
  }

  const startAgain = (similar: boolean) => {
    photos.forEach((p) => URL.revokeObjectURL(p.url))
    setPhotos([])
    setForm(similar ? { ...form, name: '', description: '', specs: {}, quantity: 1 } : blank)
    setDone(null)
    setStep(0)
  }

  if (done) {
    const link = `${window.location.origin}/product/${done.product.slug}`
    const live = shop.status === 'APPROVED'
    return (
      <div className="-mx-4 overflow-hidden rounded-none bg-[#161616] px-5 pb-10 pt-8 text-center text-white sm:mx-0 sm:rounded-3xl">
        <div className="mx-auto max-w-md">
          <span className="mx-auto grid size-20 place-items-center rounded-full bg-[#1E7A4E] shadow-[0_0_0_10px_rgb(30_122_78/0.25)] animate-in zoom-in-50 duration-500"><Check className="size-10" /></span>
          <h1 className="mt-6 text-3xl font-extrabold">{live ? t("It's live!") : t('Saved!')}</h1>
          <p className="mt-1 text-white/70">{live ? t('Buyers in Sodo can find it now.') : t('It shows in the store once Sodo Gebeya approves your shop.')}</p>
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-2.5 text-left">
            {photos[0] ? <img src={photos[0].url} alt="" className="h-14 w-20 shrink-0 rounded-xl object-cover" /> : <span className="grid h-14 w-20 shrink-0 place-items-center rounded-xl bg-white/10"><Package /></span>}
            <div className="min-w-0"><p className="truncate font-bold">{done.product.name}</p><p className="font-bold text-[#F2B300]">{formatETB(done.product.price)}</p></div>
          </div>
          <p className="mt-6 text-xs font-bold uppercase tracking-widest text-white/60">{t('Share it')}</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <a href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(done.product.name)}`} target="_blank" rel="noreferrer" className="rounded-2xl bg-white/10 px-2 py-3 text-xs font-semibold hover:bg-white/15"><Send className="mx-auto mb-1 size-5" />Telegram</a>
            <button type="button" onClick={() => void navigator.clipboard.writeText(link).then(() => toast.success(t('Link copied')), () => toast.error(t('Copy did not work. Press and hold the link above to copy it.')))} className="rounded-2xl bg-white/10 px-2 py-3 text-xs font-semibold hover:bg-white/15"><Copy className="mx-auto mb-1 size-5" />{t('Copy link')}</button>
            <button type="button" onClick={() => setQrOpen(true)} className="rounded-2xl bg-white/10 px-2 py-3 text-xs font-semibold hover:bg-white/15"><QrCode className="mx-auto mb-1 size-5" />{t('QR code')}</button>
          </div>
          <div className="mt-6 flex flex-col gap-2">
            <Button className="h-12 rounded-full bg-[#F2B300] text-base font-bold text-[#161616] hover:bg-[#F2B300]/90" onClick={() => startAgain(false)}><Plus /> {t('Post another item')}</Button>
            <Button variant="outline" className="h-12 rounded-full border-white/25 bg-transparent text-base text-white hover:bg-white/10 hover:text-white" onClick={() => startAgain(true)}>{t('Post a similar item')}</Button>
            <Link to={`/seller/products/${done.product.id}`} className="mt-1 text-sm text-white/70 underline">{t('Edit this product')}</Link>
          </div>
        </div>
        <Dialog open={qrOpen} onOpenChange={setQrOpen}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
            <DialogHeader><DialogTitle>{t('QR code')}</DialogTitle></DialogHeader>
            <QrShare url={link} title={done.product.name} subtitle={`${formatETB(done.product.price)} · ${shop.name}`} amharic="በስልክዎ ካሜራ ስካን ያድርጉ" fileName={`sodo-gebeya-${done.product.slug}`} />
          </DialogContent>
        </Dialog>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-xl pb-28">
      {/* header: back, title, step, progress */}
      <div className="flex items-center gap-3">
        <button type="button" aria-label={t('Back')} onClick={() => (step === 0 ? navigate('/seller/products') : setStep(step - 1))}
          className="grid size-10 shrink-0 place-items-center rounded-full border bg-card hover:bg-muted">{step === 0 ? <X className="size-5" /> : <ArrowLeft className="size-5" />}</button>
        <p className="flex-1 text-lg font-bold">{t('New product')}</p>
        <span className="text-sm font-semibold text-muted-foreground">{t('{i} of {n}', { i: step + 1, n: 4 })}</span>
      </div>
      <div className="mt-3 flex gap-1.5" aria-hidden>
        {STEPS.map((s, i) => <span key={s} className={cn('h-1.5 flex-1 rounded-full transition-colors duration-500', i <= step ? 'bg-primary' : 'bg-muted')} />)}
      </div>
      {restored && step === 0 && form.name && (
        <p className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-amber-soft px-3 py-2 text-xs text-amber-ink">
          {t('Your unfinished product was kept: "{name}".', { name: form.name })}
          <button type="button" className="shrink-0 font-bold underline" onClick={() => setForm(blank)}>{t('Start over')}</button>
        </p>
      )}

      <div key={step} className="mt-6 animate-in fade-in slide-in-from-right-4 duration-300">
        {step === 0 && (
          <section>
            <h1 className="text-2xl font-extrabold tracking-tight">{t('Add photos of your item')}</h1>
            <p className="text-muted-foreground">{t('Up to {n}. The first one is the cover.', { n: MAX_PHOTOS })}</p>
            {photos.length < MAX_PHOTOS && (
              <div className="mt-5 grid grid-cols-2 gap-3">
                <button type="button" onClick={() => setCameraOpen(true)} className="flex flex-col items-center gap-2 rounded-2xl bg-primary px-3 py-6 font-bold text-primary-foreground shadow-lg shadow-primary/20 transition active:scale-[0.98]">
                  <Camera className="size-8" /> {t('Take photo')}
                </button>
                <button type="button" onClick={() => gallery.current?.click()} className="flex flex-col items-center gap-2 rounded-2xl border-2 bg-card px-3 py-6 font-bold transition hover:border-primary/40 active:scale-[0.98]">
                  <ImagePlus className="size-8 text-primary" /> {t('Gallery')}
                </button>
              </div>
            )}
            {photos.length > 0 && (
              <div className="mt-5 grid grid-cols-3 gap-2.5">
                {photos.map((p, i) => (
                  <div key={p.url} className="group relative aspect-[4/3] overflow-hidden rounded-xl ring-1 ring-black/10 animate-in zoom-in-95 duration-300">
                    <img src={p.url} alt={t('Photo {n}', { n: i + 1 })} className="size-full object-cover" />
                    {i === 0
                      ? <span className="absolute left-1.5 top-1.5 rounded-full bg-[#F2B300] px-2 py-0.5 text-[10px] font-extrabold text-[#161616]">{t('Cover')}</span>
                      : <button type="button" onClick={() => makeCover(i)} aria-label={t('Make cover')} className="absolute left-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-black/55 text-white"><Star className="size-3.5" /></button>}
                    <button type="button" onClick={() => removePhoto(i)} aria-label={t('Remove photo')} className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-black/55 text-white hover:bg-primary"><X className="size-3.5" /></button>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-5 rounded-2xl bg-amber-soft p-3.5 text-sm text-amber-ink">💡 <b>{t('Daylight, a plain background, the whole item.')}</b> {t('Clear photos get many more chats.')}</p>
            <input ref={gallery} type="file" accept={TYPES.join(',')} multiple className="hidden" onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ''; void addFiles(f) }} />
          </section>
        )}

        {step === 1 && (
          <section className="space-y-5">
            <h1 className="text-2xl font-extrabold tracking-tight">{t('What are you selling?')}</h1>
            <div>
              <label htmlFor="np-name" className="text-sm font-bold">{t('Name')}</label>
              <Input id="np-name" autoFocus value={form.name} maxLength={200} onChange={(e) => set('name', e.target.value)} aria-invalid={!!errors.name}
                placeholder={t('e.g. Tecno Spark 20, 128GB, black')} className="mt-1.5 h-12 text-base" />
              <p className="mt-1 text-xs text-muted-foreground">{t('What it is + one detail. Buyers search with these words.')}</p>
              {errors.name && <p className="mt-1 text-sm text-destructive">{errors.name}</p>}
            </div>
            {suggestion && (
              <button type="button" onClick={() => set('categoryId', suggestion.id)} className="flex w-full items-center gap-2 rounded-xl bg-primary/10 px-3.5 py-2.5 text-left text-sm font-semibold text-primary animate-in fade-in duration-300">
                <Sparkles className="size-4 shrink-0" />
                <span className="flex-1">{t('Looks like {name}. Use it?', { name: (suggestion.parentId ? `${t(all.find((c) => c.id === suggestion.parentId)?.name ?? '')} › ` : '') + t(suggestion.name) })}</span>
                <span className="rounded-full bg-primary px-2.5 py-1 text-xs text-primary-foreground">{t('Use')}</span>
              </button>
            )}
            <div>
              <p className="text-sm font-bold">{t('Category')}</p>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {mains.slice(0, 7).map((c) => {
                  const Icon = iconFor(c.slug)
                  const on = chosenMain?.id === c.id
                  return (
                    <button key={c.id} type="button" onClick={() => set('categoryId', c.id)} aria-pressed={on}
                      className={cn('flex flex-col items-center gap-1 rounded-2xl border-2 bg-card px-1 py-3 text-[11px] font-semibold leading-tight transition', on ? 'border-primary bg-primary/10 text-primary' : 'hover:border-primary/40')}>
                      <Icon className="size-6" /><span className="line-clamp-2 text-center">{t(c.name)}</span>
                    </button>
                  )
                })}
                <button type="button" onClick={() => setFinderOpen(true)} className="flex flex-col items-center gap-1 rounded-2xl border-2 border-dashed bg-card px-1 py-3 text-[11px] font-semibold text-muted-foreground hover:border-primary/40">
                  <LayoutGrid className="size-6" />{t('More')}
                </button>
              </div>
              {subs.length > 0 && (
                <div className="mt-3 animate-in fade-in duration-300">
                  <p className="text-xs font-semibold text-muted-foreground">{t('Which type?')}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {subs.map((c) => (
                      <button key={c.id} type="button" onClick={() => set('categoryId', c.id)} aria-pressed={form.categoryId === c.id}
                        className={cn('rounded-full border px-3 py-1.5 text-sm font-medium transition', form.categoryId === c.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted')}>{t(c.name)}</button>
                    ))}
                  </div>
                </div>
              )}
              {chosen && !mains.slice(0, 7).some((m) => m.id === chosenMain?.id) && <p className="mt-2 text-sm font-semibold text-primary">✓ {t(chosen.name)}</p>}
              {errors.categoryId && <p className="mt-1 text-sm text-destructive">{errors.categoryId}</p>}
            </div>
            <div>
              <p className="text-sm font-bold">{t('Condition')}</p>
              <div className="mt-2 flex gap-2">
                {([['NEW', 'New'], ['LIKE_NEW', 'Like new'], ['USED', 'Used']] as const).map(([v, l]) => (
                  <button key={v} type="button" onClick={() => set('condition', v)} aria-pressed={form.condition === v}
                    className={cn('rounded-full border px-4 py-2 text-sm font-semibold transition', form.condition === v ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted')}>{t(l)}</button>
                ))}
              </div>
            </div>
            <CategoryFinder open={finderOpen} onOpenChange={setFinderOpen} categories={all} currentSlug={chosen?.slug ?? ''}
              onPick={(slug) => { const c = all.find((x) => x.slug === slug); if (c) set('categoryId', c.id) }} />
          </section>
        )}

        {step === 2 && (
          <section className="space-y-5">
            <h1 className="text-2xl font-extrabold tracking-tight">{t('Price and details')}</h1>
            <div>
              <label htmlFor="np-price" className="text-sm font-bold">{t('Price')}</label>
              <div className={cn('mt-1.5 flex items-baseline gap-2 rounded-2xl border-2 bg-card px-4 py-2 focus-within:border-primary', errors.price ? 'border-destructive' : 'border-primary/60')}>
                <input id="np-price" inputMode="numeric" value={form.price} placeholder="0" autoFocus
                  onChange={(e) => set('price', e.target.value.replace(/[^0-9.]/g, ''))}
                  className="w-full bg-transparent text-4xl font-extrabold tabular-nums outline-none placeholder:text-muted-foreground/40" />
                <span className="font-bold text-muted-foreground">{t('birr')}</span>
              </div>
              {errors.price && <p className="mt-1 text-sm text-destructive">{errors.price}</p>}
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-2xl border bg-card px-4 py-3 font-semibold">
              <span>{t('Price negotiable')}<span className="block text-xs font-normal text-muted-foreground">{t('Buyers may offer less')}</span></span>
              <input type="checkbox" className="peer sr-only" checked={form.negotiable} onChange={(e) => set('negotiable', e.target.checked)} />
              <span className="relative h-7 w-12 rounded-full bg-muted transition peer-checked:bg-[#1E7A4E] after:absolute after:left-1 after:top-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" aria-hidden />
            </label>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-bold">{t('How many do you have?')}</p>
              <div className="flex items-center overflow-hidden rounded-xl border bg-card">
                <button type="button" aria-label={t('Remove one')} onClick={() => set('quantity', Math.max(1, form.quantity - 1))} className="grid size-11 place-items-center hover:bg-muted"><Minus className="size-4" /></button>
                <input aria-label={t('Quantity')} inputMode="numeric" value={form.quantity} onChange={(e) => set('quantity', Math.max(1, Math.min(9999, Number(e.target.value.replace(/\D/g, '')) || 1)))}
                  className="h-11 w-14 border-x bg-transparent text-center text-lg font-bold tabular-nums outline-none" />
                <button type="button" aria-label={t('Add one')} onClick={() => set('quantity', Math.min(9999, form.quantity + 1))} className="grid size-11 place-items-center hover:bg-muted"><Plus className="size-4" /></button>
              </div>
            </div>
            <div>
              <label htmlFor="np-area" className="text-sm font-bold">{t('Where is it?')}</label>
              <Input id="np-area" value={form.area} maxLength={120} onChange={(e) => set('area', e.target.value)} placeholder={t('e.g. Arada')} className="mt-1.5 h-11" />
              {shop.area && form.area === shop.area && <p className="mt-1 text-xs text-muted-foreground">{t('From your shop. Change it if the item is somewhere else.')}</p>}
            </div>
            <SpecFields categoryId={form.categoryId} value={form.specs} onChange={(s) => set('specs', s)} errors={errors} />
            <div>
              <label htmlFor="np-desc" className="text-sm font-bold">{t('Description')}</label>
              <Textarea id="np-desc" rows={4} maxLength={4000} value={form.description} onChange={(e) => set('description', e.target.value)}
                placeholder={t('Size? Colour? Material? How old? Delivery?')} className="mt-1.5 text-base" />
              <p className="mt-1 text-xs text-muted-foreground">{t('Short answers are enough.')}</p>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="space-y-5">
            <h1 className="text-2xl font-extrabold tracking-tight">{t('This is what buyers see')}</h1>
            <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
              <div className="relative aspect-[4/3] bg-muted">
                {photos[0] ? <img src={photos[0].url} alt="" className="size-full object-cover" /> : <span className="grid size-full place-items-center text-muted-foreground"><Package className="size-12" /></span>}
                {photos.length > 1 && <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-xs font-semibold text-white">1/{photos.length}</span>}
              </div>
              <div className="space-y-1 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{chosen ? t(chosen.name) : ''}{form.condition ? ` · ${t(form.condition === 'NEW' ? 'New' : form.condition === 'LIKE_NEW' ? 'Like new' : 'Used')}` : ''}</p>
                <p className="text-lg font-bold leading-snug">{form.name}</p>
                <p className="text-sm text-muted-foreground">{shop.name}{form.area ? ` · ${form.area}` : ''}</p>
                <p className="pt-1 text-2xl font-extrabold">{formatETB(price || 0)} {form.negotiable && <span className="text-sm font-semibold text-[#1E7A4E]">{t('Negotiable')}</span>}</p>
                {form.description && <p className="line-clamp-3 pt-1 text-sm text-muted-foreground">{form.description}</p>}
              </div>
            </div>
            <div className="rounded-2xl border bg-card p-4">
              <div className="flex items-center justify-between text-sm font-bold">
                <span>{t('Listing strength')}</span>
                <span className={strength >= 70 ? 'text-[#1E7A4E]' : 'text-amber-ink'}>{strength >= 85 ? t('Great') : strength >= 70 ? t('Good') : t('Can be better')} · {strength}%</span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-to-r from-[#F2B300] to-[#1E7A4E] transition-all duration-700" style={{ width: `${strength}%` }} /></div>
              {nextTip && (
                <button type="button" onClick={() => setStep(nextTip.includes('photo') ? 0 : nextTip.includes('name') ? 1 : 2)} className="mt-3 flex w-full items-center gap-2 text-left text-sm text-primary">
                  <Plus className="size-4 shrink-0" /><span className="flex-1">{nextTip}</span><ChevronRight className="size-4" />
                </button>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{t('{n} available', { n: form.quantity })} · {t('You can change everything later.')}</p>
          </section>
        )}
      </div>

      {/* Back / Next, always at the bottom of the screen on phones */}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t bg-background/95 px-4 py-3 backdrop-blur md:static md:mt-8 md:border-0 md:bg-transparent md:p-0">
        <div className="mx-auto flex max-w-xl gap-2">
          {step > 0 && <Button variant="outline" className="h-12 flex-1 rounded-full text-base" disabled={!!publishing} onClick={() => setStep(step - 1)}>{t('Back')}</Button>}
          {step < 3
            ? <Button className="h-12 flex-[2] rounded-full text-base" onClick={next}>{step === 0 ? t('Next: what is it?') : step === 2 ? t('Preview') : t('Next')}</Button>
            : <Button className="h-12 flex-[2] rounded-full text-base" disabled={!!publishing} onClick={() => void publish()}>{publishing ? <><Loader2 className="animate-spin" /> {publishing}</> : t('Publish')}</Button>}
        </div>
      </div>

      <ProductCamera open={cameraOpen} onOpenChange={setCameraOpen} max={MAX_PHOTOS - photos.length} onDone={(files) => void addFiles(files)} />
      <PhotoCropDialog request={crop} onDone={(f) => { setCrop(null); cropDone.current?.(f); cropDone.current = null }} />
    </div>
  )
}
