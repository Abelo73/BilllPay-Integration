import { Camera, Check, RefreshCw, SwitchCamera, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'

/**
 * Product photos straight from the camera: the back camera with a 4:3 frame (the shape listings use), a shutter,
 * several photos in a row with thumbnails, then "Use N photos". Each photo then goes through the same "place your
 * photo" step as gallery photos. Where the browser cannot open the camera, the phone's own camera app is used instead.
 */
export function ProductCamera({ open, onOpenChange, max, onDone }: { open: boolean; onOpenChange: (open: boolean) => void; max: number; onDone: (files: File[]) => void }) {
  const t = useT()
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const fallback = useRef<HTMLInputElement>(null)
  const [facing, setFacing] = useState<'environment' | 'user'>('environment')
  const [state, setState] = useState<'starting' | 'ready' | 'error'>('starting')
  const [error, setError] = useState('')
  const [shots, setShots] = useState<{ file: File; url: string }[]>([])
  const [flash, setFlash] = useState(false)

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((tr) => tr.stop())
    stream.current = null
  }, [])

  const start = useCallback(async (mode: 'environment' | 'user') => {
    stop()
    setState('starting')
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(t('This browser cannot open the camera here. Use your phone camera instead.'))
      setState('error')
      return
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: mode }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false })
      stream.current = s
      if (video.current) {
        video.current.srcObject = s
        await video.current.play().catch(() => undefined)
      }
      setState('ready')
    } catch (e) {
      const name = e instanceof DOMException ? e.name : ''
      setError(name === 'NotAllowedError'
        ? t('The camera is blocked. Tap the lock or settings icon next to the web address, allow the Camera, then try again.')
        : t('The camera could not start here. Use your phone camera instead.'))
      setState('error')
    }
  }, [stop, t])

  useEffect(() => {
    if (!open) { stop(); return }
    void start(facing)
    return stop
  }, [open, facing, start, stop])

  // forget the photos when the window closes
  useEffect(() => {
    if (open) return
    setShots((old) => { old.forEach((s) => URL.revokeObjectURL(s.url)); return [] })
  }, [open])

  const snap = () => {
    const v = video.current
    if (!v || !v.videoWidth || shots.length >= max) return
    // the middle 4:3 of the camera picture, at most 1600 × 1200
    const vw = v.videoWidth
    const vh = v.videoHeight
    let w = vw
    let h = Math.round((vw * 3) / 4)
    if (h > vh) { h = vh; w = Math.round((vh * 4) / 3) }
    const scale = Math.min(1, 1600 / w)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(w * scale)
    canvas.height = Math.round(h * scale)
    const ctx = canvas.getContext('2d')!
    if (facing === 'user') { ctx.translate(canvas.width, 0); ctx.scale(-1, 1) }
    ctx.drawImage(v, (vw - w) / 2, (vh - h) / 2, w, h, 0, 0, canvas.width, canvas.height)
    setFlash(true)
    window.setTimeout(() => setFlash(false), 250)
    canvas.toBlob((b) => {
      if (!b) return
      const file = new File([b], `camera-${Date.now()}.jpg`, { type: 'image/jpeg' })
      setShots((s) => [...s, { file, url: URL.createObjectURL(file) }])
    }, 'image/jpeg', 0.9)
  }

  const finish = () => {
    const files = shots.map((s) => s.file)
    onOpenChange(false)
    if (files.length) onDone(files)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden bg-[#161616] p-0 text-white sm:max-w-lg" showCloseButton={false}>
        <div className="flex items-center justify-between px-4 pt-4">
          <div>
            <DialogTitle className="text-lg font-bold text-white">{t('Take product photos')}</DialogTitle>
            <DialogDescription className="text-xs text-white/65">{t('Good light, the whole item inside the frame, a plain background.')}</DialogDescription>
          </div>
          <button type="button" aria-label={t('Close')} onClick={() => onOpenChange(false)} className="grid size-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"><X className="size-5" /></button>
        </div>

        <div className="relative mx-4 mt-4 aspect-[4/3] overflow-hidden rounded-2xl bg-black">
          <video ref={video} playsInline muted className={cn('size-full object-cover transition-opacity', facing === 'user' && '-scale-x-100', state === 'ready' ? 'opacity-100' : 'opacity-0')} />
          {state === 'ready' && (
            // thirds grid and corner marks to help frame the item
            <svg viewBox="0 0 100 75" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
              {[33.3, 66.6].map((x) => <line key={x} x1={x} y1="0" x2={x} y2="75" stroke="white" strokeOpacity="0.25" strokeWidth="0.25" />)}
              {[25, 50].map((y) => <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="white" strokeOpacity="0.25" strokeWidth="0.25" />)}
              {[[3, 3, 1, 1], [97, 3, -1, 1], [3, 72, 1, -1], [97, 72, -1, -1]].map(([x, y, dx, dy], i) => (
                <path key={i} d={`M${x} ${y + 6 * dy} V${y} H${x + 6 * dx}`} fill="none" stroke="#F2B300" strokeWidth="0.8" strokeLinecap="round" />
              ))}
            </svg>
          )}
          {state === 'starting' && <p className="absolute inset-0 grid place-items-center text-sm text-white/80">{t('Opening the camera…')}</p>}
          {state === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
              <Camera className="size-10 text-[#F2B300]" />
              <p className="text-sm">{error}</p>
              <Button className="bg-[#F2B300] text-[#161616] hover:bg-[#F2B300]/90" onClick={() => fallback.current?.click()}>{t('Open phone camera')}</Button>
            </div>
          )}
          {flash && <span className="absolute inset-0 bg-white animate-out fade-out duration-200" aria-hidden />}
          {shots.length > 0 && <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold">{shots.length} / {max}</span>}
        </div>

        {shots.length > 0 && (
          <div className="mx-4 mt-3 flex gap-2 overflow-x-auto">
            {shots.map((s, i) => (
              <div key={s.url} className="relative shrink-0">
                <img src={s.url} alt={t('Photo {n}', { n: i + 1 })} className="h-14 w-[4.7rem] rounded-lg object-cover ring-1 ring-white/20" />
                <button type="button" aria-label={t('Remove photo')} onClick={() => setShots((all) => { URL.revokeObjectURL(s.url); return all.filter((x) => x !== s) })}
                  className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-[#C1121F] text-white"><X className="size-3" /></button>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 p-4">
          <Button variant="outline" className="h-11 justify-self-start border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
            disabled={state !== 'ready'} onClick={() => setFacing((f) => (f === 'environment' ? 'user' : 'environment'))}>
            <SwitchCamera /> <span className="hidden sm:inline">{t('Switch')}</span>
          </Button>
          <button type="button" aria-label={t('Take photo')} onClick={snap} disabled={state !== 'ready' || shots.length >= max}
            className="grid size-[72px] place-items-center rounded-full bg-white ring-4 ring-white/30 transition active:scale-90 disabled:opacity-40">
            <span className="size-[58px] rounded-full border-2 border-[#161616] bg-[#C1121F]" />
          </button>
          <Button className="h-11 justify-self-end bg-[#F2B300] text-[#161616] hover:bg-[#F2B300]/90" disabled={shots.length === 0} onClick={finish}>
            <Check /> {shots.length > 1 ? t('Use {n} photos', { n: shots.length }) : t('Use photo')}
          </Button>
        </div>
        {state === 'error' && (
          <Button variant="ghost" className="mx-4 mb-4 text-white/80 hover:bg-white/10 hover:text-white" onClick={() => void start(facing)}><RefreshCw /> {t('Try again')}</Button>
        )}
        {/* the phone's own camera app, for browsers that cannot open the camera inside the page */}
        <input ref={fallback} type="file" accept="image/*" capture="environment" className="hidden"
          onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ''; if (f.length) { onOpenChange(false); onDone(f) } }} />
      </DialogContent>
    </Dialog>
  )
}
