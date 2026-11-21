import { AlertTriangle } from 'lucide-react'
import { useOutletContext } from 'react-router'

import { QrShare } from '@/components/qr-share'
import { useT } from '@/lib/i18n'
import type { MyShop } from '@/lib/seller-api'

/** The seller's own QR: scan it and the shop page opens with all its products. For the counter, the door, flyers. */
export function SellerShopQrPage() {
  const t = useT()
  const shop = useOutletContext<MyShop>()
  const url = `${window.location.origin}/shops/${encodeURIComponent(shop.slug)}?ref=qr`
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold">{t('Your shop QR code')}</h2>
        <p className="text-sm text-muted-foreground">{t('Customers scan it and see all your products. Print it for your shop or share it online.')}</p>
      </div>
      {shop.status !== 'APPROVED' && (
        <p className="flex items-start gap-2 rounded-xl bg-amber-soft p-3 text-sm text-amber-ink">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          {t('Your QR works once Sodo Gebeya approves your shop. You can download it now and print it later.')}
        </p>
      )}
      <QrShare
        url={url}
        title={shop.name}
        subtitle={t('Scan to see all our products')}
        amharic="ሁሉንም ምርቶቻችንን ለማየት ስካን ያድርጉ"
        fileName={`${shop.slug}`}
      />
    </div>
  )
}
