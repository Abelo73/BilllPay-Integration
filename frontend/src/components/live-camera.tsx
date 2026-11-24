import { Camera, RefreshCw, ShieldCheck, Sun, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Stage = 'starting' | 'ready' | 'countdown' | 'preview' | 'error'

/**
 * A live selfie: the front camera with a face circle, a 3-2-1 countdown and a flash, then "Use this photo" or "Retake".
 * There is no gallery button: the photo has to be taken now. Gives back a square JPEG (720 × 720).
 */
export function LiveCamera({ open, onOpenChange, onCapture }: { open: boolean; onOpenChange: (open: boolean) => void; onCapture: (photo: Blob) => void }) {
  const t = useT()
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [stage, setStage] = useState<Stage>('starting')
  const [count, setCount] = useState(3)
  const [flash, setFlash] = useState(false)
  const [error, setError] = useState('')
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null)

  const stop = useCallback(() => {
    stream.current?.getTracks().forEach((tr) => tr.stop())
    stream.current = null
  }, [])

  const start = useCallback(async () => {
    setStage('starting')
    setError('')
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(t('This browser cannot open the camera. Open Sodo Gebeya in Chrome on your phone.'))
      setStage('error')
      return
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false })
      stream.current = s
      if (video.current) {
        video.current.srcObject = s
        await video.current.play().catch(() => undefined)
      }
      setStage('ready')
    } catch (e) {
      const name = e instanceof DOMException ? e.name : ''
      setError(name === 'NotAllowedError'
        ? t('The camera is blocked. Tap the lock or settings icon next to the web address, allow the Camera, then try again.')
        : name === 'NotFoundError' || name === 'OverconstrainedError'
          ? t('No camera found on this device. Open Sodo Gebeya on your phone to take your seller photo.')
          : t('The camera could not start. Close other apps using it and try again.'))
      setStage('error')
    }
  }, [t])

  useEffect(() => {
    if (!open) {
      stop()
      return
    }
    setPhoto(null)
    void start()
    return stop
  }, [open, start, stop])

  // 3, 2, 1, then the photo
  useEffect(() => {
    if (stage !== 'countdown') return
    if (count === 0) {
      const v = video.current
      if (!v || !v.videoWidth) return
      const size = Math.min(v.videoWidth, v.videoHeight)
      const canvas = document.createElement('canvas')
      canvas.width = 720
      canvas.height = 720
      const ctx = canvas.getContext('2d')!
      // the same mirror image the person saw on screen
      ctx.translate(720, 0)
      ctx.scale(-1, 1)
      ctx.drawImage(v, (v.videoWidth - size) / 2, (v.videoHeight - size) / 2, size, size, 0, 0, 720, 720)
      setFlash(true)
      window.setTimeout(() => setFlash(false), 350)
      canvas.toBlob((b) => {
        if (!b) return
        setPhoto({ blob: b, url: URL.createObjectURL(b) })
        setStage('preview')
        stop()
      }, 'image/jpeg', 0.9)
      return
    }
    const id = window.setTimeout(() => setCount((c) => c - 1), 800)
    return () => window.clearTimeout(id)
  }, [stage, count, stop])

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url) }, [photo])

  const retake = () => { setPhoto(null); void start() }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden bg-[#161616] p-0 text-white sm:max-w-md" showCloseButton={false}>
        <div className="flex items-center justify-between px-4 pt-4">
          <div>
            <DialogTitle className="text-lg font-bold text-white">{t('Your seller photo')}</DialogTitle>
            <DialogDescription className="text-xs text-white/65">{t('A live photo, taken now, helps buyers trust you.')}</DialogDescription>
          </div>
          <button type="button" aria-label={t('Close')} onClick={() => onOpenChange(false)} className="grid size-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"><X className="size-5" /></button>
        </div>

        <div className="relative mx-4 mt-4 aspect-square overflow-hidden rounded-3xl bg-black">
          {stage === 'preview' && photo ? (
            <img src={photo.url} alt={t('Your photo')} className="size-full object-cover" />
          ) : (
            <video ref={video} playsInline muted className={cn('size-full -scale-x-100 object-cover transition-opacity duration-500', stage === 'ready' || stage === 'countdown' ? 'opacity-100' : 'opacity-0')} />
          )}

          {stage !== 'preview' && stage !== 'error' && (
            <>
              {/* everything outside the face circle is dimmed */}
              <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
                <defs><mask id="face-hole"><rect width="100" height="100" fill="white" /><ellipse cx="50" cy="47" rx="29" ry="36" fill="black" /></mask></defs>
                <rect width="100" height="100" fill="rgb(22 22 22 / 0.62)" mask="url(#face-hole)" />
                <ellipse cx="50" cy="47" rx="29" ry="36" fill="none" stroke="#F2B300" strokeWidth="0.9" strokeDasharray={stage === 'countdown' ? '0' : '3 2'}
                  className={cn(stage === 'ready' && 'animate-pulse')} />
              </svg>
              {stage === 'starting' && <p className="absolute inset-0 grid place-items-center text-sm text-white/80">{t('Opening the camera…')}</p>}
              {stage === 'countdown' && count > 0 && (
                <span key={count} className="absolute inset-0 grid place-items-center text-8xl font-extrabold text-white drop-shadow-[0_4px_20px_rgb(0_0_0/0.6)] animate-in zoom-in-50 fade-in duration-300">{count}</span>
              )}
            </>
          )}
          {flash && <span className="absolute inset-0 bg-white animate-out fade-out duration-300" aria-hidden />}

          {stage === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
              <Camera className="size-10 text-[#F2B300]" />
              <p className="text-sm">{error}</p>
            </div>
          )}
        </div>

        <div className="space-y-3 p-4">
          {stage === 'ready' && (
            <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-white/70">
              <li className="flex items-center gap-1"><Sun className="size-3.5" /> {t('Good light')}</li>
              <li>{t('Face in the circle')}</li>
              <li>{t('No hat or sunglasses')}</li>
            </ul>
          )}
          {stage === 'preview' ? (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" className="h-12 border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white" onClick={retake}><RefreshCw /> {t('Retake')}</Button>
              <Button className="h-12 bg-[#F2B300] text-[#161616] hover:bg-[#F2B300]/90" onClick={() => { if (photo) { onCapture(photo.blob); onOpenChange(false) } }}>{t('Use this photo')}</Button>
            </div>
          ) : stage === 'error' ? (
            <Button className="h-12 w-full bg-[#F2B300] text-[#161616] hover:bg-[#F2B300]/90" onClick={() => void start()}><RefreshCw /> {t('Try again')}</Button>
          ) : (
            <Button className="h-14 w-full rounded-full bg-[#C1121F] text-base font-bold hover:bg-[#C1121F]/90" disabled={stage !== 'ready'}
              onClick={() => { setCount(3); setStage('countdown') }}>
              <Camera className="size-5" /> {stage === 'countdown' ? t('Hold still…') : t('Take my photo')}
            </Button>
          )}
          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-white/55"><ShieldCheck className="size-3.5" /> {t('Shown as your profile picture. The Sodo Gebeya team may check it.')}</p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
