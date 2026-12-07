# Tara Bolo — security and data reliability

What is built in, how to run it safely in production, and what to do before launch.

## Built in

**Sign-in and sessions**
- One-time codes: 6 digits, expire in 10 minutes, 5 wrong tries lock the code, compared in constant time, 30 s resend gap.
- Per address (shared across all server copies): at most 5 codes an hour and 10 a day; after 10 wrong codes in a day the address is paused for 24 hours. This also protects the fixed owner code from guessing.
- Session tokens: 256-bit random, only a SHA-256 hash is stored, expire after 30 days, revoked on sign-out and account deletion.
- On iOS/Android the token lives in the Keychain / Android Keystore (`expo-secure-store`, this-device-only). On the web it stays in the site's own storage.
- Production mode (`NODE_ENV=production`): only Bearer-token requests reach account data; the demo `x-user-id` header is ignored.

**Data protection**
- Personal fields (email, phone, synced profiles with birth details, chats, Vastu, consents) are encrypted at rest with AES-256-GCM (`DATA_KEY`). The server will not start in production without it.
- Email and phone lookups use a keyed HMAC, so identifiers never sit in plain text.
- Database file: written atomically (temp file + rename, mode 600) and backed up every hour (48 rolling copies).
- Audit trail of sign-in, consent, sign-out, export and deletion (with IP), kept for the last 20,000 events.

**API hardening**
- Security headers: HSTS (2 years, preload), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, and the other `hono/secure-headers` defaults.
- Content-Security-Policy on every page: scripts only from the site itself plus that page's exact inline scripts (SHA-256), no plugins, no framing, forms post only to the site.
- Permissions-Policy switches off camera, microphone, location, payment handlers, USB, serial and ad-topic APIs. API responses are not cached.
- Rate limits key on an address callers cannot fake (`x-fah-client-ip` from Firebase Hosting, else the last `X-Forwarded-For` hop), with a second looser limit on the connecting address. The limiter's memory is bounded by dropping the oldest keys, never by clearing all limits.
- CORS: allowlist from `CORS_ORIGINS` (production default: none).
- Request size limits: 256 KB normally, 2 MB for sync, 8 MB for floor-plan images.
- Rate limits per IP: sign-in codes 5 per 10 min; code checks 15 per 10 min; AI 30 per 10 min; floor-plan reading 10 per 10 min; translation 60 per min; everything else 240 per min.
- Every input is validated with zod. AI output is rendered as text, never as HTML. Report pages escape every value.

**User rights and consent**
- Two boxes at sign-in:
  - One required agreement covering age 18+, Terms, Privacy and data processing, Refund Policy, the disclaimer and the AI notice.
  - One optional marketing opt-in, kept separate as DPDP and GDPR require.
- Consent is versioned (`LEGAL_VERSION`) and logged. A new version asks everyone again.
- Settings → Your data offers:
  - Download my data (`GET /api/account/export`)
  - Withdraw consent and delete account (`DELETE /api/account`)
  - Marketing switch
- Optional "About you" details are clearly optional, used only to tailor readings, and editable or removable at any time.

**Reliability**
- Sign in on any device and your data follows you: `GET`/`PUT /api/sync` with version numbers. If two devices save at once, the server returns its copy (409) and the app merges both instead of overwriting. Profiles are combined, the newer chat history wins, and nothing is dropped.
- The app works offline and syncs when back online.

## Production setup

```bash
NODE_ENV=production
DATA_KEY=$(openssl rand -hex 32)        # keep in a secrets manager (AWS Secrets Manager, GCP Secret Manager, Vault); never in git
CORS_ORIGINS=https://tarabolo.com,https://www.tarabolo.com
ANTHROPIC_API_KEY=...                    # secrets manager
DATA_FILE=/var/lib/tarabolo/db.json      # or move to Postgres (below)
```

- **TLS everywhere.** Terminate HTTPS at a load balancer or CDN (Cloudflare, Cloud Run, ALB) and redirect HTTP to HTTPS.
- **Database.** For more than one server instance, move the `Store` interface to managed Postgres (Cloud SQL, RDS, Neon) with:
  - encryption at rest
  - point-in-time recovery (7–35 days)
  - daily snapshots copied to another region
  - private networking only
  
  Keep field-level encryption on top.
- **Rate limits across instances.** Back `RateLimiter` with Redis, and add WAF / bot rules at the edge.
- **Sign-in codes.** Plug a real email provider (SES, Postmark) and SMS provider (MSG91 for India, Twilio) into `OtpSender`. Use DLT-registered templates for Indian SMS.
- **Google / Apple sign-in.** Add `expo-auth-session` and `expo-apple-authentication`. Verify ID tokens on the server (issuer, audience, expiry, nonce) before issuing a session.
- **Key rotation.** Rotate `DATA_KEY` yearly. Records carry a version (`enc:v1:`) so a v2 key can be added and old rows re-encrypted in the background.
- **Monitoring.** Ship logs without personal data to your log platform. Alert on 401/429 spikes, 5xx, and failed backups.
- **Payments.** Use the stores' and gateways' hosted checkouts (App Store / Play Billing, Stripe, Razorpay). Card data never touches Tara Bolo servers. Verify purchase receipts on the server.

## Mobile app

- Release builds: Hermes bytecode, no debug menus, Expo Updates signed.
- Attestation: Play Integrity (Android) and App Attest (iOS) on sign-in and purchases. This blocks scripted abuse.
- Optional certificate pinning for the API domain (`expo-build-properties` + native config) once the domain is stable.
- Screenshots of the Kundli are allowed (users share them). Sign-in screens should not be cached by the OS.

## Before launch checklist

- [ ] Fill the `LEGAL_ENTITY` placeholders and have the Terms, Privacy Policy and Refund Policy reviewed by a lawyer for India (DPDP Act 2023, IT Rules), the US (state privacy laws, COPPA: the app is 18+) and the EU/UK (GDPR), if you serve them.
- [ ] Appoint the Grievance Officer (India) and publish the contact.
- [ ] Production env vars set from a secrets manager; `DATA_KEY` backed up in a separate secure place (losing it means losing encrypted data).
- [ ] Postgres with PITR and cross-region backups; restore tested.
- [ ] Email/SMS provider live; Google/Apple sign-in verified server-side.
- [ ] Redis-backed rate limits and WAF at the edge.
- [ ] Independent penetration test (OWASP ASVS L2, MASVS L1) and dependency audit (`npm audit`, Dependabot).
- [ ] Incident response plan: who is paged, how users are told (DPDP requires notifying the Board and users of breaches).
