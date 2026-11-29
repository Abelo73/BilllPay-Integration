# Call the seller (Phase 4 plan)

Status: **plan only. Nothing is built.** Choose an option before any build.

## The options

| | A. Click-to-call and chat buttons | B. In-app voice calls (WebRTC) | C. Telephony API with masked numbers |
|---|---|---|---|
| What it is | `tel:` link, plus Telegram and WhatsApp links | Browser-to-browser voice, with signalling and TURN/STUN servers | A provider gives a temporary number that forwards to the seller |
| Effort | S (hours) | L (weeks) | M-L (depends on provider) |
| Monthly cost | 0 | TURN server and push costs; a few USD to tens | Per minute plus number rental; check Ethiopia support first (not verified) |
| Data use on phones | none (the phone dialler) | voice data, heavy on slow networks | voice data or normal calls |
| Privacy risk | number shown to logged-in buyers only | IP addresses exposed unless relayed | the shop holds call records |
| Abuse risk | spam calls if numbers are public | harder to block | provider-side blocking needed |
| Low-end phones | works everywhere | battery and CPU cost; not on old Android | works |

## Legal check (must do before anything beyond A)

Voice over IP and call routing have faced restrictions in Ethiopia. **Before building B or C, verify with a lawyer in Ethiopia and the Ethiopian Communications Authority (the telecom regulator):**
1. whether an app may offer calls between users, and whether it must be licensed;
2. whether a provider of masked numbers (C) may operate there;
3. whether recording or storing call metadata is allowed, and for how long;
4. data protection rules that apply to phone numbers.

Option A (a `tel:` link that opens the phone's own dialler) does not route calls through the shop, so it is the lowest-risk step. This is my reading, not legal advice.

## Rules for any option

- Buyers must be logged in to see contact options. Sellers choose what to show (phone, Telegram, WhatsApp, or none).
- Rate limit clicks per buyer and per seller.
- A "Report seller" button and a "Block" option on each contact.
- Log only the click (who, which listing, when). No call recordings by default.
- Admin analytics: contact clicks per listing and per seller.

## Recommended phased plan

1. **Now (A)**: tel, Telegram and WhatsApp buttons on listings and shop pages, shown to logged-in buyers, with the seller's choice of what to show. About a day of work once you say go.
2. **Later**: decide on B or C only after the legal check, and only if the phone buttons don't get used.

**Your choice:** A now? (Recommended.)
