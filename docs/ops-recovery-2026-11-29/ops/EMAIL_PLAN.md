# Email updates and incident notices (Phase 3 plan)

Status: **plan only. Nothing is built or sent.** The vendor choice and the sending domain are yours to make; the code follows that choice.

## What the shop already has

- Sign-up codes and order emails already go out through SMTP (`MAIL_*` and `SMTP_*` in `.env.example`). Mailpit is the test inbox.
- The staging server already sends through Brevo, using `sodogebeya@blinkethio.com`, which is verified in Brevo (per `deploy/README.md`). That is shared with Blink staging (300 emails a day in total).

## Provider comparison

Checked 29 Nov 2026 by web search; confirm the figures on each provider's pricing page before you pay for anything.

| | Brevo | Resend | Amazon SES |
|---|---|---|---|
| Free tier | Free plan, 300 emails per day, shared between marketing and transactional mail ([Brevo help](https://help.brevo.com/hc/en-us/articles/208580669)); "Sent with Brevo" footer on free mail | 3,000 a month, capped at 100 a day; one domain on free ([Resend pricing](https://resend.com/pricing), [third-party summary](https://www.activepieces.com/blog/resend-pricing-2026-free-tier-plans-and-limits.md)); one source gives 2,000, treat as outdated | The 12-month SES free tier is closed to new customers from 21 Jul 2026. New accounts get AWS credits and a plan choice ([AWS](https://aws.amazon.com/about-aws/whats-new/2026/07/amazon-ses-pricing-plans/)) |
| Paid entry (approx.) | from about $9/month to drop the daily cap | about $20/month for 50,000 emails | pay-as-you-go, per thousand emails |
| SMTP | yes (already set up) | yes (SMTP and API) | yes (SMTP and API) |
| Works for a developer in Ethiopia | Signing up and sending SMTP: not verified. Needs a check of account verification and card requirements | Not verified | Not verified. Eligibility for new accounts from outside supported regions was not found in search |
| Fit for this shop | Best now: free, no card needed for the free plan (to verify), already integrated | Good second choice: higher monthly cap, 100 a day limit | Skip for now: credit-based, extra setup, unclear eligibility |

**Recommendation: Brevo for the pilot**, because it is already configured on the server and its 300-a-day allowance covers an update to a few hundred users. Revisit when the list passes about 300 people, or when daily sends pass ~250. For a dedicated sending domain (not `blinkethio.com`), the shop needs its own domain first.

**Please confirm:** Brevo, or Resend. Then I will build the code.

## DNS records (template)

Use the exact values the provider shows in its "Senders & domains" page. Do not copy example values; they change.

```
; SPF: one TXT record per domain, combine includes into one line
sodogebeya.example.  TXT  "v=spf1 include:<value from Brevo> ~all"

; DKIM: a TXT record at the selector name the provider gives you
<selector>._domainkey.sodogebeya.example.  TXT  "<key from the provider>"

; DMARC: start with monitoring only (p=none), then tighten to p=quarantine after 2 weeks of clean reports
_dmarc.sodogebeya.example.  TXT  "v=DMARC1; p=none; rua=mailto:<reports address>; adkim=s; aspf=s"
```
Current status: the existing sender uses `blinkethio.com`. Its SPF, DKIM and DMARC were set up for Blink; check them before sending to real users with that sender.

## Consent and suppression (the model to build)

- `users.email_consent_at`, `email_consent_source` (sign-up, form, admin import), `email_unsubscribed_at`, `email_hard_bounce_at`.
- Two types: **SERVICE** (account, safety, incidents, order emails: no unsubscribe needed but still never sent to a bounced address) and **OPTIONAL** (product news: needs a one-click unsubscribe link in each email and a preferences page).
- A recipient is sent to only if: not unsubscribed, no hard bounce, and for OPTIONAL: consent recorded.
- Delivery log table: sent, failed, bounced, with the provider message id and no body text.

## Sending safety (the design)

- **Sandbox flag**: sends only to the operator's address.
- **Dry run**: lists the recipient count and a sample, sends nothing.
- **Confirm step**: shows the exact recipient count and the audience name before sending.
- **Queue**: background worker, rate-limited (e.g. 2 per second), retries with back-off, de-duplication by (campaign, recipient).
- **Never** shows the recipient list in the admin page; only counts.
- Audiences: all users, sellers, sellers with no listings, inactive 14+ days.
- Templates: Product update, Incident notice, Seller nudge ("list your first item"). Plain HTML, mobile first, Amharic and English, UTF-8.

## What is not decided

1. The vendor (above).
2. The sending domain.
3. Whether optional marketing emails are allowed for users who signed up before this change (they have no recorded consent). Recommendation: no; ask people to opt in once in the app.

## How I will send an update safely (runbook, to finish when built)

1. Write the update; preview it in the admin page on a phone.
2. Send a test to yourself (sandbox on).
3. Dry run: check the count and audience.
4. Confirm: the exact count is shown; press send.
5. Watch the delivery log for 15 minutes: failures and bounces.
6. Keep the campaign in the log; never resend to the same audience without checking who got it.
