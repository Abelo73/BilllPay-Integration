# Social media links in the footer: how to add them

Feature: links to Sodo Gebeya's Facebook, Telegram, Instagram, TikTok and WhatsApp, shown in the footer under "Stay Connected".

## Who does what

- **Staff (no developer needed):** Admin → **Features** → group **Social media** → paste the full link → Save. The change shows within a minute. Empty = hidden.
- **Developer:** nothing, unless a new platform is wanted (then add one key in `backend/.../config/Features.java` and one entry in `frontend/src/lib/social-links.ts`).

## Rules the system enforces

- Only `https://` links are accepted (both in the admin save and in the footer). Anything else is refused with a message.
- No user name or password inside the link.
- Links open in a new tab with `rel="noopener noreferrer"`.
- Nothing is shown until a link is filled in, so the live site looks the same until then.

## What to paste

| Platform | Example shape | Notes |
|---|---|---|
| Facebook page | `https://www.facebook.com/<page name>` | The Page "Sodo Gebeya" exists; copy its address from the browser |
| Telegram channel | `https://t.me/<channel name>` | The channel has to be created first (see the blocked list) |
| Instagram | `https://www.instagram.com/<account>` | Account must be created first |
| TikTok | `https://www.tiktok.com/@<account>` | Account must be created first |
| WhatsApp | `https://wa.me/<country code and number>` | Number without spaces or +, e.g. 2519XXXXXXXX |

Do not paste a phone number on its own: only the WhatsApp link is public. Keep the business phone out of posts unless the business has chosen to share it.

## Tests

- Backend: `SocialLinkRuleTest` (3 tests) in `backend/src/test/java/et/tenapay/shop/config/`.
- Frontend: `node --experimental-strip-types --test tests/social-links.test.ts` (4 tests).
