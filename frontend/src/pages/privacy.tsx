import { Lock } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

import { useT } from '@/lib/i18n'

const UPDATED = '26 November 2026'

/**
 * Privacy: what Sodo Gebeya keeps, why, who can see it, how long, and how to ask for a copy or deletion. Written to
 * match what the system really does; change it when the system changes.
 */
export function PrivacyPage() {
  const t = useT()
  return (
    <div className="pb-16">
      <section className="bg-[#161616] text-white">
        <div className="gifaata-band h-3" aria-hidden />
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
          <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.14em] text-[#F2B300]"><Lock className="size-4" /> {t('Privacy')}</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight">{t('How we use and protect your data')}</h1>
          <p className="mt-3 text-white/75">{t('Last updated: {date}', { date: UPDATED })}</p>
        </div>
      </section>

      <div className="mx-auto max-w-3xl space-y-8 px-4 pt-10 sm:px-6">
        <div className="rounded-2xl border-l-4 border-[#F2B300] bg-amber-soft p-5 text-amber-ink">
          <p className="font-bold">{t('In short')}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            <li>{t('We keep only what we need to run the market and keep it safe.')}</li>
            <li>{t('Your data stays on our own server. We never sell it or give it to advertisers.')}</li>
            <li>{t('Your chats are private. Our team reads a chat only when someone reports it.')}</li>
            <li>{t('You can ask for a copy of your data or ask us to delete your account at any time.')}</li>
          </ul>
        </div>

        <Part title="1. Who we are">
          <p>Sodo Gebeya (<b>sodogebeya.blinkethio.com</b>) is the online market of Wolaita Sodo, built and run by Abel Adisu in Wolaita Sodo, Ethiopia. For anything about your data, call or message us on <a className="font-semibold text-primary" href="tel:+251914088572">+251 914 088 572</a>.</p>
        </Part>

        <Part title="2. What we keep">
          <Table rows={[
            ['Your account', 'Name, email, phone number, password (stored only in scrambled form, we can never read it), profile photo and language. If you sign in with Google, we receive your name and email from Google.'],
            ['Your shop and listings', 'Shop name, area, address you choose to show, description, product photos, prices and stock. These are public: that is how buyers find you.'],
            ['Chats', 'Messages, photos and offers between buyers and sellers. Only the two people in the chat see them. Our team reads a chat only when one of them reports it.'],
            ['Orders and payments', 'What was ordered, delivery details and order status. Online payments go through BillPay; we never see your wallet PIN or card details.'],
            ['Seller verification', 'If you ask for the Verified badge: photos of your ID and a selfie. Stored privately and seen only by the Sodo Gebeya team that checks them.'],
            ['Jobs and CVs', 'Your work profile and CV. Employers see your profile only if you make it public. When you apply to a job, that employer receives your CV and phone number.'],
            ['Deliveries', 'A rider can share their live location for a delivery. It is shared only while the parcel is on the way, and the link stops working afterwards.'],
            ['Visits', 'Pages you open, what you search for, where the link came from (for example Telegram or a QR poster), your type of phone and browser, and your IP address with its rough place.'],
            ['Sign-ins', 'Time, IP address and device of each sign-in, to protect your account and spot misuse.'],
          ]} />
        </Part>

        <Part title="3. Why we keep it">
          <ul className="list-disc space-y-1 pl-5">
            <li>To run the market: show listings, connect buyers and sellers, handle orders and deliveries.</li>
            <li>To keep everyone safe: protect accounts, stop fake sellers and fraud, and act on reports.</li>
            <li>To send messages you need: sign-up codes, order updates and replies, by email, SMS or Telegram if you connect it.</li>
            <li>To tell you when something new is added to Sodo Gebeya, by email. Each news email has a link to stop them, and you can turn them off in Account → Profile.</li>
            <li>To improve Sodo Gebeya: see which pages are used and what people search for but cannot find.</li>
          </ul>
        </Part>

        <Part title="4. Who can see what">
          <ul className="list-disc space-y-1 pl-5">
            <li><b>Everyone:</b> shops, listings, reviews, and job profiles that are set to public.</li>
            <li><b>Signed-in buyers:</b> a seller's phone number, when the seller allows it.</li>
            <li><b>Employers:</b> the CV and phone number of people who apply to their job.</li>
            <li><b>The Sodo Gebeya team:</b> what is needed to help you, check sellers and handle reports and problems.</li>
            <li><b>Services that work for us:</b> BillPay (online payments), our email provider (Brevo) and SMS provider (to send messages), and Telegram if you connect it. They use your data only to do that job.</li>
            <li><b>Nobody else.</b> We never sell your data or give it to advertisers. We share it with authorities only when Ethiopian law requires it.</li>
          </ul>
        </Part>

        <Part title="5. How long we keep it">
          <ul className="list-disc space-y-1 pl-5">
            <li>Full IP addresses of visits: <b>30 days</b>. After that only the network part is kept (196.188.12.34 becomes 196.188.12.0).</li>
            <li>Visit records: <b>13 months</b>, then deleted.</li>
            <li>Your account, shop, listings and chats: while you have an account, or until you ask us to delete them.</li>
            <li>Order records may be kept longer when the law asks us to keep financial records.</li>
          </ul>
        </Part>

        <Part title="Location (near me)">
          <p><b>Buyers:</b> when you use "Near me", your location stays on your phone. Only a rough point (about 1 km) is sent to find nearby items, and it is not saved. You can choose an area instead of sharing your location.</p>
          <p><b>Sellers:</b> your shop's place is shown to buyers within about 150 m, unless you choose to show the exact spot. Sellers who sell as "just me" are shown only as their area, never their home.</p>
          <p>Map search and map pictures come from OpenStreetMap. The search only receives the words you type.</p>
        </Part>

        <Part title="6. On your phone">
          <p>We save a few small things in your browser so the site works: your sign-in, language and theme, a random visit number, your area for "near me first", whether you closed the install message, and an invite code you followed. There are no advertising or tracking cookies from other companies.</p>
        </Part>

        <Part title="7. Your rights and choices">
          <ul className="list-disc space-y-1 pl-5">
            <li>See and correct your details at any time in <Link className="font-semibold text-primary" to="/account">Account</Link>.</li>
            <li>Make your job profile private, hide your listings, disconnect Telegram, or stop news emails whenever you want.</li>
            <li>Ask for a copy of your data, or ask us to delete your account: call or message <a className="font-semibold text-primary" href="tel:+251914088572">+251 914 088 572</a>. We answer within a few days.</li>
            <li>These rights follow Ethiopia's Personal Data Protection Proclamation No. 1321/2024.</li>
          </ul>
        </Part>

        <Part title="8. Changes">
          <p>When we change how we use data, we update this page and the date at the top. Big changes are also announced on the site.</p>
        </Part>

        <p className="border-t pt-6 text-sm text-muted-foreground">{t('Questions about your data? Call or message +251 914 088 572.')} · <Link className="font-semibold text-primary" to="/about">{t('About us')}</Link></p>
      </div>
    </div>
  )
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  const t = useT()
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-extrabold">{t(title)}</h2>
      <div className="space-y-2 leading-relaxed text-muted-foreground">{children}</div>
    </section>
  )
}

function Table({ rows }: { rows: [string, string][] }) {
  const t = useT()
  return (
    <div className="divide-y rounded-2xl border bg-card">
      {rows.map(([k, v]) => (
        <div key={k} className="grid gap-1 p-4 sm:grid-cols-[11rem_1fr] sm:gap-4">
          <p className="font-bold text-foreground">{t(k)}</p>
          <p className="text-sm">{v}</p>
        </div>
      ))}
    </div>
  )
}
