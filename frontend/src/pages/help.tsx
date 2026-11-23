import { useMutation } from '@tanstack/react-query'
import { CheckCircle2, KeyRound, Loader2, Lock, MessageCircle, Phone, ShieldAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { request } from '@/lib/api'
import { useT } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { useSession } from '@/store/session'

const PHONE = '+251914088572'
const PHONE_SHOWN = '+251 914 088 572'

const TOPICS = [
  { value: 'FORGOT_PASSWORD', label: 'Forgot my password' },
  { value: 'LOCKED', label: 'Account locked' },
  { value: 'BLOCKED', label: 'Account blocked' },
  { value: 'OTHER', label: 'Something else' },
]
const FROM_LINK: Record<string, string> = { forgot: 'FORGOT_PASSWORD', locked: 'LOCKED', blocked: 'BLOCKED' }

/**
 * Help and support: forgot password, a locked or blocked account, and a "talk to us" form plus call and WhatsApp.
 * The form reaches the team in Admin → Help requests.
 */
export function HelpPage() {
  const t = useT()
  const [params] = useSearchParams()
  const user = useSession((s) => s.session?.user)
  const [topic, setTopic] = useState(FROM_LINK[params.get('topic') ?? ''] ?? 'OTHER')
  const [form, setForm] = useState({ fullName: user?.fullName ?? '', phone: '', email: params.get('email') ?? user?.email ?? '', message: '' })
  const send = useMutation({
    mutationFn: () => request<{ message: string }>('/support', { method: 'POST', body: JSON.stringify({ topic, ...form }) }),
  })
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))
  // links like /help?topic=blocked#talk open straight at the form
  useEffect(() => {
    if (window.location.hash === '#talk') window.setTimeout(() => document.getElementById('talk')?.scrollIntoView({ behavior: 'smooth' }), 150)
  }, [])
  const wa = `https://wa.me/${PHONE.replace('+', '')}?text=${encodeURIComponent(t('Hello Sodo Gebeya, I need help with my account.'))}`

  return (
    <div className="pb-16">
      <section className="bg-[#161616] text-white">
        <div className="gifaata-band h-3" aria-hidden />
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#F2B300]">{t('Help and support')}</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">{t('Can’t sign in? We’ll help.')}</h1>
          <p className="mt-3 max-w-2xl text-white/75">{t('Most problems take a minute to fix. Pick yours below, or talk to us.')}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg" className="bg-[#F2B300] text-[#161616] hover:bg-[#F2B300]/90"><a href={`tel:${PHONE}`}><Phone /> {t('Call us')}</a></Button>
            <Button asChild size="lg" variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"><a href={wa} target="_blank" rel="noreferrer"><MessageCircle /> WhatsApp</a></Button>
            <Button asChild size="lg" variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"><a href="#talk">{t('Send us a message')}</a></Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-4xl space-y-10 px-4 pt-10 sm:px-6">
        <div className="grid gap-4 md:grid-cols-3">
          <Problem icon={KeyRound} title={t('Forgot your password?')}>
            <p>{t('We email you a 6-digit code, then you choose a new password.')}</p>
            <Button asChild className="mt-3 w-full"><Link to="/forgot-password">{t('Reset my password')}</Link></Button>
            <button type="button" onClick={() => { setTopic('FORGOT_PASSWORD'); document.getElementById('talk')?.scrollIntoView({ behavior: 'smooth' }) }} className="mt-2 text-sm font-semibold text-primary hover:underline">{t('No access to your email? Tell us')}</button>
          </Problem>
          <Problem icon={Lock} title={t('Account locked?')}>
            <p>{t('After 5 wrong passwords, your account waits 15 minutes to keep it safe.')}</p>
            <p className="mt-2 font-semibold text-foreground">{t('Don’t want to wait? Reset your password: it unlocks at once.')}</p>
            <Button asChild variant="outline" className="mt-3 w-full"><Link to="/forgot-password">{t('Reset and unlock')}</Link></Button>
          </Problem>
          <Problem icon={ShieldAlert} title={t('Account blocked?')}>
            <p>{t('We sometimes pause an account after reports, to keep buyers and sellers safe.')}</p>
            <p className="mt-2 font-semibold text-foreground">{t('If you think it’s a mistake, ask us to check it.')}</p>
            <Button variant="outline" className="mt-3 w-full" onClick={() => { setTopic('BLOCKED'); document.getElementById('talk')?.scrollIntoView({ behavior: 'smooth' }) }}>{t('Ask us to check')}</Button>
          </Problem>
        </div>

        <section id="talk" className="scroll-mt-24 overflow-hidden rounded-3xl border bg-card">
          <div className="gifaata-band h-2" aria-hidden />
          <div className="grid gap-8 p-6 sm:p-8 md:grid-cols-[1fr_1.3fr]">
            <div>
              <h2 className="text-2xl font-extrabold">{t('Talk to us')}</h2>
              <p className="mt-2 text-muted-foreground">{t('Tell us what happened. We call or message you back, usually the same day.')}</p>
              <ul className="mt-5 space-y-3 text-sm">
                <li><a href={`tel:${PHONE}`} className="flex items-center gap-3 font-semibold hover:text-primary"><span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground"><Phone className="size-5" /></span>{PHONE_SHOWN}</a></li>
                <li><a href={wa} target="_blank" rel="noreferrer" className="flex items-center gap-3 font-semibold hover:text-primary"><span className="grid size-10 place-items-center rounded-full bg-[#25D366] text-white"><MessageCircle className="size-5" /></span>{t('Chat on WhatsApp')}</a></li>
              </ul>
              <p className="mt-5 text-xs text-muted-foreground">{t('We will never ask for your password or a sign-in code. Don’t send them to anyone.')}</p>
            </div>

            {send.isSuccess ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-2xl bg-muted p-8 text-center">
                <CheckCircle2 className="size-12 text-success" />
                <p className="text-lg font-bold">{t('Message sent')}</p>
                <p className="text-sm text-muted-foreground">{send.data.message}</p>
              </div>
            ) : (
              <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send.mutate() }}>
                <div className="flex flex-wrap gap-2">
                  {TOPICS.map((o) => (
                    <button key={o.value} type="button" aria-pressed={topic === o.value} onClick={() => setTopic(o.value)}
                      className={cn('rounded-full border px-3.5 py-2 text-sm font-medium transition', topic === o.value ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted')}>
                      {t(o.label)}
                    </button>
                  ))}
                </div>
                <label className="block text-sm font-semibold">{t('Your name')}<Input required maxLength={200} value={form.fullName} onChange={set('fullName')} className="mt-1 h-11" /></label>
                <label className="block text-sm font-semibold">{t('Phone we can call')}<Input required inputMode="tel" maxLength={30} placeholder="0911 234 567" value={form.phone} onChange={set('phone')} className="mt-1 h-11" /></label>
                <label className="block text-sm font-semibold">{t('Email of your account')} <span className="font-normal text-muted-foreground">{t('(optional)')}</span><Input type="email" maxLength={200} value={form.email} onChange={set('email')} className="mt-1 h-11" /></label>
                <label className="block text-sm font-semibold">{t('What happened?')} <span className="font-normal text-muted-foreground">{t('(optional)')}</span><Textarea rows={3} maxLength={2000} value={form.message} onChange={set('message')} className="mt-1" /></label>
                {send.error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{send.error.message}</p>}
                <Button type="submit" size="lg" className="h-12 w-full" disabled={send.isPending}>{send.isPending && <Loader2 className="animate-spin" />} {t('Send')}</Button>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

function Problem({ icon: Icon, title, children }: { icon: typeof Lock; title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col rounded-2xl border bg-card p-5">
      <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
      <h2 className="mt-3 text-lg font-bold">{title}</h2>
      <div className="mt-1 text-sm text-muted-foreground">{children}</div>
    </div>
  )
}
