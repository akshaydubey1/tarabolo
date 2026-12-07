import { serve } from '@hono/node-server';
import Anthropic from '@anthropic-ai/sdk';
import { createApp, LlmClient } from './app';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { FileStore } from './store';
import type { DataStore } from './store';
import { PgStore, pgSql } from './pgstore';
import { TranslationStore } from './translations';
import { FieldCipher } from './security';
import { mountSite } from './site';
import { isLiveKey, paymentConfigFromEnv } from './payments';
import { resendSender } from './otp';

const port = Number(process.env.PORT ?? 8787);
const production = process.env.NODE_ENV === 'production';
const fail = (msg: string) => { console.error(msg); process.exit(1); };

// Personal fields are encrypted with DATA_KEY (32 bytes, hex or base64; keep it in a secrets manager, never in git).
if (production && !process.env.DATA_KEY) fail('DATA_KEY is required in production.');
// Data: Postgres when DATABASE_URL is set (required to run more than one instance); a JSON file otherwise.
if (production && !process.env.DATABASE_URL && process.env.ALLOW_FILE_STORE !== '1') fail('DATABASE_URL is required in production (or set ALLOW_FILE_STORE=1 for a single instance).');
const store: DataStore = process.env.DATABASE_URL ? new PgStore(await pgSql(process.env.DATABASE_URL)) : new FileStore(process.env.DATA_FILE ?? './data/db.json');

const llm = process.env.ANTHROPIC_API_KEY ? (new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }) as unknown as LlmClient) : null;
// Sign-in codes: wire a real email/SMS provider here for production (see README → Sign-in).
const devOtp = !production && process.env.DEV_OTP !== '0';
// Translations: AI packs shared through the data store; human-reviewed packs in i18n-reviewed (they win).
const catalog: string[] = JSON.parse(readFileSync(createRequire(import.meta.url).resolve('@tarabolo/core/src/ui-catalog.json'), 'utf8'));
const translations = new TranslationStore(process.env.DATABASE_URL ? null : (process.env.I18N_DIR ?? './data/i18n'), process.env.I18N_REVIEWED_DIR ?? './i18n-reviewed', store);
await translations.refresh().catch((e) => console.warn('could not load translation packs:', (e as Error).message));
setInterval(() => { translations.refresh().catch(() => {}); }, 10 * 60_000).unref();

const cipher = new FieldCipher(process.env.DATA_KEY ?? null);
const corsOrigins = process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim()) : production ? [] : '*';
const paymentConfig = paymentConfigFromEnv();
for (const k of [paymentConfig.razorpay?.keyId, paymentConfig.stripe?.secretKey]) if (k && !isLiveKey(k)) console.warn('Payments are in TEST mode (test keys). No real money moves.');

// Sign-in codes by email through Resend when RESEND_API_KEY is set (sender must be on a domain verified in Resend).
const otp = process.env.RESEND_API_KEY
  ? resendSender({ apiKey: process.env.RESEND_API_KEY, from: process.env.EMAIL_FROM ?? 'Tara Bolo <hello@tarabolo.com>', siteUrl: process.env.PUBLIC_URL ?? 'https://tarabolo.com' })
  : null;
const app = createApp({ store, llm, otp, devOtp, translations, catalog, cipher, strictAuth: production, corsOrigins, paymentConfig, allowMockPayments: !production,
  canonicalHost: process.env.CANONICAL_HOST ?? '',
  superUsers: (process.env.SUPER_USERS ?? '').split(','), superUserCode: process.env.SUPER_USER_CODE ?? '' });
// Website and web app on the same origin (built by `npm run site`)
if (process.env.SITE_DIR) mountSite(app, process.env.SITE_DIR, { upgradeInsecure: production });
// When the server has been idle for a minute, translate the next chunk of app text and store it.
setInterval(() => { app.translator.tick().catch(() => {}); }, 20_000).unref();

const server = serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Tara Bolo on http://localhost:${info.port} | data: ${process.env.DATABASE_URL ? 'Postgres' : 'file'} | AI: ${llm ? 'on' : 'offline readings'} | sign-in email: ${otp ? 'Resend' : devOtp ? 'dev codes' : 'off'} | payments: ${[paymentConfig.razorpay && 'Razorpay', paymentConfig.stripe && 'Stripe', paymentConfig.revenuecatWebhookAuth && 'RevenueCat'].filter(Boolean).join(', ') || 'off'}`);
});
// Cloud Run / containers send SIGTERM before stopping an instance: finish requests, close the pool.
for (const sig of ['SIGTERM', 'SIGINT'] as const) process.on(sig, () => { server.close(() => { store.close().finally(() => process.exit(0)); }); setTimeout(() => process.exit(0), 9000).unref(); });
