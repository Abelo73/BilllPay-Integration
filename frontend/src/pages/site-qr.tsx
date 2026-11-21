import { QrShare } from '@/components/qr-share'
import { useT } from '@/lib/i18n'

/** Sodo Gebeya's own QR: scan it and the website opens. For posters, shop stickers, flyers and social media. */
export function SiteQrPage() {
  const t = useT()
  const url = `${window.location.origin}/?ref=qr`
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6 space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">{t('Sodo Gebeya QR code')}</h1>
        <p className="text-muted-foreground">{t('Scan it with any phone camera and Sodo Gebeya opens. Print it, share it, put it everywhere.')}</p>
      </div>
      <QrShare
        url={url}
        title={t('Shop online in Wolaita Sodo')}
        subtitle={t('Buy, sell, hire a pro, find work')}
        amharic="በስልክዎ ካሜራ ስካን ያድርጉ"
        fileName="sodo-gebeya"
      />
    </div>
  )
}
