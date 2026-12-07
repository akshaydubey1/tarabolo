# Tara Bolo

*Sitaron Ki Suno, Apni Raah Chuno* (सितारों की सुनो, अपनी राह चुनो)

**New here? Read [HANDBOOK.md](HANDBOOK.md) first:** everything about the project in one place.

**Releasing:** see [RELEASE.md](RELEASE.md) (step by step), [SECURITY.md](SECURITY.md) (what is built in and the launch checklist) and [STORE_LISTING.md](STORE_LISTING.md) (store texts, privacy labels, review notes). Every PDF that leaves the app carries the Tara Bolo logo in the header, a watermark and a branded footer (`finishReport` in `apps/mobile/src/lib/report.ts`).

One astrology app for **Vedic (Jyotish)** and **Western** astrology. Users switch between the two, or view both, with one toggle. The business switches between six revenue models with one config file. A single Expo codebase ships to **iOS, Android and the web**.

```
tarabolo/
├── packages/
│   ├── engine/   @tarabolo/engine — astronomy + astrology math (TypeScript, no UI)
│   └── core/     @tarabolo/core   — monetization config, marketplace billing, AI prompt + offline answers
├── apps/
│   ├── mobile/   Expo Router app → iOS, Android, Web (same code)
│   └── api/      Hono + Node API → AI model, wallet, purchases, consultations
└── package.json  npm workspaces
```

## Quick start

```bash
npm install                 # installs every workspace
npm test                    # engine (39) + api (9) tests; core has 10 more: npm test -w @tarabolo/core

# Web
npm run web                 # expo start --web

# Phone (Expo Go or a dev build)
cd apps/mobile && npx expo start      # scan the QR code

# API (optional — the app runs fully on-device without it)
cp apps/api/.env.example apps/api/.env   # add ANTHROPIC_API_KEY
npm run api                 # http://localhost:8787
```

In the app, go to **Settings → Server** and enter your API URL. AI answers, purchases and the wallet then go through the server.

## What's in the app

| Tab | Western | Vedic |
| --- | --- | --- |
| **Today** | Transit-based daily reading, scores, Moon phase | Chandra transit from Rashi, Tara Bala, running dasha, Sade Sati, Panchang |
| **Chart** | Natal wheel (SVG), planets, houses (Placidus / Whole / Equal / Porphyry), aspects, element balance | North and South Indian Kundli, grahas with nakshatra, Vimshottari Mahadasha + Antardasha, Manglik, Navamsa (D9) |
| **Match** | Synastry score with love / communication / stability / passion | Ashtakoota Guna Milan (36), doshas, Manglik compatibility |
| **Ask AI** | An AI model reading the user's computed chart, in the chosen tradition, with safety rules and an offline fallback | same |
| **Experts** | Astrologer marketplace, prepaid wallet, per-minute billed chat, first 5 min free, member discount, commission split | same |

Also included: Panchang (tithi, nakshatra, yoga, karana with end times, sunrise and sunset, Rahu Kaal, Yamaganda, Gulika, Abhijit), a moon calendar, family profiles, a glossary, a premium paywall, a report store, purchase history, region pricing (USD / INR / GBP) and data erase.

## Birth-place search

There are **163,432 places worldwide**: every GeoNames place with 1,000+ people, plus about 28k smaller towns from country-state-city. Each entry carries its state or province, country, coordinates and IANA time zone. Search is case- and accent-insensitive and matches while typing. Old names work too (Bombay, Madras, Calcutta, Poona, Gurgaon), as do state filters (`Raipur, Rajasthan`). Big places rank above tiny namesakes, and the user's region breaks ties.

- **Web:** the app fetches one letter-shard (about 0.4 MB gzipped) from `public/places/` the first time a letter is typed. Run `npm run places:sync -w mobile` (done automatically by `web` / `export:web`).
- **iOS / Android:** the index is bundled and works offline. Each shard is a lazily required module, ASCII-escaped to keep the Hermes bundle small (about 19 MB uncompressed, much less inside the store package).
- **Server:** `GET /api/geo?q=amravati` searches the same index.
- **Not listed?** "Enter coordinates" accepts a pasted `lat, lon` from Google Maps and works out the time zone offline (tz-lookup).
- Rebuild the index with `npm run build -w @tarabolo/geo-data`. Attribution: GeoNames (CC BY 4.0), country-state-city (ODbL). Add new places to `EXTRA` in `scripts/build.mjs`.

## Languages: English, Hindi, Hinglish

The first onboarding step asks for a language; you can change it any time under Settings → Language. Everything follows the choice: screens, sign/planet/nakshatra names, the Panchang (tithi, yoga, karana, vara), the daily reading, Kundli abbreviations, the glossary, astrologer chat replies and AI answers. Hindi uses Devanagari; Hinglish is Hindi in Roman script mixed with English. Translations live in `apps/mobile/src/lib/i18n.ts` (UI) and `packages/engine/src/i18n.ts` + `reading-text.ts` (astrology text).

## Life-guidance chat (future, now, how to proceed)

The Ask AI tab answers from the full calculation, not generic text. Every question is sent with the chart summary **and** a three-year forecast from `computeForecast()` (`packages/engine/src/forecast.ts`):

- Vimshottari Maha/Antar/Pratyantar dashas with exact dates, plus the next sub-periods
- Jupiter, Saturn and Rahu gochar windows by house from your Moon (Vedic) and by house (Western)
- Sade Sati status and dates, upcoming eclipses, Mercury retrogrades

"Future / what to do now / how to proceed" questions get a structured answer: **What lies ahead**, **What to do now**, **How to proceed** (numbered steps tied to the dated windows). The AI is told to cite only dates from the forecast. With no AI available, `buildGuidance()` (`packages/core/src/guidance.ts`) produces the same three sections offline. Chats are saved per profile; the Today screen shows a roadmap card that links into the chat. Server endpoint: `POST /api/guidance`.

## Vastu

`/vastu` (card on Today). Describe the home three ways: **type** room directions on a 3×3 compass, **draw** the plan on a 12×12 grid (set which direction is at the top; mark missing corners as "Not part of house"), or **upload** a floor-plan image, which the AI reads into rooms (server: `POST /api/vastu/read-plan` with `ANTHROPIC_API_KEY`; web artifact: the `sample` capability with images), or which you trace on the grid. `analyzeVastu()` (`packages/engine/src/vastu.ts`) scores 18 room types across 8 directions + Brahmasthan, plus cuts and extensions, and returns doshas (major/medium/minor) with no-demolition remedies in English, Hindi and Hinglish. Ask AI answers home questions from the same analysis.

## Kundli PDF

Chart tab → *Download Kundli PDF*. Page 1: Lagna (D1) and Navamsa (D9) charts, key facts and a short note on what the chart says and how to read it. Page 2: planet table, Panchang of the birth day, Mahadasha timeline and the guidance roadmap. Page 3 (optional): home Vastu. Web renders each A4 page in the browser (correct Devanagari) and writes a PDF (`src/lib/pdf.web.ts`, saved through the artifact `downloads` capability or a normal download); iOS/Android use `expo-print` + the share sheet.

## World calendars and daily notification

`/calendars` (card on Today). 18 calendars: Gregorian; Hindu Vikram Samvat (Purnimanta and Amanta, with Adhik maas); Indian National (Shaka); Tamil, Bengali, Malayalam, Nepali solar; Islamic (Umm al-Qura); Hebrew; Chinese; Korean; Persian; Ethiopian; Coptic; Thai Buddhist; Japanese; Minguo. Hindu festivals use the tithi at the traditional time of day (sunrise, midday, aparahna, pradosh or midnight) and match the published 2026 dates in tests. Daily notification: on iOS/Android the next 30 days are scheduled with that day's dates and festivals (`expo-notifications`), refreshed when the app opens; on the open web it uses browser notifications; inside embedded views it falls back to the Today card.

## Sign-in and required clauses

Sign-in is the first screen. Email or phone one-time codes (`/api/auth/otp/start`, `/verify`; 6 digits, 10-minute expiry, 5 tries, 30 s resend limit; Bearer tokens). Plug an email/SMS provider into `OtpSender` in `apps/api/src/index.ts`; without one, dev servers return the code and production refuses. The web demo without a server shows the code on screen and keeps the account on the device. Google/Apple buttons need OAuth keys (expo-auth-session / expo-apple-authentication + server verification) before they work.

Required to tick: 18+, Terms, Privacy + consent for birth data, astrology/Vastu disclaimer, AI notice, payment/refund terms; marketing is optional. The record (`LEGAL_VERSION`, timestamp, items) is stored on device and via `POST /api/auth/consent`; bumping `LEGAL_VERSION` in `packages/core/src/legal.ts` asks everyone to accept again. Settings → Account shows the consent, sign-out, the legal pages, and *Withdraw consent and delete my account* (`DELETE /api/account`).

**Before launch:** fill the bracketed `LEGAL_ENTITY` values (company, address, support email, Grievance Officer, jurisdiction) and have the Terms, Privacy Policy and Refund Policy reviewed by a lawyer for each country you launch in.

## More languages (AI-translated, stored)

English, Hindi and Hinglish are hand-written and switch with one tap (EN · हिं · Hing pill on Today and Ask AI). Settings → *More languages* adds 24 more: Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada, Odia, Malayalam, Punjabi, Sanskrit, Spanish, Thai, Mandarin (Simplified), Cantonese (Traditional), Swahili, Filipino, Cebuano, Ilocano, isiZulu, isiXhosa, Afrikaans, Sepedi, Setswana, Sesotho (`packages/core/src/languages.ts`).

Text is looked up in this order: reviewed pack (bundled `apps/mobile/src/i18n/reviewed/`, or `apps/api/i18n-reviewed/<code>.json` on the server) → the server's stored pack (`data/i18n/<code>.json`) → the device cache → live AI (server `/api/i18n/translate`, or the artifact host's AI). Every result is cached on the device. On the server, a background worker translates the app's English catalog (`npm run i18n:catalog` → `packages/core/src/ui-catalog.json`) whenever the server has been idle for a minute, so packs fill up without anyone waiting. Status: `GET /api/i18n/status`. AI chat replies directly in the chosen language. Translations keep `{placeholders}` (checked), brand names and the tagline. AI text should be reviewed by native speakers before launch; dropping a reviewed JSON in place overrides it.

## Roadmap letter, AI voice and matchmaking

- **Roadmap letter** (Today): the forecast written as a personal letter in the reader's language, on paper in the Kalam handwriting font (Latin + Devanagari; other scripts use the system font), with that language's greeting and blessing. It is signed "Tara Bolo" and never claims a named human wrote it (`packages/core/src/letter.ts`). For AI-translated languages the translation prompt asks for the way a local astrologer in that region writes.
- **AI chat voice**: calm, composed, explains placements like an astrologer, always gives direction, and opens with **Key points** in simple words before the detail. Offline answers follow the same shape.
- **Match report** (`packages/core/src/matchReport.ts`): side-by-side comparison (Moon sign, nakshatra, gana, nadi, yoni, lagna, Venus, Mars, Manglik), each koota with what is strong or what to keep in mind plus what can help, Manglik notes with traditional cancellations, Western synastry strengths, and "what would be best". Never wholly negative; confident but never a guarantee ("can help", "often helps"); tests reject words like "definitely" and "not compatible".

## Monetization switchboard

`packages/core/src/monetization.ts` → `DEFAULT_MONETIZATION.models`:

| Flag | Model | Benchmark |
| --- | --- | --- |
| `subscription` | Premium monthly / yearly with a 7-day trial | CHANI, Astrology Zone |
| `wallet` | Prepaid wallet + per-minute experts, 25% platform fee | Astrotalk |
| `aiCredits` | 3 free AI questions a day, then packs | Co–Star |
| `reports` | One-off reports (Year Ahead, Love, Career, Kundli Milan) | Clickastro |
| `lifetime` | One-time Premium | Moonly |
| `ads` | Free-tier ads | Astrology Zone |

Operators can also flip these at runtime in **Settings → Business** (hide that panel in store builds).

Payments are simulated in this build. Swap `mockPayments` in `apps/api/src/app.ts` for **RevenueCat / StoreKit / Play Billing** (mobile subscriptions), **Stripe** (web) and **Razorpay** (India, UPI).

## Calculation engine

- Planet positions: [astronomy-engine](https://github.com/cosinekitty/astronomy) (MIT; VSOP87 / ELP-based, about 1′ accuracy). The engine avoids Swiss Ephemeris on purpose, because Swiss Ephemeris is AGPL or commercially licensed.
- Ascendant and MC from apparent sidereal time and true obliquity. Placidus uses semi-arc iteration, with a Porphyry fallback in polar latitudes.
- Sidereal zodiac via Lahiri (default), KP or Raman ayanamsa. Rahu/Ketu use the mean node.
- Tests check the Sun and Moon against Meeus's worked examples, check the ascendant against the horizon, and check the Lahiri value, Purnima on a known full moon, DST handling and dasha continuity.

## AI astrologer

The app tries three routes in order:

1. Your API (`/api/ai/chat`), which calls the AI model with the server key. It enforces the free quota and credits.
2. The host page's AI, when the web build runs inside an artifact preview.
3. An offline reading generated from the chart (career, love, money, family, timing, today, personality).

The system prompt (`packages/core/src/ai.ts`) includes the full computed chart. It forbids predictions of death, illness or disaster, redirects medical, legal and financial questions, and bans fear-based remedy selling.

## Production checklist

- [ ] Auth (Clerk / Supabase / Firebase) → replace the `x-user-id` header
- [ ] Postgres instead of the JSON file store (`apps/api/src/store.ts`); tables: users, profiles, wallets, ledger, sessions, purchases
- [ ] Real-time astrologer chat and calls (Stream / Agora / Twilio) plus an astrologer-side app with KYC and payouts
- [ ] Push notifications (Expo Notifications) for the daily reading
- [ ] EAS Build + Submit for the App Store and Play Store; host the web build on Vercel or Netlify (`npx expo export --platform web`)
- [ ] Legal review: India DPDP Act 2023, GDPR, CCPA, RBI rules on prepaid instruments for the wallet, App Store rules on digital goods vs services

For guidance and entertainment.

## Website (tarabolo.com)

One server serves everything on your domain:

| Path | What |
|---|---|
| `/` | Landing page, English/हिंदी toggle, live Kundli of the sky over New Delhi |
| `/app` | The full web app (same as the phone app, release mode, same-origin API) |
| `/privacy` `/terms` `/refunds` `/disclaimer` | Legal pages, generated from `packages/core/src/legal.ts` |
| `/delete-account` | Account deletion steps (Google Play needs this URL) |
| `/api/*` | The API |

```bash
npm run site                 # build apps/site/dist with the web app at /app
npm run site:start           # serve site + app + API on :8787 (SITE_DIR=apps/site/dist)
SITE_URL=https://yourdomain IOS_URL=https://testflight.apple.com/join/XXXX npm run site   # fill store buttons
```

Deploy (Docker image includes site, app and API):

```bash
PROJECT=my-gcp-project REGION=asia-south1 DOMAIN=tarabolo.com ./scripts/deploy-cloudrun.sh
```

The script creates the encryption key secret, asks for the Anthropic key, mounts a storage bucket at `/data`, and runs one instance (the data file isn't shared between instances; move to a database before scaling out).

## Production: containers that scale, at $0 while testing

```
 phone / browser ──HTTPS──► Firebase Hosting (tarabolo.com, free TLS + CDN)
                                   │
                                   ▼
                     Cloud Run, Singapore: 0 … MAX_INSTANCES containers
                     (same image: website, web app, API)
                                   │  pooled TLS connection
                                   ▼
                     Neon Postgres free plan, AWS Singapore
```

* **Scales with traffic.** Instances start on demand and stop when idle; nothing runs (or bills) at night.
  `MAX_INSTANCES` (default 5) caps the bill. Raise it when traffic grows.
* **Any number of instances share one database.** Sign-in codes, sessions, translations, orders and payments
  live in Postgres; money and sync changes are atomic (tested with concurrent requests on a real Postgres).
* **Low latency.** Server and database sit in the same region (Singapore, about 50–70 ms from India).
  When paying users arrive, move both to Mumbai (Cloud SQL, Supabase Pro or RDS in `ap-south-1`): it is
  a `pg_dump` / restore and a new `DATABASE_URL`; no code changes.
* **Portable.** Plain Docker image + plain Postgres. Runs the same on Azure Container Apps or AWS ECS.

Deploy: `PROJECT=… DATABASE_URL='…-pooler…?sslmode=require' ./scripts/deploy-cloudrun.sh` (see the script header).

### What it costs

| Piece | Free allowance | When you pay |
|---|---|---|
| Cloud Run | 2M requests, 180k vCPU-s, 360k GiB-s a month | Beyond that, per use |
| Firebase Hosting | 10 GB stored, 360 MB/day transfer | Beyond that, per GB |
| Neon Postgres | 1 GB storage, 100 compute-hours/project/month, sleeps after 5 min idle | Launch plan, per use |
| Artifact Registry, Secret Manager | Small free tiers; a few images and secrets stay at or near $0 | Many images/versions |
| RevenueCat | Free under $2,500/month store revenue | 1% above that |
| Razorpay / Stripe | No monthly fee | Per successful payment |

Set `BILLING_ACCOUNT` and `BUDGET=5` when deploying to get an email before any spend.

### Payment security

* People pay on Razorpay Checkout, Stripe Checkout or the Apple / Google purchase sheet. Card and UPI
  details never reach our servers, which keeps us out of PCI card-data scope.
* The server sets every price; the app only says what it wants to buy.
* A purchase is granted only after verifying the provider's signature (Razorpay HMAC, Stripe signed
  webhook with a 5-minute window, RevenueCat shared secret), for the exact amount and currency of the order.
* Each payment id can be applied once, even if the confirmation and several webhooks arrive together.
* Instant "mock" purchases exist only in development and are refused in production.
* Start with test keys (`rzp_test_…`, `sk_test_…`); the server logs a warning while test keys are in use.
