import { useMutation } from '@tanstack/react-query'
import { BellOff, Check, Loader2 } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'

import { Button } from '@/components/ui/button'
import { ApiError, request } from '@/lib/api'
import { useT } from '@/lib/i18n'
import { useSeo } from '@/lib/seo'

/**
 * "Stop these emails" from a news email. The member presses the button (a POST), so mail scanners that open every
 * link do not unsubscribe people by accident.
 */
export function UnsubscribePage() {
  const t = useT()
  const [params] = useSearchParams()
  const u = params.get('u') ?? ''
  const tok = params.get('t') ?? ''
  useSeo({ title: 'Stop news emails', noindex: true })
  const stop = useMutation({
    mutationFn: () => request<{ done: boolean }>('/news/unsubscribe', { method: 'POST', body: JSON.stringify({ u, t: tok }) }),
  })
  const bad = !u || !tok || (stop.error instanceof ApiError)

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-20 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-primary/10 text-primary">
        {stop.isSuccess ? <Check className="size-8" /> : <BellOff className="size-8" />}
      </span>
      {stop.isSuccess ? (
        <>
          <h1 className="text-2xl font-extrabold">{t('Done. No more news emails.')}</h1>
          <p className="text-muted-foreground">{t('You will still get emails about your orders and your account. You can turn news back on in your account.')}</p>
          <Button asChild variant="outline" className="rounded-full"><Link to="/">{t('Back to Sodo Gebeya')}</Link></Button>
        </>
      ) : bad ? (
        <>
          <h1 className="text-2xl font-extrabold">{t('This link does not work')}</h1>
          <p className="text-muted-foreground">{t('Sign in and turn news emails off in Account → Profile instead.')}</p>
          <Button asChild className="rounded-full"><Link to="/account?tab=profile">{t('Open my account')}</Link></Button>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-extrabold">{t('Stop news emails from Sodo Gebeya?')}</h1>
          <p className="text-muted-foreground">{t('We email you only when something new is added. Orders and account emails still come.')}</p>
          <Button className="rounded-full" onClick={() => stop.mutate()} disabled={stop.isPending}>
            {stop.isPending && <Loader2 className="animate-spin" />} {t('Yes, stop news emails')}
          </Button>
          <Button asChild variant="ghost" className="rounded-full"><Link to="/">{t('Keep getting them')}</Link></Button>
        </>
      )}
    </div>
  )
}
