# Support chat and in-app calls

Written 29 Nov 2026. Branch `feat/social-links`. Not live until merged and deployed.

## 1. Support chat with the Sodo Gebeya team

**What it is.** Each customer has one chat with the team, separate from buyer and seller chats. Text, photos and voice
notes work as in the other chats.

**Customer.** Footer → "Contact Sodo Gebeya" opens `/support`. Signed-in customers only.

**Team.** Admin → **Support chats**. Pick a chat from the list, or type a customer's email and press **Open**.
Staff can write text, photos and voice. Admins (ADMIN role) write; support staff (SUPPORT role) can read.

**Privacy rules.**
- A customer sees only their own thread. Anyone else gets "not found".
- Customers never see which staff member wrote a message. Staff see the writer's email on their screen.
- Photos and voice notes are stored under `private/support/` and fetched with the sign-in token. They are never public links.
- Messages sent by customers are limited to 30 a minute.
- Notifications carry no message text.

**Database.** Migration `V55__support_chat.sql` adds `support_threads` and `support_messages`. Not yet applied to the
live server.

## 2. In-app voice calls (switch, off by default)

**Switch.** Admin → Features → group **Calls** → "In-app voice calls in chat". Off by default. When it is off the
call button is not shown, and the server refuses call signals.

**What the user sees.** In a chat header, a phone-with-arrow button (both buyer and seller). Press it, the other side's
phone rings in the app. Accept or decline. Mute and hang up during the call. No phone number is shown.

**How it works (WebRTC).**
- The two browsers exchange connection details through the server. The server only relays them over the live channel
  (`POST /api/chats/{id}/call/signal`). Signals are not stored and not logged.
- Audio goes directly between the phones, or through a TURN relay when one is configured.
- Only the two sides of a chat can signal into it. An outsider gets "not found".
- A call with no answer ends after 45 seconds.
- One call at a time per person.

**Settings (server environment or `application.yml`).**
- `app.calls.stun-urls` (default `stun:stun.l.google.com:19302`). The address reveals the phone's network address to the
  STUN provider. Use a server you run if that matters to you.
- `app.calls.turn-url`, `app.calls.turn-username`, `app.calls.turn-credential`. **Needed for calls that go through
  mobile networks or strict firewalls.** Without TURN some calls will fail. Running a TURN server (for example coturn)
  is a server task that needs your go-ahead.

**Legal.** The switch is off by default. Voice-over-IP rules differ by country. Check the rules of each country before
you switch calls on there. This is not legal advice.

## Tests

- `SupportChatIntegrationTest` (2): the team writes to the right customer; staff email never shown to customers; roles
  and empty messages refused.
- `CallSignalIntegrationTest` (2): off until the switch is on; only the two sides can signal; unknown types and oversized
  data refused; the config endpoint lists the servers.
- Existing `ChatIntegrationTest` (10), `ChatCallIntegrationTest` (3), `FeaturesIntegrationTest` (2),
  `SocialLinkRuleTest` (2) still pass.
- Frontend: type check and production build pass.

## Not done yet

- Not opened in a browser yet. The call audio has never been tested on two real phones.
- No TURN server configured, so calls across some networks will fail until one is set up.
- Team messages do not notify the customer by SMS or Telegram; the customer sees them in the app.
- Offers, locations and other buyer-chat features are not in support chat.
- Calls are one-to-one, audio only. No video.
