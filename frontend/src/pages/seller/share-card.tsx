import { Check, Copy, QrCode, Share2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { useT } from '@/lib/i18n'
import type { MyShop } from '@/lib/seller-api'

/** The seller's own shop link, first on their home screen: copy it, share it, or get the QR poster. */
export function ShareShopCard({ shop }: { shop: MyShop }) {
  const t = useT()
  const [copied, setCopied] = useState(false)
  const url = `${window.location.origin}/shops/${encodeURIComponent(shop.slug)}`
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error(t('Copy did not work. Press and hold the link above to copy it.'))
    }
  }
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <div className="gifaata-band h-1.5" aria-hidden />
      <div className="space-y-3 p-4">
        <div>
          <p className="font-bold">{t('Your shop link')}</p>
          <p className="text-sm text-muted-foreground">{t('Share it on Telegram, WhatsApp or Facebook: people see all your products.')}</p>
        </div>
        <p className="break-all rounded-xl bg-muted px-3 py-2 text-sm font-semibold text-primary">{url}</p>
        {shop.status !== 'APPROVED' && (
          <p className="text-xs text-amber-ink">{t('Your link works once Sodo Gebeya approves your shop.')}</p>
        )}
        <div className="grid grid-cols-3 gap-2">
          <Button variant="outline" className="h-11" onClick={() => void copy()}>
            {copied ? <Check /> : <Copy />} {copied ? t('Copied') : t('Copy')}
          </Button>
          <Button variant="outline" className="h-11" onClick={() => {
            if (typeof navigator.share === 'function') void navigator.share({ title: shop.name, text: shop.name, url }).catch(() => undefined)
            else void copy()
          }}>
            <Share2 /> {t('Share')}
          </Button>
          <Button asChild className="h-11">
            <Link to="/seller/qr"><QrCode /> {t('QR code')}</Link>
          </Button>
        </div>
        <Link to="/invite" className="block text-center text-sm font-semibold text-primary hover:underline">{t('Invite friends to Sodo Gebeya and see the top inviters')}</Link>
      </div>
    </div>
  )
}
