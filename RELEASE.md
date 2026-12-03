# Releasing Tara Bolo

The code is release-ready. What remains are accounts, keys and business decisions that only you can provide. Follow these steps in order.

## 1. What a release build does differently

Store builds set `EXPO_PUBLIC_RELEASE=1` (see `apps/mobile/eas.json`). In that mode:

- Sign-in always goes through your server. The on-screen demo code is off.
- The server URL is fixed (`EXPO_PUBLIC_API_URL`), and the Server and Business settings panels are hidden.
- **Purchases** stay off ("launching soon") until `EXPO_PUBLIC_BILLING=live`, which you set once store billing is connected.
- **Experts (human astrologers)** stay hidden until `EXPO_PUBLIC_MARKETPLACE=live`. The demo astrologers are simulated, and showing them as real people would mislead users.

The web demo (the published artifact) keeps the demo behaviour.

## 2. Accounts you need

- Apple Developer Program (US$99/yr) and Google Play Console (US$25 once).
- An Expo account for EAS Build (`npm i -g eas-cli && eas login`).
- A domain, e.g. `tarabolo.com`, for the API, the privacy and terms pages, and the delete-account page.
- Email (SES/Postmark) and SMS (MSG91 for India with DLT templates, or Twilio) for sign-in codes.
- An Anthropic API key for the AI astrologer, translations and floor-plan reading.

## 3. Fill in the placeholders

- `packages/core/src/legal.ts` → `LEGAL_ENTITY` (company, address, support email, Grievance Officer, jurisdiction). Then have a lawyer review the Terms, Privacy Policy and Refund Policy.
- `apps/mobile/eas.json` → `EXPO_PUBLIC_API_URL` (preview and production) and `submit.production` (App Store Connect app id, Play service-account key).
- `apps/api/src/index.ts` → plug your email/SMS provider into `OtpSender`.
- Google/Apple sign-in → add `expo-auth-session` and `expo-apple-authentication`, and verify tokens on the server (see SECURITY.md).

## 4. Deploy the API

```bash
docker build -f apps/api/Dockerfile -t tarabolo-api .
# run on Cloud Run / Fly.io / ECS with a persistent volume at /data (or move the Store to Postgres; see SECURITY.md)
# secrets: DATA_KEY, ANTHROPIC_API_KEY, CORS_ORIGINS, NODE_ENV=production
curl https://api.your-domain/health   # → {"ok":true,"ai":true,...}
```

Back up `DATA_KEY` separately; without it, encrypted data cannot be read.

## 5. Build and submit the apps

```bash
cd apps/mobile
eas build --profile preview --platform all      # internal testing build (TestFlight / internal track)
eas build --profile production --platform all
eas submit --profile production --platform ios
eas submit --profile production --platform android
```

Version numbers are managed remotely by EAS (`appVersionSource: remote`, `autoIncrement`). Bump `version` in `app.json` for each public release.

## 6. Store setup

Use `STORE_LISTING.md` for the names, descriptions, keywords, screenshots, the Apple privacy label, Google Data safety, review notes and known review risks.

- Publish the privacy policy and terms at public URLs (reuse the in-app text), plus `https://your-domain/delete-account`.
- Create a reviewer account with a fixed code (server allow-list), and enter it in the review notes.
- Age rating 18+; target audience 18+ on Play.

## 7. Turning on payments and astrologers later

- **Billing:** integrate RevenueCat (or StoreKit/Play Billing directly) and server-side receipt validation; Stripe/Razorpay for web. Then set `EXPO_PUBLIC_BILLING=live` and ship an update.
- **Astrologers:** onboard and verify real astrologers (ID, qualifications, payout details, code of conduct), and replace `simulatedAstrologerReply` with real chat (e.g. a WebSocket service). Then set `EXPO_PUBLIC_MARKETPLACE=live`.

## 8. Final checks before you press Submit

- [ ] `npm run ci` green (typecheck + tests); GitHub Actions green.
- [ ] Preview build tested on a real iPhone and a real Android phone. Check:
  - sign-in with a real email and phone
  - consent
  - chart, letter and AI answer
  - match, Vastu with photo, PDFs
  - calendars and the notification arriving next morning
  - language switch and one extra language
  - download my data
  - delete account
- [ ] `npx expo-doctor` passes on your machine (it needs internet).
- [ ] SECURITY.md launch checklist done.
