import { Hono } from 'hono';
import type { Context } from 'hono';
import { cors } from 'hono/cors';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import { secureHeaders } from 'hono/secure-headers';
import { z } from 'zod';
import {
  AstroMode, BirthInput, ParsedShard, PlacesMeta, chartSummary, computeChart, computePanchang, dailyReading, gunaMilan,
  parseShard, personFromChart, searchShard, shardFor, synastry, analyzeVastu, floorPlanPrompt, planToInput, sanitizeVastuInput,
  DIRS8, ROOM_TYPES, VZONES, Dir8, VastuInput, RoomType, VZone, Cell,
} from '@tarabolo/engine';
import {
  AI_MODEL, ASTROLOGERS, ChatMessage, Currency, DEFAULT_MONETIZATION, MonetizationConfig, Region,
  affordableMinutes, billSession, buildGuidance, buildSystemPrompt, enabledPlans, entitlementsFor, fallbackAnswer, guidanceText,
  simulatedAstrologerReply, CONSENTS, LEGAL_VERSION, REQUIRED_CONSENTS, EXTRA_LANGS, extraLang,
} from '@tarabolo/core';
import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { isPremium } from './store';
import type { ConsultSession, DataStore } from './store';
import { createRazorpayOrder, createStripeCheckout, minorUnits, verifyRazorpayPayment, verifyRazorpayWebhook, verifyRevenueCat, verifyStripeWebhook } from './payments';
import type { Http, Order, PaymentConfig, ProductKind } from './payments';
import { TranslationStore, createTranslationWorker, translateBatch } from './translations';
import { sha256, FieldCipher, RateLimiter } from './security';

// Worldwide gazetteer (163k places), loaded per letter on first use and kept in memory.
const requireCjs = createRequire(import.meta.url);
const placesMetaPath = requireCjs.resolve('@tarabolo/geo-data/data/meta.json');
const placesMeta: PlacesMeta = JSON.parse(readFileSync(placesMetaPath, 'utf8'));
const shardCache = new Map<string, ParsedShard>();
function placeShard(letter: string): ParsedShard {
  let s = shardCache.get(letter);
  if (!s) {
    s = parseShard(readFileSync(placesMetaPath.replace(/meta\.json$/, `shards/${letter}.txt`), 'utf8'));
    shardCache.set(letter, s);
  }
  return s;
}
const REGION_COUNTRY: Record<string, string | undefined> = { IN: 'IN', US: 'US', UK: 'GB' };

/** Minimal surface of the AI client we use, so tests can inject a fake. */
export interface LlmClient {
  messages: {
    create(args: {
      model: string; max_tokens: number; system: string;
      messages: { role: 'user' | 'assistant'; content: string | Record<string, unknown>[] }[];
    }): Promise<{ content: { type: string; text?: string }[] }>;
  };
}

/** Payment adapter. Replace `mockPayments` with Stripe (web), RevenueCat/StoreKit/Play (mobile), Razorpay (India). */
export interface PaymentProvider {
  charge(args: { userId: string; amount: number; currency: Currency; description: string }): Promise<{ ok: boolean; ref: string }>;
}
export const mockPayments: PaymentProvider = {
  async charge({ description }) { return { ok: true, ref: `mock_${Date.now().toString(36)}_${description.length}` }; },
};

const birthSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  timeKnown: z.boolean().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  timeZone: z.string().optional(),
  utcOffsetMinutes: z.number().optional(),
  placeName: z.string().optional(),
});
const modeSchema = z.enum(['western', 'vedic', 'both']);
const dirSchema = z.enum(DIRS8 as [Dir8, ...Dir8[]]);
const vastuSchema = z.object({
  rooms: z.array(z.object({ id: z.string().max(40).default('r'), type: z.enum(ROOM_TYPES as [RoomType, ...RoomType[]]), zone: z.enum(VZONES as [VZone, ...VZone[]]) })).max(60),
  cuts: z.array(dirSchema).max(8).default([]),
  extensions: z.array(dirSchema).max(8).default([]),
});
const planSchema = z.object({
  cols: z.number().int().min(3).max(24), rows: z.number().int().min(3).max(24), top: dirSchema,
  cells: z.array(z.enum(['empty', 'outside', ...ROOM_TYPES] as [Cell, ...Cell[]])),
});
const langSchema = z.enum(['en', 'hi', 'hinglish']).default('en');
const regionSchema = z.enum(['US', 'IN', 'UK', 'GLOBAL']);
const CURRENCY: Record<Region, Currency> = { US: 'USD', GLOBAL: 'USD', IN: 'INR', UK: 'GBP' };

const today = () => new Date().toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2, 10);

/** Sends sign-in codes. Plug in an email provider (e.g. SES, Postmark) and an SMS provider (e.g. MSG91, Twilio). */
export interface OtpSender {
  /** Which ways of sending codes work; omitted means both. */
  channels?: ('email' | 'phone')[];
  send(channel: 'email' | 'phone', to: string, code: string): Promise<void>;
}

export interface AppDeps {
  store: DataStore;
  otp?: OtpSender | null;
  /** When true and no OtpSender is configured, the code is returned in the response (local development only). */
  devOtp?: boolean;
  /** Stored translation packs and the English catalog used by the idle-time translator. */
  translations?: TranslationStore;
  catalog?: string[];
  /** Encrypts personal fields at rest (set DATA_KEY in production). */
  cipher?: FieldCipher;
  /** Production: only signed-in requests (Bearer token) can reach account data; the x-user-id demo header is ignored. */
  strictAuth?: boolean;
  /** Allowed browser origins; '*' only for local development. */
  corsOrigins?: string[] | '*';
  limiter?: RateLimiter;
  llm?: LlmClient | null;
  payments?: PaymentProvider;
  /** Instant mock purchases (local development). Off by default when strictAuth is on. */
  allowMockPayments?: boolean;
  /** Razorpay / Stripe / RevenueCat keys (see payments.ts). */
  paymentConfig?: PaymentConfig;
  /** HTTP client for provider APIs (replaced in tests). */
  http?: Http;
  /** The one public address (e.g. tarabolo.com). When set, page visits on the platform's default
   *  addresses (*.web.app, *.firebaseapp.com, *.run.app, *.onrender.com) are redirected here. */
  canonicalHost?: string;
  /** Owner/review accounts: these emails sign in with `superUserCode` (6 digits, kept in a secret manager)
   *  instead of an emailed code, and always have Premium. */
  superUsers?: string[];
  superUserCode?: string;
  config?: MonetizationConfig;
}

export function createApp({ store, llm = null, payments = mockPayments, config = DEFAULT_MONETIZATION, otp = null, devOtp = false,
  translations = new TranslationStore(null), catalog = [], cipher = new FieldCipher(null), strictAuth = false, corsOrigins = '*',
  limiter = new RateLimiter(), allowMockPayments = !strictAuth, paymentConfig = {}, http = fetch as unknown as Http, canonicalHost = '', superUsers = [], superUserCode = '' }: AppDeps) {
  const app = new Hono();
  // One public address: send visitors on default platform hosts to the real domain. Only page loads (GET/HEAD)
  // are moved; API calls, webhooks and health checks keep working on every address.
  const DEFAULT_HOSTS = /\.(web\.app|firebaseapp\.com|run\.app|onrender\.com)$/i;
  if (canonicalHost) app.use('*', async (c, next) => {
    const host = (c.req.header('x-forwarded-host') ?? c.req.header('host') ?? '').split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
    const p = c.req.path;
    if ((c.req.method === 'GET' || c.req.method === 'HEAD') && DEFAULT_HOSTS.test(host) && !p.startsWith('/api/') && p !== '/health') {
      const u = new URL(c.req.url);
      return c.redirect(`https://${canonicalHost}${u.pathname}${u.search}`, 301);
    }
    await next();
  });
  app.use('*', secureHeaders({ strictTransportSecurity: 'max-age=63072000; includeSubDomains; preload', xFrameOptions: 'DENY', referrerPolicy: 'no-referrer' }));
  // Features this site never needs are switched off for every page (no camera, microphone, payment
  // handlers or tracking APIs). Geolocation stays off too: places are searched by name.
  app.use('*', async (c, next) => {
    await next();
    c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), browsing-topics=()');
    if (c.req.path.startsWith('/api/')) c.header('Cache-Control', c.res.headers.get('Cache-Control') ?? 'no-store');
  });
  app.use('*', cors({ origin: corsOrigins === '*' ? '*' : corsOrigins, allowHeaders: ['content-type', 'authorization', 'x-user-id', 'x-region'], allowMethods: ['GET', 'POST', 'PUT', 'DELETE'], maxAge: 600 }));
  // Request size limits: floor-plan images and synced data may be large; everything else is small.
  app.use('/api/vastu/read-plan', bodyLimit({ maxSize: 8 * 1024 * 1024, onError: (c) => c.json({ error: 'too_large' }, 413) }));
  app.use('/api/sync', bodyLimit({ maxSize: 2 * 1024 * 1024, onError: (c) => c.json({ error: 'too_large' }, 413) }));
  app.use('/api/*', async (c, next) => {
    const p = c.req.path;
    if (p !== '/api/vastu/read-plan' && p !== '/api/sync' && Number(c.req.header('content-length') ?? 0) > 256 * 1024) return c.json({ error: 'too_large' }, 413);
    await next();
  });
  // Client address for rate limits. The first X-Forwarded-For entry is whatever the caller sent, so it is
  // never used. Firebase Hosting sets x-fah-client-ip; the last X-Forwarded-For hop is the address that
  // actually connected to Google's front end and cannot be faked. Both are limited (see below).
  const IP_RE = /^[0-9a-f:.]{3,45}$/i;
  const lastHop = (c: { req: { header(n: string): string | undefined } }) => {
    const hops = (c.req.header('x-forwarded-for') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const h = hops[hops.length - 1] ?? '';
    return IP_RE.test(h) ? h : 'local';
  };
  const ipOf = (c: { req: { header(n: string): string | undefined } }) => {
    const fah = (c.req.header('x-fah-client-ip') ?? '').trim();
    return IP_RE.test(fah) ? fah : lastHop(c);
  };
  // Rate limits per IP: sign-in codes, AI, translation and general traffic. Mirror them at your edge (CDN/API gateway).
  const LIMITS: [string, number, number][] = [
    ['/api/auth/otp/start', 5, 10 * 60_000],
    ['/api/auth/otp/verify', 15, 10 * 60_000],
    ['/api/vastu/read-plan', 10, 10 * 60_000],
    ['/api/ai/', 30, 10 * 60_000],
    ['/api/i18n/translate', 60, 60_000],
    ['/api/', 240, 60_000],
  ];
  app.use('/api/*', async (c, next) => {
    const ip = ipOf(c);
    const rule = LIMITS.find(([prefix]) => c.req.path.startsWith(prefix))!;
    // Per visitor, and a looser cap per connecting address so a forged visitor address cannot bypass limits.
    const wait = limiter.check(`${rule[0]}|${ip}`, rule[1], rule[2]) || limiter.check(`${rule[0]}|hop|${lastHop(c)}`, rule[1] * 20, rule[2]);
    if (wait) { c.header('Retry-After', String(wait)); return c.json({ error: 'rate_limited', message: `Too many requests. Try again in ${wait} s.` }, 429); }
    await next();
  });
  let lastActivity = 0;
  app.use('*', async (c, next) => { if (!c.req.path.startsWith('/api/i18n/status') && c.req.path !== '/health') lastActivity = Date.now(); await next(); });
  const translator = createTranslationWorker({ llm, store: translations, catalog, lastActivity: () => lastActivity });

  // Signed-in requests carry "Authorization: Bearer <token>". x-user-id remains for the on-device demo.
  const userIdOf = async (c: { req: { header(n: string): string | undefined } }): Promise<string> => {
    const auth = c.req.header('authorization');
    if (auth?.startsWith('Bearer ')) { const id = await store.userIdForToken(auth.slice(7)); if (id) return id; }
    if (strictAuth) throw new HTTPException(401, { message: 'Sign in again.' });
    return c.req.header('x-user-id') || 'demo-user';
  };
  // Sign-in codes live in the shared store (any server can verify a code another sent); only hashes are kept.
  const otpKey = (key: string) => cipher.lookup(`otp|${key}`);
  const codeHash = (key: string, code: string) => sha256(`${key}|${code}`);
  const supers = new Set(superUsers.map((e) => e.trim().toLowerCase()).filter(Boolean));
  const superCodeOk = /^\d{6}$/.test(superUserCode);
  const isSuper = (channel: 'email' | 'phone', to: string) => superCodeOk && channel === 'email' && supers.has(to.trim().toLowerCase());
  const identityKey = (channel: 'email' | 'phone', to: string) => `${channel}:${channel === 'email' ? to.trim().toLowerCase() : to.replace(/[^\d+]/g, '')}`;
  const audit = (c: { req: { header(n: string): string | undefined } }, userId: string, type: string, detail?: string) => store.audit({ at: new Date().toISOString(), userId, type, ip: ipOf(c), detail });
  const regionOf = (c: { req: { header(n: string): string | undefined } }): Region => {
    const r = regionSchema.safeParse(c.req.header('x-region'));
    return r.success ? r.data : 'US';
  };

  app.onError((err, c) => {
    if (err instanceof HTTPException) return c.json({ error: err.status === 401 ? 'unauthorized' : 'error', message: err.message }, err.status);
    if (err instanceof z.ZodError) return c.json({ error: 'invalid_request', issues: err.issues }, 400);
    console.error(err);
    return c.json({ error: 'server_error', message: err.message }, 500);
  });

  app.get('/health', async (c) => { const db = await store.ping(); return c.json({ ok: db, db, ai: !!llm, model: llm ? AI_MODEL : null }, db ? 200 : 503); });

  app.get('/api/config', (c) => c.json({ ...config, plans: enabledPlans(config) }));

  app.get('/api/geo', (c) => {
    const q = c.req.query('q') ?? '';
    const letter = shardFor(q);
    if (!letter || !placesMeta.shards.includes(letter)) return c.json([]);
    const limit = Math.min(25, Number(c.req.query('limit') ?? 10) || 10);
    return c.json(searchShard(placeShard(letter), placesMeta, q, limit, REGION_COUNTRY[regionOf(c)]));
  });

  app.post('/api/chart', async (c) => {
    const body = z.object({ birth: birthSchema, mode: modeSchema.default('both') }).parse(await c.req.json());
    const chart = computeChart(body.birth as BirthInput);
    return c.json({ chart, summary: chartSummary(chart, body.mode), reading: dailyReading(chart, body.mode) });
  });

  app.post('/api/panchang', async (c) => {
    const b = z.object({ at: z.string().optional(), latitude: z.number(), longitude: z.number(), utcOffsetMinutes: z.number() }).parse(await c.req.json());
    return c.json(computePanchang(b.at ? new Date(b.at) : new Date(), b.latitude, b.longitude, b.utcOffsetMinutes));
  });

  app.post('/api/guidance', async (c) => {
    const b = z.object({ birth: birthSchema, mode: modeSchema.default('both'), lang: z.enum(['en', 'hi', 'hinglish']).default('en') }).parse(await c.req.json());
    const g = buildGuidance(computeChart(b.birth as BirthInput), b.mode as AstroMode, new Date(), b.lang);
    return c.json({ ahead: g.ahead, now: g.now, steps: g.steps, bestWindow: g.bestWindow, cautionWindow: g.cautionWindow, text: guidanceText(g, b.lang) });
  });

  app.post('/api/match', async (c) => {
    const b = z.object({ a: birthSchema, b: birthSchema }).parse(await c.req.json());
    const ca = computeChart(b.a as BirthInput);
    const cb = computeChart(b.b as BirthInput);
    return c.json({ guna: gunaMilan(personFromChart(ca), personFromChart(cb)), synastry: synastry(ca, cb) });
  });

  // ---- Account & entitlements
  app.get('/api/me', async (c) => {
    const u = await store.user(await userIdOf(c), CURRENCY[regionOf(c)]);
    const ent = entitlementsFor(config, isPremium(u));
    const used = u.aiUsage.date === today() ? u.aiUsage.count : 0;
    return c.json({ user: u, entitlements: ent, aiRemainingToday: Number.isFinite(ent.aiQuestionsPerDay) ? Math.max(0, ent.aiQuestionsPerDay - used) + u.aiCredits : null });
  });

  // ---- AI astrologer
  app.post('/api/ai/chat', async (c) => {
    const body = z.object({
      birth: birthSchema,
      mode: modeSchema,
      name: z.string().max(60).default('friend'),
      lang: z.enum(['en', 'hi', 'hinglish']).default('en'),
      messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(4000) })).min(1).max(40),
      vastu: vastuSchema.nullish(),
      replyIn: z.string().max(60).nullish(),
      about: z.object({ gender: z.string().max(20).optional(), relationship: z.string().max(20).optional(), occupation: z.string().max(80).optional(),
        focus: z.array(z.string().max(20)).max(8).optional(), currentCity: z.string().max(80).optional() }).nullish(),
    }).parse(await c.req.json());
    const userId = await userIdOf(c);
    const u = await store.user(userId, CURRENCY[regionOf(c)]);
    const ent = entitlementsFor(config, isPremium(u));
    const used = u.aiUsage.date === today() ? u.aiUsage.count : 0;
    const freeLeft = Number.isFinite(ent.aiQuestionsPerDay) ? ent.aiQuestionsPerDay - used : Infinity;
    if (freeLeft <= 0 && u.aiCredits <= 0) {
      return c.json({ error: 'quota_exceeded', message: 'Daily free questions used. Upgrade or buy a question pack.' }, 402);
    }
    const chart = computeChart(body.birth as BirthInput);
    const lastUser = [...body.messages].reverse().find((m) => m.role === 'user')!.content;
    let reply: string;
    let source: 'ai' | 'offline' = 'offline';
    if (llm) {
      try {
        const res = await llm.messages.create({
          model: AI_MODEL,
          max_tokens: 700,
          system: buildSystemPrompt(chart, body.mode as AstroMode, body.name, new Date(), body.lang, body.vastu as VastuInput | null,
            EXTRA_LANGS.some((l) => l.name === body.replyIn) ? body.replyIn : null, body.about ?? null),
          messages: body.messages,
        });
        reply = res.content.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('').trim();
        source = 'ai';
        if (!reply) throw new Error('empty');
      } catch (e) {
        console.warn('AI call failed, using offline reading:', (e as Error).message);
        reply = fallbackAnswer(lastUser, chart, body.mode as AstroMode, new Date(), body.lang, body.vastu as VastuInput | null);
        source = 'offline';
      }
    } else {
      reply = fallbackAnswer(lastUser, chart, body.mode as AstroMode, new Date(), body.lang, body.vastu as VastuInput | null);
    }
    await store.updateUser(userId, (x) => {
      if (freeLeft > 0) {
        x.aiUsage = { date: today(), count: (x.aiUsage.date === today() ? x.aiUsage.count : 0) + 1 };
      } else {
        x.aiCredits -= 1;
      }
    });
    return c.json({ reply, source });
  });

  // ---- Translations for the extra languages
  app.get('/api/i18n/status', (c) => c.json({ ai: !!llm, catalog: catalog.length, languages: translator.status() }));
  app.get('/api/i18n/:code', (c) => {
    const lang = extraLang(c.req.param('code'));
    if (!lang) return c.json({ error: 'unknown_language' }, 404);
    return c.json({ code: lang.code, ...translations.pack(lang.code) });
  });
  app.post('/api/i18n/translate', async (c) => {
    const body = z.object({ lang: z.string(), texts: z.array(z.string().min(1).max(2000)).max(60) }).parse(await c.req.json());
    const lang = extraLang(body.lang);
    if (!lang) return c.json({ error: 'unknown_language' }, 404);
    const out: Record<string, string> = {};
    const miss: string[] = [];
    for (const t of new Set(body.texts)) { const hit = translations.get(lang.code, t); if (hit !== undefined) out[t] = hit; else miss.push(t); }
    if (miss.length && llm) {
      try { Object.assign(out, await translateBatch(llm, translations, lang, miss)); } catch (e) { console.warn('translate failed', (e as Error).message); }
    }
    return c.json({ translations: out, missing: miss.filter((t) => !(t in out)) });
  });

  // ---- Sign-in (one-time codes) and consent
  const contactSchema = z.discriminatedUnion('channel', [
    z.object({ channel: z.literal('email'), to: z.string().trim().email().max(200) }),
    z.object({ channel: z.literal('phone'), to: z.string().trim().regex(/^\+[1-9]\d{7,14}$/, 'Use international format, e.g. +919812345678') }),
  ]);
  // Counters kept in the shared store (all server copies see them): codes sent per address, wrong codes per address.
  const DAY_MS = 24 * 60 * 60_000;
  const MAX_FAILS_PER_DAY = 10;
  const LOCKED_MSG = 'Too many wrong codes. For your safety, sign-in for this address is paused for 24 hours.';
  const countOf = async (k: string) => { const r = await store.getOtp(k); return r && r.exp > Date.now() ? r.tries : 0; };
  const countHit = async (k: string, windowMs: number) => {
    const r = await store.getOtp(k);
    if (!r || r.exp <= Date.now()) { await store.putOtp(k, { codeHash: '', exp: Date.now() + windowMs, tries: 1, sentAt: Date.now() }); return 1; }
    return store.bumpOtp(k);
  };
  app.post('/api/auth/otp/start', async (c) => {
    const body = contactSchema.parse(await c.req.json());
    const key = identityKey(body.channel, body.to);
    const ok = otpKey(key);
    if ((await countOf(`${ok}|fail`)) >= MAX_FAILS_PER_DAY) return c.json({ error: 'locked', message: LOCKED_MSG }, 429);
    if ((await countOf(`${ok}|sendh`)) >= 5 || (await countOf(`${ok}|sendd`)) >= 10)
      return c.json({ error: 'rate_limited', message: 'Too many codes were requested for this address. Please try again in an hour.' }, 429);
    const prev = await store.getOtp(ok);
    if (prev && Date.now() - prev.sentAt < 30_000) return c.json({ error: 'rate_limited', message: 'Please wait 30 seconds before asking for another code.' }, 429);
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await store.putOtp(ok, { codeHash: codeHash(key, code), exp: Date.now() + 10 * 60_000, tries: 0, sentAt: Date.now() });
    if (isSuper(body.channel, body.to)) {
      // Owner/review account: no email is sent; the code is the stored secret one.
      await store.putOtp(ok, { codeHash: codeHash(key, superUserCode), exp: Date.now() + 10 * 60_000, tries: 0, sentAt: Date.now() });
      await countHit(`${ok}|sendh`, 60 * 60_000); await countHit(`${ok}|sendd`, DAY_MS);
      return c.json({ sent: true });
    }
    if (otp && (otp.channels ?? ['email', 'phone']).includes(body.channel)) {
      try { await otp.send(body.channel, body.channel === 'email' ? body.to.trim().toLowerCase() : body.to, code); }
      catch (e) {
        await store.deleteOtp(ok);
        console.error('sign-in code not sent:', (e as Error).message);
        return c.json({ error: 'send_failed', message: 'We could not send the code. Please try again in a minute.' }, 502);
      }
      await countHit(`${ok}|sendh`, 60 * 60_000); await countHit(`${ok}|sendd`, DAY_MS);
      return c.json({ sent: true });
    }
    if (devOtp) { console.log(`[dev] sign-in code for ${key}: ${code}`); await countHit(`${ok}|sendh`, 60 * 60_000); await countHit(`${ok}|sendd`, DAY_MS);
      return c.json({ sent: true, devCode: code }); }
    await store.deleteOtp(ok);
    return body.channel === 'phone'
      ? c.json({ error: 'channel_unavailable', message: 'Phone sign-in is coming soon. Please use your email.' }, 503)
      : c.json({ error: 'otp_unavailable', message: 'No email/SMS provider is configured on this server.' }, 503);
  });
  // Which sign-in methods this server can send codes for (the app hides the others).
  app.get('/api/auth/channels', (c) => c.json({ channels: otp ? (otp.channels ?? ['email', 'phone']) : devOtp ? ['email', 'phone'] : supers.size && superCodeOk ? ['email'] : [] }));

  app.post('/api/auth/otp/verify', async (c) => {
    const body = z.object({ channel: z.enum(['email', 'phone']), to: z.string().max(200), code: z.string().regex(/^\d{6}$/) }).parse(await c.req.json());
    const key = identityKey(body.channel, body.to);
    const okey = otpKey(key);
    if ((await countOf(`${okey}|fail`)) >= MAX_FAILS_PER_DAY) return c.json({ error: 'locked', message: LOCKED_MSG }, 429);
    const rec = await store.getOtp(okey);
    if (!rec || rec.exp < Date.now() || rec.tries >= 5) return c.json({ error: 'code_expired', message: 'The code has expired. Ask for a new one.' }, 400);
    const want = Buffer.from(rec.codeHash), got = Buffer.from(codeHash(key, body.code));
    if (want.length !== got.length || !timingSafeEqual(want, got)) {
      if (isSuper(body.channel, body.to)) await audit(c, 'super', 'signin_super_failed', body.channel);
      await countHit(`${okey}|fail`, DAY_MS);
      const tries = await store.bumpOtp(okey);
      if (tries >= 5) await store.deleteOtp(okey);
      return c.json({ error: 'code_wrong', message: 'That code is not right.', triesLeft: Math.max(0, 5 - tries) }, 400);
    }
    await store.deleteOtp(okey);
    const lookupKey = cipher.lookup(key);
    const userId = (await store.userIdForIdentity(lookupKey)) ?? await store.linkIdentity(lookupKey, `u_${randomBytes(8).toString('hex')}`);
    const superUser = isSuper(body.channel, body.to);
    await store.updateUser(userId, (u) => {
      if (body.channel === 'email') u.email = cipher.enc(body.to.trim().toLowerCase()); else u.phone = cipher.enc(body.to);
      if (superUser) { const far = new Date(); far.setFullYear(far.getFullYear() + 50); u.premiumUntil = far.toISOString(); }
    });
    await audit(c, userId, superUser ? 'signin_super' : 'signin', body.channel);
    const token = randomBytes(32).toString('hex');
    await store.issueToken(token, userId);
    const u = await store.user(userId);
    return c.json({ token, userId, consentRequired: !(u.consent && u.consent.version === LEGAL_VERSION) });
  });

  app.post('/api/auth/consent', async (c) => {
    const body = z.object({ version: z.string(), items: z.record(z.string(), z.boolean()) }).parse(await c.req.json());
    if (body.version !== LEGAL_VERSION) return c.json({ error: 'stale_version', message: 'Please review the latest terms.', version: LEGAL_VERSION }, 409);
    const missing = REQUIRED_CONSENTS.filter((id) => body.items[id] !== true);
    if (missing.length) return c.json({ error: 'consent_required', missing }, 400);
    const known = new Set(CONSENTS.map((x) => x.id as string));
    const items = Object.fromEntries(Object.entries(body.items).filter(([k]) => known.has(k)));
    const at = new Date().toISOString();
    const uid0 = await userIdOf(c);
    const u = await store.updateUser(uid0, (x) => { x.consent = { version: body.version, acceptedAt: at, items }; (x.consentLog ??= []).push({ version: body.version, at, items }); });
    await audit(c, uid0, 'consent', `${body.version} ${JSON.stringify(items)}`);
    return c.json({ ok: true, consent: u.consent });
  });

  app.get('/api/auth/me', async (c) => {
    const u = await store.user(await userIdOf(c));
    return c.json({ userId: u.id, email: u.email ? cipher.dec(u.email) : null, phone: u.phone ? cipher.dec(u.phone) : null, consent: u.consent ?? null, legalVersion: LEGAL_VERSION });
  });

  app.post('/api/auth/signout', async (c) => {
    const auth = c.req.header('authorization');
    if (auth?.startsWith('Bearer ')) { const id = await store.userIdForToken(auth.slice(7)); if (id) await audit(c, id, 'signout'); await store.revokeToken(auth.slice(7)); }
    return c.json({ ok: true });
  });

  app.delete('/api/account', async (c) => {
    const id = await userIdOf(c);
    await store.deleteUser(id);
    await audit(c, id, 'account_deleted');
    return c.json({ ok: true, deleted: id });
  });

  // ---- Backup / sync of app data across devices (encrypted at rest, optimistic concurrency)
  app.get('/api/sync', async (c) => {
    const doc = await store.getSync(await userIdOf(c));
    return c.json(doc ? { version: doc.version, updatedAt: doc.updatedAt, data: JSON.parse(cipher.dec(doc.data)) } : { version: 0, updatedAt: null, data: null });
  });
  app.put('/api/sync', async (c) => {
    const id = await userIdOf(c);
    const body = z.object({ baseVersion: z.number().int().min(0), data: z.record(z.string(), z.unknown()) }).parse(await c.req.json());
    const doc = { version: body.baseVersion + 1, updatedAt: new Date().toISOString(), data: cipher.enc(JSON.stringify(body.data)) };
    if (!(await store.putSync(id, doc, body.baseVersion))) {
      const cur = await store.getSync(id);
      return c.json({ error: 'conflict', version: cur?.version ?? 0, updatedAt: cur?.updatedAt ?? null, data: cur ? JSON.parse(cipher.dec(cur.data)) : null }, 409);
    }
    return c.json({ ok: true, version: doc.version, updatedAt: doc.updatedAt });
  });

  // ---- Download my data (right of access / portability)
  app.get('/api/account/export', async (c) => {
    const id = await userIdOf(c);
    const u = await store.user(id);
    const doc = await store.getSync(id);
    await audit(c, id, 'export');
    c.header('content-disposition', 'attachment; filename="tara-bolo-my-data.json"');
    return c.json({
      exportedAt: new Date().toISOString(),
      account: { ...u, email: u.email ? cipher.dec(u.email) : null, phone: u.phone ? cipher.dec(u.phone) : null },
      appData: doc ? JSON.parse(cipher.dec(doc.data)) : null,
      payments: await store.ledgerFor(id),
      activity: (await store.auditFor(id)).map(({ at, type, detail }) => ({ at, type, detail })),
    });
  });

  // ---- Vastu
  app.post('/api/vastu/analyze', async (c) => {
    const body = z.object({ input: vastuSchema.optional(), plan: planSchema.optional(), extensions: z.array(dirSchema).default([]), lang: langSchema })
      .refine((b) => b.input || b.plan, 'input or plan required').parse(await c.req.json());
    if (body.plan && body.plan.cells.length !== body.plan.cols * body.plan.rows) return c.json({ error: 'invalid_request', message: 'cells length must be cols*rows' }, 400);
    const input = (body.input as VastuInput | undefined) ?? planToInput(body.plan!, body.extensions);
    return c.json({ input, report: analyzeVastu(input, body.lang) });
  });

  app.post('/api/vastu/read-plan', async (c) => {
    const body = z.object({
      imageBase64: z.string().min(100).max(7_000_000),
      mediaType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
      top: dirSchema.default('N'),
      lang: langSchema,
    }).parse(await c.req.json());
    if (!llm) return c.json({ error: 'ai_unavailable', message: 'Floor-plan reading needs ANTHROPIC_API_KEY on the server. Draw or type the plan instead.' }, 503);
    const res = await llm.messages.create({
      model: AI_MODEL, max_tokens: 900, system: 'You read architectural floor plans for Vastu analysis. Reply with JSON only.',
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: body.mediaType, data: body.imageBase64 } },
        { type: 'text', text: floorPlanPrompt(body.top) },
      ] }],
    });
    const text = res.content.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('');
    const m = text.match(/\{[\s\S]*\}/);
    let parsed: { confidence?: string; notes?: string } & Record<string, unknown> = {};
    try { parsed = m ? JSON.parse(m[0]) : {}; } catch { /* keep empty */ }
    const input = sanitizeVastuInput(parsed);
    return c.json({ input, confidence: parsed.confidence ?? 'low', notes: typeof parsed.notes === 'string' ? parsed.notes.slice(0, 300) : '', report: analyzeVastu(input, body.lang) });
  });

  // ---- Purchases (subscription, credits, reports, wallet)
  // Prices always come from the server's config, never from the client.
  const productFor = (kind: ProductKind, id: string, region: Region): { label: string; price: { amount: number; currency: Currency } } | null => {
    if (kind === 'subscription') { const p = enabledPlans(config).find((x) => x.id === id); return p ? { label: p.name, price: p.prices[region] } : null; }
    if (kind === 'credits') { const p = config.models.aiCredits ? config.creditPacks.find((x) => x.id === id) : undefined; return p ? { label: `${p.credits + (p.bonus ?? 0)} AI questions`, price: p.prices[region] } : null; }
    if (kind === 'report') { const p = config.models.reports ? config.reports.find((x) => x.id === id) : undefined; return p ? { label: p.name, price: p.prices[region] } : null; }
    const p = config.models.wallet ? config.walletPacks.find((x) => x.id === id) : undefined;
    return p ? { label: 'Wallet top-up', price: p.prices[region] } : null;
  };
  /** Applies a verified payment exactly once. `ref` is the provider's unique payment id. */
  const grant = async (userId: string, kind: ProductKind, productId: string, amount: number, currency: string, ref: string, expiresAt?: string) => {
    const at = new Date().toISOString();
    const credit = kind === 'wallet'
      ? Math.round(amount * (1 + ((config.walletPacks.find((p) => p.id === productId)?.bonusPct) ?? 0) / 100) * 100) / 100 : 0;
    const type = kind === 'wallet' ? 'topup' : kind;
    return store.applyPayment({ at, userId, type, amount: credit, platformEarning: kind === 'wallet' ? undefined : amount, ref }, (x) => {
      if (kind === 'subscription') {
        const plan = config.plans.find((p) => p.id === productId);
        if (expiresAt) { if (!x.premiumUntil || new Date(expiresAt) > new Date(x.premiumUntil)) x.premiumUntil = expiresAt; }
        else {
          const base = x.premiumUntil && new Date(x.premiumUntil) > new Date() ? new Date(x.premiumUntil) : new Date();
          if (plan?.interval === 'lifetime') base.setFullYear(base.getFullYear() + 100);
          else if (plan?.interval === 'year') base.setFullYear(base.getFullYear() + 1);
          else base.setMonth(base.getMonth() + 1);
          x.premiumUntil = base.toISOString();
        }
      } else if (kind === 'credits') {
        const pack = config.creditPacks.find((p) => p.id === productId);
        x.aiCredits += (pack?.credits ?? 0) + (pack?.bonus ?? 0);
      } else if (kind === 'wallet') {
        x.currency = currency as Currency;
        x.wallet = Math.round((x.wallet + credit) * 100) / 100;
      }
      x.purchases.push({ id: ref, kind, productId, amount, at });
    });
  };

  // Development only: instant purchases with the mock provider. Production uses /api/pay/* below.
  const mockBuy = (kind: ProductKind, field: string) => async (c: Context) => {
    if (!allowMockPayments) return c.json({ error: 'use_checkout', message: 'Purchases go through checkout.' }, 403);
    const body = z.record(z.string(), z.string()).parse(await c.req.json());
    const item = productFor(kind, body[field] ?? '', regionOf(c));
    if (!item) return c.json({ error: 'unknown_product' }, 404);
    const userId = await userIdOf(c);
    const pay = await payments.charge({ userId, amount: item.price.amount, currency: item.price.currency, description: item.label });
    if (!pay.ok) return c.json({ error: 'payment_failed' }, 402);
    const r = await grant(userId, kind, body[field], item.price.amount, item.price.currency, pay.ref);
    const credited = kind === 'wallet' ? r.user.purchases.length && (await store.ledgerFor(userId)).find((l) => l.ref === pay.ref)?.amount : undefined;
    return c.json({ user: r.user, ...(kind === 'wallet' ? { credited } : {}) });
  };
  app.post('/api/subscribe', mockBuy('subscription', 'planId'));
  app.post('/api/credits', mockBuy('credits', 'packId'));
  app.post('/api/reports/buy', mockBuy('report', 'reportId'));
  app.post('/api/wallet/topup', mockBuy('wallet', 'packId'));

  // 1) The app asks for a checkout; the server prices it and creates the order with the provider.
  app.post('/api/pay/checkout', async (c) => {
    const b = z.object({ kind: z.enum(['subscription', 'credits', 'report', 'wallet']), productId: z.string().max(60), provider: z.enum(['razorpay', 'stripe']).optional() }).parse(await c.req.json());
    const region = regionOf(c);
    const item = productFor(b.kind, b.productId, region);
    if (!item) return c.json({ error: 'unknown_product' }, 404);
    const provider = b.provider ?? (item.price.currency === 'INR' ? 'razorpay' : 'stripe');
    if (provider === 'razorpay' ? !paymentConfig.razorpay : !paymentConfig.stripe) return c.json({ error: 'payments_not_configured', message: 'Payments are not switched on yet.' }, 503);
    const order: Order = { id: `ord_${randomBytes(12).toString('hex')}`, userId: await userIdOf(c), kind: b.kind, productId: b.productId,
      amount: item.price.amount, currency: item.price.currency, provider, status: 'pending', createdAt: new Date().toISOString() };
    if (provider === 'razorpay') {
      order.providerOrderId = await createRazorpayOrder(http, paymentConfig.razorpay!, order);
      await store.putOrder(order);
      return c.json({ orderId: order.id, provider, razorpay: { keyId: paymentConfig.razorpay!.keyId, orderId: order.providerOrderId, amount: minorUnits(order.amount), currency: order.currency, name: 'Tara Bolo', description: item.label } });
    }
    const session = await createStripeCheckout(http, paymentConfig.stripe!, order, item.label);
    order.providerOrderId = session.id;
    await store.putOrder(order);
    return c.json({ orderId: order.id, provider, stripe: { url: session.url } });
  });

  // 2a) Razorpay Checkout returns a signed result to the app, which forwards it here.
  app.post('/api/pay/razorpay/confirm', async (c) => {
    const b = z.object({ orderId: z.string().max(80), razorpayOrderId: z.string().max(80), paymentId: z.string().max(80), signature: z.string().max(200) }).parse(await c.req.json());
    const cfg = paymentConfig.razorpay;
    if (!cfg) return c.json({ error: 'payments_not_configured' }, 503);
    const order = await store.getOrder(b.orderId);
    const userId = await userIdOf(c);
    if (!order || order.userId !== userId || order.providerOrderId !== b.razorpayOrderId) return c.json({ error: 'not_found' }, 404);
    if (!verifyRazorpayPayment(cfg.keySecret, b.razorpayOrderId, b.paymentId, b.signature)) { await audit(c, userId, 'payment_rejected', 'bad signature'); return c.json({ error: 'invalid_signature' }, 400); }
    const r = await grant(userId, order.kind, order.productId, order.amount, order.currency, `rzp:${b.paymentId}`);
    if (r.applied) { await store.putOrder({ ...order, status: 'paid' }); await audit(c, userId, 'payment', `${order.kind} ${order.productId} ${order.amount} ${order.currency}`); }
    return c.json({ ok: true, user: r.user });
  });

  // 2b) Webhooks: the provider tells the server directly (covers closed apps and lost connections).
  const webhookOrder = async (orderId: string | undefined, paidMinor: number, currency: string) => {
    const order = orderId ? await store.getOrder(orderId) : undefined;
    if (!order) return null;
    if (minorUnits(order.amount) !== paidMinor || order.currency.toUpperCase() !== currency.toUpperCase()) return null; // never grant on a mismatched amount
    return order;
  };
  app.post('/api/pay/razorpay/webhook', async (c) => {
    const cfg = paymentConfig.razorpay;
    const raw = await c.req.text();
    if (!cfg?.webhookSecret || !verifyRazorpayWebhook(cfg.webhookSecret, raw, c.req.header('x-razorpay-signature') ?? '')) return c.json({ error: 'invalid_signature' }, 400);
    const ev = JSON.parse(raw) as { event?: string; payload?: { order?: { entity?: { receipt?: string; amount_paid?: number; currency?: string } }; payment?: { entity?: { id?: string } } } };
    if (ev.event !== 'order.paid') return c.json({ ok: true, ignored: ev.event });
    const o = ev.payload?.order?.entity, payId = ev.payload?.payment?.entity?.id;
    const order = await webhookOrder(o?.receipt, o?.amount_paid ?? -1, o?.currency ?? '');
    if (!order || !payId) return c.json({ ok: true, ignored: 'unknown_or_mismatched_order' });
    const r = await grant(order.userId, order.kind, order.productId, order.amount, order.currency, `rzp:${payId}`);
    if (r.applied) await store.putOrder({ ...order, status: 'paid' });
    return c.json({ ok: true, applied: r.applied });
  });
  app.post('/api/pay/stripe/webhook', async (c) => {
    const cfg = paymentConfig.stripe;
    const raw = await c.req.text();
    if (!cfg || !verifyStripeWebhook(cfg.webhookSecret, raw, c.req.header('stripe-signature') ?? '')) return c.json({ error: 'invalid_signature' }, 400);
    const ev = JSON.parse(raw) as { type?: string; data?: { object?: { id?: string; payment_status?: string; amount_total?: number; currency?: string; metadata?: { orderId?: string } } } };
    if (ev.type !== 'checkout.session.completed' && ev.type !== 'checkout.session.async_payment_succeeded') return c.json({ ok: true, ignored: ev.type });
    const s = ev.data?.object;
    if (s?.payment_status !== 'paid') return c.json({ ok: true, ignored: 'not_paid' });
    const order = await webhookOrder(s.metadata?.orderId, s.amount_total ?? -1, s.currency ?? '');
    if (!order || order.providerOrderId !== s.id) return c.json({ ok: true, ignored: 'unknown_or_mismatched_order' });
    const r = await grant(order.userId, order.kind, order.productId, order.amount, order.currency, `stripe:${s.id}`);
    if (r.applied) await store.putOrder({ ...order, status: 'paid' });
    return c.json({ ok: true, applied: r.applied });
  });
  // App Store / Google Play purchases, verified by RevenueCat (set the app's RevenueCat user id to our user id).
  app.post('/api/pay/revenuecat/webhook', async (c) => {
    const secret = paymentConfig.revenuecatWebhookAuth;
    if (!secret || !verifyRevenueCat(secret, c.req.header('authorization'))) return c.json({ error: 'unauthorized' }, 401);
    const { event } = z.object({ event: z.object({ id: z.string(), type: z.string(), app_user_id: z.string().optional(), product_id: z.string().optional(),
      price: z.number().nullish(), currency: z.string().nullish(), expiration_at_ms: z.number().nullish() }).passthrough() }).parse(await c.req.json());
    if (!['INITIAL_PURCHASE', 'RENEWAL', 'NON_RENEWING_PURCHASE', 'PRODUCT_CHANGE', 'UNCANCELLATION'].includes(event.type)) return c.json({ ok: true, ignored: event.type });
    const map = event.product_id ? paymentConfig.storeProducts?.[event.product_id] : undefined;
    if (!map || !event.app_user_id) return c.json({ ok: true, ignored: 'unknown_product_or_user' });
    const r = await grant(event.app_user_id, map.kind, map.productId, event.price ?? 0, event.currency ?? 'USD', `rc:${event.id}`,
      event.expiration_at_ms ? new Date(event.expiration_at_ms).toISOString() : undefined);
    return c.json({ ok: true, applied: r.applied });
  });

  // ---- Astrologer marketplace
  app.get('/api/astrologers', (c) => {
    const cur = CURRENCY[regionOf(c)];
    return c.json(ASTROLOGERS.map((a) => ({ ...a, ratePerMinute: a.rate[cur], currency: cur })));
  });

  app.post('/api/consult/start', async (c) => {
    if (!config.models.wallet) return c.json({ error: 'disabled' }, 403);
    const b = z.object({ astrologerId: z.string(), channel: z.enum(['chat', 'call']).default('chat') }).parse(await c.req.json());
    const a = ASTROLOGERS.find((x) => x.id === b.astrologerId);
    if (!a) return c.json({ error: 'unknown_astrologer' }, 404);
    if (!a.online) return c.json({ error: 'offline', message: `${a.name} is offline right now.` }, 409);
    const userId = await userIdOf(c);
    const u = await store.user(userId, CURRENCY[regionOf(c)]);
    const ent = entitlementsFor(config, isPremium(u));
    const rate = a.rate[u.currency];
    const freeMinutes = u.freeConsultUsed ? 0 : config.free.firstConsultFreeMinutes;
    if (freeMinutes === 0 && affordableMinutes(u.wallet, rate, ent.consultDiscountPct) < config.marketplace.minBalanceMinutes) {
      return c.json({ error: 'low_balance', message: `Add funds: you need at least ${config.marketplace.minBalanceMinutes} minutes of balance.`, needed: rate * config.marketplace.minBalanceMinutes }, 402);
    }
    const s = {
      id: uid(), userId, astrologerId: a.id, channel: b.channel, startedAt: Date.now(), endedAt: null,
      ratePerMinute: rate, discountPct: ent.consultDiscountPct, freeMinutes,
      messages: [{ from: 'astrologer' as const, text: `Namaste! I'm ${a.name}. Share your question and I'll look at your chart.`, at: Date.now() }],
    };
    await store.putSession(s);
    if (freeMinutes > 0) await store.updateUser(userId, (x) => { x.freeConsultUsed = true; });
    return c.json({ session: s });
  });

  const liveBill = (s: ConsultSession, now: number) =>
    billSession({
      ratePerMinute: s.ratePerMinute,
      seconds: (now - s.startedAt) / 1000,
      discountPct: s.discountPct,
      freeMinutes: s.freeMinutes,
      commissionPct: config.marketplace.platformCommissionPct,
    });

  app.post('/api/consult/:id/message', async (c) => {
    const s = await store.session(c.req.param('id'));
    if (!s || s.userId !== await userIdOf(c)) return c.json({ error: 'not_found' }, 404);
    if (s.endedAt) return c.json({ error: 'ended' }, 409);
    const { text } = z.object({ text: z.string().min(1).max(2000) }).parse(await c.req.json());
    const u = await store.user(s.userId);
    const bill = liveBill(s, Date.now());
    if (bill.charged > u.wallet) return c.json({ error: 'low_balance', bill }, 402);
    const turn = s.messages.filter((m) => m.from === 'user').length;
    s.messages.push({ from: 'user', text, at: Date.now() });
    s.messages.push({ from: 'astrologer', text: simulatedAstrologerReply(turn), at: Date.now() });
    await store.putSession(s);
    return c.json({ session: s, bill });
  });

  app.post('/api/consult/:id/end', async (c) => {
    const s = await store.session(c.req.param('id'));
    if (!s || s.userId !== await userIdOf(c)) return c.json({ error: 'not_found' }, 404);
    if (s.endedAt) return c.json({ session: s, bill: s.bill });
    s.endedAt = Date.now();
    const bill = liveBill(s, s.endedAt);
    const u = await store.updateUser(s.userId, (x) => { x.wallet = Math.round(Math.max(0, x.wallet - bill.charged) * 100) / 100; });
    s.bill = bill;
    await store.putSession(s);
    await store.record({
      at: new Date().toISOString(), userId: s.userId, type: 'consult', amount: -bill.charged,
      platformEarning: bill.platformEarning, astrologerId: s.astrologerId, astrologerEarning: bill.astrologerEarning, ref: s.id,
    });
    return c.json({ session: s, bill, user: u });
  });

  app.get('/api/ledger', async (c) => c.json(await store.ledgerFor(await userIdOf(c))));

  return Object.assign(app, { translator });
}
