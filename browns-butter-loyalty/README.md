# Browns & Butter – Digital Loyalty Card

A digital stamp card for Browns & Butter in an Apple Wallet style, built mobile-first for iPhone Safari.

**Stack:** React 18 · TypeScript · Tailwind CSS · Lucide Icons · Vite, plus a small Node backend with no dependencies.

| iPhone | Desktop |
| --- | --- |
| ![iPhone](docs/iphone.png) | ![Desktop](docs/desktop.png) |

## Start

```bash
cd browns-butter-loyalty
npm install

# Terminal 1 – Backend (stamps are only added here)
STAFF_API_KEY=<long-random-key> npm run server     # http://localhost:8787

# Terminal 2 – Frontend
npm run dev                                          # http://localhost:5173 (proxies /api → 8787)
```

If no backend is reachable, the app shows a **preview mode** with 1/10 stamps. It is read-only, and a note in the footer says so.

## Components

`src/components/`: `Header`, `LoyaltyCard`, `StampGrid` (+ `Stamp`), `ProgressBar`, `RewardSection`, `WalletButton`, `HowItWorks`, `Footer`, `BrandLogo`, `CookieArt`.

- Defaults: `src/config/loyalty.ts` (`TOTAL_STAMPS = 10`, `INITIAL_STAMPS = 1`)
- Data access (read-only): `src/services/loyaltyService.ts`
- Live updates: the card refreshes every 15 s and whenever the page comes back into view. New stamps "pop" in.

## Security model

- When a card is issued, the customer gets an opaque **read token**, stored on the server only as a SHA-256 hash. It can read the card and nothing else.
- The frontend has **no** way to add stamps.
- Stamps are added only through the staff API with an `X-Staff-Key` header (timing-safe comparison). If `STAFF_API_KEY` is not set, the staff API is disabled.
- The welcome stamp (1/10) is set on the server when the card is issued.

| Method | Path | Access |
| --- | --- | --- |
| POST | `/api/loyalty/cards` | public (rate-limited) – issues a card, returns `{cardId, token}` |
| GET | `/api/loyalty/card` | `Authorization: Bearer <token>` |
| GET | `/api/staff/cards/:cardId` | staff |
| POST | `/api/staff/cards/:cardId/stamps` | staff – +1 stamp (409 when the card is full) |
| POST | `/api/staff/cards/:cardId/redeem` | staff – redeems the reward, stamps go back to 0 |

Example (staff):
```bash
curl -X POST -H "X-Staff-Key: $STAFF_API_KEY" http://localhost:8787/api/staff/cards/12345678/stamps
```

For production: put it behind HTTPS, replace the JSON file storage (`server/data/cards.json`) with a database, and build a staff app or POS integration with its own login.

## Configuring the reward

`server/config.json`: `totalStamps`, `initialStamps`, `reward.title`, `reward.description`, `reward.imageUrl` (a product photo; without one, the built-in cookie illustration is used).

## Apple Wallet (prepared)

The "Add to Apple Wallet" button is **only active** when the backend returns `walletPass.available: true` with a URL. That happens only when the following are set:
`WALLET_PASS_ENABLED=true`, `WALLET_PASS_TYPE_ID`, `WALLET_TEAM_ID`, `WALLET_CERT_PATH` (an existing file).

The pass itself still has to be built: a signed `.pkpass` (Pass Type ID certificate from the Apple Developer account, WWDR certificate, for example with `passkit-generator`) in the `/api/wallet/pass` route, served with `Content-Type: application/vnd.apple.pkpass`. Until then the route returns `501` and the button stays disabled. There is no simulated wallet behaviour.

## Branding

The `BROWNS & BUTTER` wordmark (`BrandLogo.tsx`) and the cookie illustration were built in code. Replace them with the official logo and product photos: every use of the logo goes through `BrandLogo`.

## Promo video (Apple Wallet concept)

`promo/browns-butter-wallet.mp4`: 1080×1920, 30 fps, 26.5 s, portrait format (Reels/Stories/TikTok).
Sequence: intro → rewards page → "Add to Apple Wallet" → add sheet → pass lands in the Wallet → scan at checkout → push notification with a new stamp → 10/10 reward unlocked → outro.

- View it live in the browser: open `promo/wallet-promo.html` (plays in a loop)
- Render it again: `node promo/render-video.cjs` (needs Playwright + ffmpeg; frame-accurate, no screen recording)
- Stills: `node promo/render-video.cjs --stills 5,10,16 <folder>`

This is a concept visualization. The QR code is decorative and the other Wallet cards are neutral placeholders.
