import { Check, Copy, Download, QrCode, Share2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { downloadBlob, posterDocument, qrDocument, svgToPng } from '@/lib/brand-qr'
import { useT } from '@/lib/i18n'

/**
 * A QR code people can scan, print or share: a poster preview (Gifaata style), then Download poster, Download QR,
 * Copy link and Share (the phone's share sheet, with the poster attached where the phone allows it).
 */
export function QrShare({ url, title, subtitle, amharic, fileName }: { url: string; title: string; subtitle: string; amharic: string; fileName: string }) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const poster = useMemo(() => posterDocument({ url, title, subtitle, amharic }), [url, title, subtitle, amharic])
  const preview = useMemo(() => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(poster)}`, [poster])

  const run = async (work: () => Promise<void>) => {
    setBusy(true)
    try {
      await work()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('Something went wrong. Please try again.'))
    } finally {
      setBusy(false)
    }
  }
  const posterPng = () => svgToPng(poster, 1240, 1748)
  const canShareFiles = typeof navigator !== 'undefined' && 'canShare' in navigator

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,22rem)_1fr] md:items-start">
      <img src={preview} alt={t('QR code poster for {title}', { title })} className="w-full rounded-2xl border bg-card shadow-lg" />
      <div className="space-y-4">
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-sm font-semibold text-muted-foreground">{t('This QR opens')}</p>
          <p className="mt-1 break-all font-semibold text-primary">{url}</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button className="h-12 rounded-xl text-base" disabled={busy} onClick={() => run(async () => downloadBlob(await posterPng(), `${fileName}-poster.png`))}>
            <Download className="size-5" /> {t('Download poster')}
          </Button>
          <Button variant="outline" className="h-12 rounded-xl text-base" disabled={busy}
            onClick={() => run(async () => downloadBlob(await svgToPng(qrDocument(url), 1024, 1024), `${fileName}-qr.png`))}>
            <QrCode className="size-5" /> {t('Download QR only')}
          </Button>
          <Button variant="outline" className="h-12 rounded-xl text-base" onClick={async () => {
            try {
              await navigator.clipboard.writeText(url)
              setCopied(true)
              window.setTimeout(() => setCopied(false), 2000)
            } catch {
              toast.error(t('Copy did not work. Press and hold the link above to copy it.'))
            }
          }}>
            {copied ? <Check className="size-5" /> : <Copy className="size-5" />} {copied ? t('Copied') : t('Copy link')}
          </Button>
          <Button variant="outline" className="h-12 rounded-xl text-base" disabled={busy} onClick={() => run(async () => {
            if (canShareFiles) {
              const file = new File([await posterPng()], `${fileName}-poster.png`, { type: 'image/png' })
              if (navigator.canShare({ files: [file] })) {
                await navigator.share({ files: [file], title, text: `${title}: ${url}` }).catch(() => undefined)
                return
              }
            }
            if (typeof navigator.share === 'function') {
              await navigator.share({ title, text: title, url }).catch(() => undefined)
              return
            }
            await navigator.clipboard.writeText(url)
            toast.success(t('Link copied. Paste it in Telegram, WhatsApp or Facebook.'))
          })}>
            <Share2 className="size-5" /> {t('Share')}
          </Button>
        </div>
        <ul className="space-y-1.5 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
          <li>{t('Print the poster and put it where customers see it: the counter, the door, your stall.')}</li>
          <li>{t('Post the poster on Facebook and Telegram so people can open it with one scan.')}</li>
          <li>{t('Any phone camera can scan it. No app needed.')}</li>
        </ul>
      </div>
    </div>
  )
}
