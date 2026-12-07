# Tara Bolo handbook

**Start here.** This file is the single place that explains what Tara Bolo is, how it is built, where it runs, which accounts it uses and how to change, test and release it. It lives in the code repository so it always travels with the code. Update it whenever something here changes.

The other documents go deeper on one topic each:

| Document | What it covers |
|---|---|
| [README.md](README.md) | Features in detail, how each part of the app works |
| [SECURITY.md](SECURITY.md) | Security built in, production rules, launch checklist |
| [RELEASE.md](RELEASE.md) | Step-by-step release of the website and the phone apps |
| [STORE_LISTING.md](STORE_LISTING.md) | App Store and Google Play texts and privacy labels |
| [EXPANSION.md](EXPANSION.md) | How to open new countries after India and the US |

No passwords, keys or codes are written anywhere in this repository. This handbook names each secret and says where it is kept; the values live only in Google Secret Manager (and, for `DATA_KEY`, in your own offline backup).

---

## 1. What Tara Bolo is

- **Name and line:** Tara Bolo · *Sitaron Ki Suno, Apni Raah Chuno* (सितारों की सुनो, अपनी राह चुनो).
- **What it does:** Vedic (Jyotish) and Western astrology in one app. Kundli, daily reading, a personal roadmap letter, AI answers from the person's own chart, Kundli matching, Vastu for the home, Panchang, 18 world calendars, Kundli PDF, astrologer consultations.
- **Where:** a website at **tarabolo.com**, the full web app at **tarabolo.com/app**, and iPhone and Android apps built from the same code.
- **Languages:** English, Hindi and Hinglish written by hand; 24 more translated by AI and stored.
- **Markets open now:** India and the United States. Other countries are prepared but switched off (see EXPANSION.md).
- **Owner:** Akshay D. Every commit is under that name (`28333980+akshaydubey1@users.noreply.github.com`).

## 2. Live addresses

| Address | What it is |
|---|---|
| https://tarabolo.com | Website: free Kundli form, today's horoscope for 12 rashis, Panchang, festivals, services |
| https://tarabolo.com/app | The web app (sign in, Kundli, readings, match, Vastu…) |
| https://tarabolo.com/health | Health check: shows `db: true` when the database is reachable |
| https://tarabolo.com/privacy, /terms, /refunds, /disclaimer, /delete-account | Legal pages |
| https://www.tarabolo.com | Same site; redirects to tarabolo.com once `CANONICAL_HOST` is set |
| tarabolo-prod.web.app, *.run.app | Default Google addresses; they redirect to tarabolo.com |

## 3. How it is built

```
tarabolo/
├── packages/
│   ├── engine/     Astronomy and astrology maths: charts, dashas, Panchang, calendars, rashifal, Vastu (no UI)
│   ├── core/       Prices and plans, markets (countries), legal texts and consent, languages, AI prompts, match reports
│   └── geo-data/   163,432 birth places worldwide with time zones
├── apps/
│   ├── api/        Server (Hono on Node 22): sign-in, accounts, sync, AI, payments, translation; also serves the website
│   ├── mobile/     The app (Expo + React Native): iPhone, Android and the web app at /app
│   └── site/       The website generator: builds the home page, legal pages, robots.txt and sitemap
├── scripts/        Google Cloud setup and deploy helpers
├── .github/workflows/
│   ├── ci.yml      Type checks and all tests on every push
│   └── deploy.yml  Builds and deploys to Cloud Run after CI passes on main
├── firebase.json   Firebase Hosting: sends every request to the Cloud Run service
└── HANDBOOK.md     This file
```

**How a visit flows:** browser → Firebase Hosting (tarabolo.com, HTTPS certificate) → Cloud Run service `tarabolo` (one container: the API plus the built website and web app) → Neon Postgres for accounts and data.

**Main technology:** TypeScript everywhere · Hono + zod on the server · Expo SDK 58 with expo-router for the app · esbuild for the website · `astronomy-engine` for planet positions · Postgres (Neon) through the `pg` driver · Vitest for tests.

## 4. Accounts and services

| Service | Used for | Account / ID | Cost now |
|---|---|---|---|
| **GitHub** | Code, CI, deploys | Repo `akshaydubey1/tarabolo` (private) | Free |
| **Google Cloud** | Runs the server (Cloud Run), stores secrets (Secret Manager), container images (Artifact Registry) | Project `tarabolo-prod` (number 350348119042), region `us-east4` | Free trial credit, then free tier at current traffic |
| **Firebase Hosting** | The domain, HTTPS certificates, routing to Cloud Run | Same project `tarabolo-prod`, site `tarabolo-prod` | Free (Spark limits) / Blaze billing linked |
| **Neon** | Postgres database | Project `restless-forest-77840198`, AWS us-east-1 (N. Virginia) | Free plan |
| **GoDaddy** | Domain registrar and DNS for tarabolo.com | Your GoDaddy account | Domain renewal only |
| **Resend** | Sends sign-in code emails | Your Resend account, domain tarabolo.com | Free (3,000 emails a month, 100 a day) |
| **Anthropic** | AI answers and floor-plan reading (optional; the app falls back to offline answers) | API key in Secret Manager | Pay per use |
| **Razorpay / Stripe / RevenueCat** | Payments (India web / US web / app stores) | Not connected yet | Free until used |

**Google Cloud free trial:** the trial credit runs for a limited period (normally 90 days from when you started it in early December 2026). Before it ends, upgrade the billing account to a paid account in the Google Cloud console, or the service stops. After upgrading, Cloud Run's free tier still covers low traffic; set a **budget alert** (Billing → Budgets) at a small amount such as $5 so you hear early if costs appear.

**Unused project:** an older Google Cloud project `tara-bolo` was created by mistake. Shut it down (Google Cloud console → IAM & Admin → Settings → Shut down) so it never costs anything.

### Service accounts (Google Cloud)

| Account | Role |
|---|---|
| `tarabolo-deploy@tarabolo-prod.iam.gserviceaccount.com` | Used by GitHub Actions (keyless, through Workload Identity Federation) to build and deploy |
| `tarabolo-run@tarabolo-prod.iam.gserviceaccount.com` | Identity the running server uses; can read only the secrets it needs |

GitHub signs in to Google without any stored key: Workload Identity pool `github`, provider `github` (`projects/350348119042/locations/global/workloadIdentityPools/github/providers/github`).

## 5. Secrets and settings

### Secrets (Google Secret Manager, project tarabolo-prod)

| Secret | Required | What it is | Notes |
|---|---|---|---|
| `DATA_KEY` | Yes | 32-byte key that encrypts personal data in the database | **Never delete or change it.** Losing it means encrypted data cannot be read. Keep an offline copy somewhere safe. |
| `DATABASE_URL` | Yes | Neon pooled connection string | TLS is forced to full verification by the server |
| `SUPER_USER_CODE` | For owner sign-in | 6-digit code for the owner account | Locked for 24 h after 10 wrong tries |
| `RESEND_API_KEY` | For email sign-in | Resend API key | Domain must be verified in Resend first |
| `ANTHROPIC_API_KEY` | Optional | AI answers | Without it, offline answers are used |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Later | India payments | |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Later | US web payments | |
| `REVENUECAT_WEBHOOK_AUTH`, `STORE_PRODUCTS` | Later | App Store / Play purchases | |

To add or change a secret, use Google Cloud Shell or a Codespace terminal and paste values only into a hidden prompt, for example:

```bash
read -rsp "Value: " V && printf %s "$V" | gcloud secrets versions add RESEND_API_KEY --data-file=- --project tarabolo-prod; unset V
```

(Use `gcloud secrets create NAME --data-file=-` the first time.) Then run **Deploy** in GitHub Actions so the server picks it up.

### GitHub repository variables (Settings → Secrets and variables → Actions → Variables)

| Variable | Value |
|---|---|
| `GCP_PROJECT` | `tarabolo-prod` |
| `GCP_REGION` | `us-east4` |
| `WIF_PROVIDER` | `projects/350348119042/locations/global/workloadIdentityPools/github/providers/github` |
| `DEPLOY_SA` | `tarabolo-deploy@tarabolo-prod.iam.gserviceaccount.com` |
| `RUN_SA` | `tarabolo-run@tarabolo-prod.iam.gserviceaccount.com` |
| `CANONICAL_HOST` | `tarabolo.com` (set after www.tarabolo.com shows Connected in Firebase) |
| `SUPER_USERS` | `tarabolo03@gmail.com` (owner/review accounts, comma separated) |
| `EMAIL_FROM` | Optional; default `Tara Bolo <hello@tarabolo.com>` |

### Server settings (set by deploy.yml)

`NODE_ENV=production`, `PUBLIC_URL`, `CORS_ORIGINS` (tarabolo.com and www), `DB_POOL=5`, `CANONICAL_HOST`, `SUPER_USERS`, `EMAIL_FROM`, `SITE_DIR`. Other variables the server understands: `PORT`, `DATA_FILE`, `ALLOW_FILE_STORE`, `DEV_OTP` (local only).

### DNS at GoDaddy

- `tarabolo.com` and `www.tarabolo.com`: the A / TXT records Firebase Hosting showed when you added the custom domains (Firebase console → Hosting → Domains shows them again if needed).
- Resend email (for sign-in codes):
  - `resend._domainkey` TXT: the DKIM value shown in Resend.
  - `send` MX: `feedback-smtp.us-east-1.amazonses.com`, priority 10.
  - `send` TXT: `v=spf1 include:amazonses.com ~all`.
- TTL: 1 hour (or GoDaddy's default) is fine.

## 6. Working on it

```bash
npm install                     # once
npm run ci                      # type checks + all tests (must pass before pushing)
npm run web                     # the app in a browser (Expo)
npm run api                     # the server on http://localhost:8787
npm run site                    # build the website with the web app inside apps/site/dist
npm run site:start              # serve the built website + API locally
npm run db:check                # check the Neon connection (reads DATABASE_URL from .env.local)
```

Local secrets go in `.env.local` (never committed; `.gitignore` blocks `.env*` except `.env.example`).

**Owner account:** `tarabolo03@gmail.com` signs in with `SUPER_USER_CODE` (no email needed) and gets Premium automatically. It only works when `SUPER_USERS` is set and Deploy has run after the secret was created.

## 7. Releasing

1. Commit and push to `main` (as Akshay D).
2. **CI** runs type checks and every test.
3. When CI passes, **Deploy** builds the container, pushes it to Artifact Registry, deploys Cloud Run (0 to 5 instances, scales to zero when idle) and publishes Firebase Hosting.
4. Check https://tarabolo.com/health.

You can also start Deploy by hand: GitHub → Actions → Deploy → Run workflow (needed after adding or changing a secret). Phone app releases are in RELEASE.md.

## 8. Design and accessibility rules

Anyone should be able to read Tara Bolo, including people with weak eyesight or colour blindness. Keep these rules when changing screens:

- **Text size:** body text about 19 px on the website, 17 px in the app; nothing smaller than 14 px. A / A+ / A++ buttons on the website and a Text size setting in the app (saved as `tb-size`, shared by both).
- **Contrast:** normal text at least 7:1 against its background in every theme. Check new colours with a contrast checker before using them.
- **Never colour alone:** every good / caution signal carries a symbol and a word as well: ✓ good, ⚠ caution, ✕ avoid, • neutral; dots filled or hollow; tense chart aspects drawn dashed. Good is blue and caution is orange, a pair that stays distinct for all common colour blindness.
- **Targets and focus:** buttons and fields at least 48 px tall; thick visible focus outline; visible labels on every field; skip link; keyboard arrows work in the rashi picker.
- **Themes follow the visitor's clock** (web): day 5:00–17:00 sunrise (soft white, peach/pink dawn, marigold buttons, deep indigo text), evening 17:00–20:00 light blue, night navy with stars. Phones use the night theme.
- **Plain words:** say what things mean ("Rahu Kaal: avoid starting new work"), no all-capital labels, short sentences.
- **Desktop is not a stretched phone:** sidebar navigation and two-column layouts from 1024 px wide.

Colours live in `apps/mobile/src/theme.ts` (app) and the CSS variables at the top of `apps/site/build.mts` (website).

## 9. Security in short

Full detail in SECURITY.md. Highlights:

- HTTPS only (HSTS two years, preload). Pages cannot be framed. Strict Content-Security-Policy: only the site's own scripts run, plus its exact inline scripts by hash. Browser features the site never needs (camera, microphone, location, payment handlers) are switched off.
- Personal data encrypted in the database with `DATA_KEY` (AES-256-GCM); email and phone looked up by keyed hash.
- Sign-in codes: 6 digits, 10 minutes, 5 tries per code, at most 5 codes an hour and 10 a day per address, and 24-hour pause after 10 wrong codes in a day. Rate limits use an address that callers cannot fake.
- Sessions: random 256-bit tokens, stored only as hashes, 30-day expiry, revoked on sign-out.
- Payments: hosted checkouts only; prices set by the server; every gateway callback signature-checked; test purchases are impossible in production.
- `npm audit`: the only open items are in Expo's build tools, which never run on the live server.

## 10. Costs and limits to watch

| Item | Free allowance (check the provider's page for current numbers) | When to act |
|---|---|---|
| Cloud Run | Generous monthly free tier; scales to zero when idle | Upgrade billing before the trial ends; budget alert |
| Neon | Free plan storage and compute hours | If the database sleeps too often or storage nears the limit |
| Resend | 3,000 emails a month, 100 a day | When daily sign-ups pass about 80 |
| Firebase Hosting | Free storage and transfer allowance | Heavy traffic |
| Anthropic | Pay per use | Watch usage on the Anthropic console |

## 11. Troubleshooting

| Symptom | Cause and fix |
|---|---|
| "Site Not Found" on tarabolo.com | Firebase edge still updating, or the domain points at another Firebase project. Check Firebase → Hosting → Domains shows Connected for project `tarabolo-prod`. |
| "Minting certificate" / browser says "Not secure" on www | Firebase is still issuing the certificate (up to 24 h). Check DNS records match what Firebase shows. |
| "No email/SMS provider is configured on this server" | `RESEND_API_KEY` secret missing, or Deploy not run after adding it, or the Resend domain is not verified yet. |
| Owner account cannot sign in | `SUPER_USERS` variable not set, or Deploy not run after creating `SUPER_USER_CODE`. After 10 wrong codes the address is paused for 24 h. |
| "Too many requests" while testing locally | Restart the local server to clear the in-memory limits. |
| Deploy fails on environment variables | The variable list uses `^;^` as the separator; do not put `;` inside values. |
| `/health` shows `db: false` | Neon project paused or `DATABASE_URL` wrong. Run `npm run db:check` locally. |
| Cloud Shell refuses your Workspace account | Use a GitHub Codespace terminal instead. |

## 12. Still to do

Owner actions:

- [ ] Set the `SUPER_USERS` variable and run Deploy.
- [ ] Verify the domain in Resend (DNS records above), add the `RESEND_API_KEY` secret, run Deploy.
- [ ] When www.tarabolo.com is Connected in Firebase, set `CANONICAL_HOST=tarabolo.com` and run Deploy.
- [ ] Rewrite old git history to remove earlier attribution lines, then force-push (commands were provided separately; run them yourself).
- [ ] Shut down the unused `tara-bolo` Google Cloud project.
- [ ] Upgrade Google Cloud billing before the free trial ends and add a budget alert.
- [ ] Fill the company details in `packages/core/src/legal.ts` (`LEGAL_ENTITY`: legal name, address, support email, Grievance Officer, jurisdiction) and have the legal texts reviewed by a lawyer.
- [ ] Delete the GitHub Codespace and the Neon API key used during setup.

Product:

- [ ] Connect payments (Razorpay for India, Stripe for the US, RevenueCat for the stores).
- [ ] Phone app store releases (RELEASE.md).
- [ ] Retake the screenshots on the home page with the new colours.

## 13. Decision log

| Decision | Why |
|---|---|
| Google Cloud Run + Firebase Hosting (not AWS / Azure) | Scales to zero, generous free tier, free managed HTTPS for the custom domain, keyless deploys from GitHub |
| Neon Postgres in us-east-1 | Free plan, close to Cloud Run us-east4, works for India and the US |
| One container for website + app + API | One deploy, one domain, no CORS between parts, lowest cost |
| India and US first | Launch scope; other countries prepared in `markets.ts` |
| Email sign-in codes through Resend | Free tier, simple; phone codes later (needs DLT registration in India) |
| Hosted checkouts only | Card data never touches Tara Bolo servers |
| Readability first | Large type, 7:1 contrast, symbols with every colour signal, text-size control |
| No AI-tool attribution in commits or the product | Owner's requirement; everything is under the owner's name |
