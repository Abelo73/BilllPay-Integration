# Social media, phone and the chat call button: how they work

Written 29 Nov 2026. Branch `feat/social-links`. Not live until merged and deployed.

## What staff set (Admin → Features, no developer and no deploy)

| Setting | Default | What it does |
|---|---|---|
| Username on every platform (`social_username`) | `sodogebeya` | One name for Facebook, Telegram, Instagram and TikTok. Letters, numbers, dots and underscores only, up to 30 |
| Show Facebook / Telegram channel / Instagram / TikTok / WhatsApp | **off** | Turns a platform on. Turn it on only after the account with that username exists |
| Sodo Gebeya phone (`support_phone`) | empty | Shown in the footer as a tap-to-call number. Also used for the WhatsApp link |
| Show the seller's phone (`show_seller_phone`) | on | Controls the product-page "Show phone number" button **and** the chat Call button |

Nothing public appears until a switch is turned on, so no link points to an account that does not exist yet.

## Where the links show

- **Footer** (desktop and phone): under "Stay Connected", with the Sodo phone number above them.
- **Shop pages and product pages** (`SocialLinksBar variant="inline"`): a "Follow Sodo Gebeya" box at the bottom. Phones get a horizontal row of 44 px buttons; larger screens get a wrapped row.
- Links open in a new tab with `rel="noopener noreferrer"`.

One component (`frontend/src/components/social-links-bar.tsx`) is reused everywhere, so a new place can show the links with one line.

## Chat: the Call button (buyers)

- Shown in the chat header only to the **buyer** of a conversation, and only when "show the seller's phone" is on.
- First press: the server returns the shop's name and phone, and logs the press in `contact_reveals` (who, which product, which shop, when). The button then becomes a call link showing the number.
- Limit: shares the daily limit of 40 phone reveals per person with the product page.
- Sellers do not get a call button in chat. A seller can't see the buyer's phone number from this feature.
- A shop with no phone number gets: "This seller can only be reached by chat."

## Rules the system enforces

- Username: `^[A-Za-z0-9._]{1,30}$`, checked on save (backend) and before any link is built (frontend).
- WhatsApp: the Sodo phone is turned into `https://wa.me/<digits>` with the country code (`0912…` becomes `251912…`).
- Phone links (`tel:`) keep a leading `+` and need at least 7 digits.
- Only the five platforms above can be linked. Other text cannot become a link.

## Tests

- Backend: `SocialLinkRuleTest` (2), `ChatCallIntegrationTest` (3: buyer gets the number and the press is logged; seller refused; refused when the switch is off). Existing `ChatIntegrationTest` (10) and `FeaturesIntegrationTest` (2) still pass.
- Frontend: `node --experimental-strip-types --test tests/social-links.test.ts` (6 tests) and `tests/interests-core.test.ts`.

## Not done (needs you)

- Posting to Facebook, Telegram or Instagram automatically. This needs each platform's developer access and tokens; nothing was built.
- Telegram channel, Instagram and TikTok accounts with the username `sodogebeya`: to be created by you. Then turn the switches on.
- A call button for sellers (to call a buyer). Not built: it would need the buyer to agree to share their number.
