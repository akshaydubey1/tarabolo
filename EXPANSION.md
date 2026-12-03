# Taking Tara Bolo to more countries

**Launch scope today: India and the United States.** Both run from one deployment and one database;
other countries are listed as `planned` and open one at a time with the checklist below.

Every country is one entry in `packages/core/src/markets.ts`: languages, currency, where its data lives,
payments, sign-in, privacy law, minimum age, default reading style, default calendars and launch notes.
Tests fail if an entry names a language, calendar or price list that doesn't exist.

## What is already country-ready

| Area | Ready today | Where |
|---|---|---|
| Languages | 27 languages, right-to-left not needed yet | `packages/core/src/languages.ts` |
| Calendars | 18 calendars (Hindu, Tamil, Bengali, Islamic, Chinese, Buddhist, Hebrew…) | `packages/engine/src/calendars.ts` |
| Places | World gazetteer, time zones per birth place | `packages/geo-data` |
| Charts | Vedic and Western, any latitude | `packages/engine` |
| Letter voice | Indian or international voice, per language | `packages/core/src/letter.ts` |
| Consent | One agreement box plus optional marketing, versioned | `packages/core/src/legal.ts` |
| Data rights | Download and delete from Settings | API `/api/account/export`, `DELETE /api/account` |
| Encryption | Personal fields encrypted at rest | `apps/api/src/security.ts` |

## Checklist for launching a country

Work top to bottom; each line is a yes/no.

**Legal**
- [ ] Privacy notice reviewed by local counsel for the entry's `privacyLaw`, in the local language if required
- [ ] Any regulator registration done (see the entry's `notes`)
- [ ] Minimum age confirmed; sign-up blocks younger users
- [ ] Marketing wording: guidance and reflection, never guaranteed outcomes
- [ ] Local contact or representative named where the law asks for one

**Money**
- [ ] App Store and Play pricing set for the country (stores collect and pay tax on in-app purchases)
- [ ] Web payments: provider account live (Razorpay for India, Stripe elsewhere, M-Pesa via Stripe/partner for Kenya)
- [ ] Tax registration for digital services sold on the web (GST, VAT or local equivalent)
- [ ] Price list added in `monetization.ts` if the country needs its own currency (otherwise `GLOBAL` USD)

**Sign-in**
- [ ] Email provider sends reliably to local inboxes
- [ ] SMS or WhatsApp sender registered if the entry uses them (India needs DLT templates)

**Data**
- [ ] The entry's `dataRegion` has a running deployment (see below)
- [ ] Backups for that region stay in that region

**Product**
- [ ] Quick-switch languages and default calendars feel right to a local tester
- [ ] Letter and AI answers read naturally in the local language (have a native speaker review 10 samples; put corrections in `apps/api/i18n-reviewed/`)
- [ ] Store listing and screenshots in the local language

Then set `status: 'live'`.

## Data regions

One deployment holds one region's data. Today that is India (`asia-south1`).
To add a region (EU users, for example):

1. Deploy the same image again in that region (e.g. `europe-west1`) with its own `DATA_KEY` and storage bucket.
2. Point `eu.api.tarabolo.com` at it.
3. The app picks the API by `marketFor(country).dataRegion` at sign-up and stores it with the account.

Before more than one instance per region, move from the JSON data file to a database
(Cloud SQL Postgres, Azure Database for PostgreSQL or Amazon RDS, whichever cloud you choose). The store
is one class (`apps/api/src/store.ts`), so this is a contained change.

## Countries that need extra care

- **China**: needs a local company, an ICP licence, servers inside China, and a different AI provider;
  fortune-telling apps face store restrictions. Marked `restricted`; do not launch without a local partner.
- **EU/EEA**: GDPR applies to EU residents as soon as you accept them, even before a formal launch. They
  fall back to the `eu` data region automatically in `marketFor`.
- **Gulf states**: check local rules on fortune-telling content before advertising.
