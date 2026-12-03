import { describe, expect, it } from 'vitest';
import { createHmac } from 'node:crypto';
import { createApp } from '../src/app';
import { FileStore } from '../src/store';
import { verifyStripeWebhook } from '../src/payments';
import type { Http, PaymentConfig } from '../src/payments';

const hmac = (k: string, d: string) => createHmac('sha256', k).update(d).digest('hex');
const RZP = { keyId: 'rzp_test_abc', keySecret: 'rzp_secret', webhookSecret: 'rzp_whsec' };
const STRIPE = { secretKey: 'sk_test_x', webhookSecret: 'whsec_x', successUrl: 'https://tarabolo.com/app/premium?paid=1', cancelUrl: 'https://tarabolo.com/app/premium' };
const cfg: PaymentConfig = { razorpay: RZP, stripe: STRIPE, revenuecatWebhookAuth: 'Bearer rc_secret', storeProducts: { 'tb.premium.year': { kind: 'subscription', productId: 'premium_year' } } };

/** Fake provider APIs: records calls and returns ids like the real ones. */
function fakeHttp() {
  const calls: { url: string; body: string; headers: Record<string, string> }[] = [];
  const http: Http = async (url, init) => {
    calls.push({ url, body: init.body, headers: init.headers });
    if (url.includes('razorpay')) return { ok: true, status: 200, json: async () => ({ id: `order_${calls.length}` }) };
    return { ok: true, status: 200, json: async () => ({ id: `cs_test_${calls.length}`, url: 'https://checkout.stripe.com/c/pay/cs_test' }) };
  };
  return { http, calls };
}
const post = (body: unknown, headers: Record<string, string> = {}) => ({ method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });

async function signedIn(app: ReturnType<typeof createApp>) {
  const email = `p${Math.random().toString(36).slice(2)}@example.com`;
  const start = await (await app.request('/api/auth/otp/start', post({ channel: 'email', to: email }))).json();
  const v = await (await app.request('/api/auth/otp/verify', post({ channel: 'email', to: email, code: start.devCode }))).json();
  return { authorization: `Bearer ${v.token}`, userId: v.userId as string };
}

describe('payments', () => {
  it('production refuses instant purchases and unconfigured checkout', async () => {
    const app = createApp({ store: new FileStore(null), devOtp: true, strictAuth: true });
    const h = await signedIn(app);
    expect((await app.request('/api/credits', post({ packId: 'ai_20' }, h))).status).toBe(403);
    expect((await app.request('/api/pay/checkout', post({ kind: 'credits', productId: 'ai_20' }, { ...h, 'x-region': 'IN' }))).status).toBe(503);
  });

  it('Razorpay: server sets the price, verifies the signature and grants once', async () => {
    const store = new FileStore(null);
    const { http, calls } = fakeHttp();
    const app = createApp({ store, devOtp: true, strictAuth: true, paymentConfig: cfg, http });
    const h = await signedIn(app);
    const co = await (await app.request('/api/pay/checkout', post({ kind: 'credits', productId: 'ai_20' }, { ...h, 'x-region': 'IN' }))).json();
    expect(co.provider).toBe('razorpay');
    const sent = JSON.parse(calls[0].body);
    expect(sent.currency).toBe('INR');
    expect(sent.amount).toBe(co.razorpay.amount); // price in paise, chosen by the server
    const paymentId = 'pay_123';
    const good = { orderId: co.orderId, razorpayOrderId: co.razorpay.orderId, paymentId, signature: hmac(RZP.keySecret, `${co.razorpay.orderId}|${paymentId}`) };
    // forged signature
    expect((await app.request('/api/pay/razorpay/confirm', post({ ...good, signature: 'f'.repeat(64) }, h))).status).toBe(400);
    // someone else's order
    const other = await signedIn(app);
    expect((await app.request('/api/pay/razorpay/confirm', post(good, other))).status).toBe(404);
    // the real one, then a replay
    const ok = await (await app.request('/api/pay/razorpay/confirm', post(good, h))).json();
    const credits = ok.user.aiCredits;
    expect(credits).toBeGreaterThan(0);
    const again = await (await app.request('/api/pay/razorpay/confirm', post(good, h))).json();
    expect(again.user.aiCredits).toBe(credits);
    // the webhook for the same payment changes nothing more
    const ev = JSON.stringify({ event: 'order.paid', payload: { order: { entity: { receipt: co.orderId, amount_paid: co.razorpay.amount, currency: 'INR' } }, payment: { entity: { id: paymentId } } } });
    const wh = await (await app.request('/api/pay/razorpay/webhook', post(ev, { 'x-razorpay-signature': hmac(RZP.webhookSecret, ev) }))).json();
    expect(wh.applied).toBe(false);
    expect((await store.user(h.userId)).aiCredits).toBe(credits);
    expect((await store.ledgerFor(h.userId)).filter((l) => l.type === 'credits')).toHaveLength(1);
  });

  it('Razorpay webhook: forged or wrong-amount events grant nothing', async () => {
    const store = new FileStore(null);
    const app = createApp({ store, devOtp: true, strictAuth: true, paymentConfig: cfg, http: fakeHttp().http });
    const h = await signedIn(app);
    const co = await (await app.request('/api/pay/checkout', post({ kind: 'credits', productId: 'ai_20' }, { ...h, 'x-region': 'IN' }))).json();
    const ev = (amount: number) => JSON.stringify({ event: 'order.paid', payload: { order: { entity: { receipt: co.orderId, amount_paid: amount, currency: 'INR' } }, payment: { entity: { id: `pay_${amount}` } } } });
    expect((await app.request('/api/pay/razorpay/webhook', post(ev(co.razorpay.amount), { 'x-razorpay-signature': 'bad' }))).status).toBe(400);
    const cheap = ev(100);
    const r = await (await app.request('/api/pay/razorpay/webhook', post(cheap, { 'x-razorpay-signature': hmac(RZP.webhookSecret, cheap) }))).json();
    expect(r.ignored).toBe('unknown_or_mismatched_order');
    expect((await store.user(h.userId)).aiCredits).toBe(0);
    const right = ev(co.razorpay.amount);
    expect((await (await app.request('/api/pay/razorpay/webhook', post(right, { 'x-razorpay-signature': hmac(RZP.webhookSecret, right) }))).json()).applied).toBe(true);
    expect((await store.user(h.userId)).aiCredits).toBeGreaterThan(0);
  });

  it('Stripe: hosted checkout, signed webhook, stale or forged signatures refused', async () => {
    const store = new FileStore(null);
    const { http, calls } = fakeHttp();
    const app = createApp({ store, devOtp: true, strictAuth: true, paymentConfig: cfg, http });
    const h = await signedIn(app);
    const co = await (await app.request('/api/pay/checkout', post({ kind: 'subscription', productId: 'premium_year' }, { ...h, 'x-region': 'US' }))).json();
    expect(co.stripe.url).toMatch(/^https:\/\/checkout\.stripe\.com\//);
    expect(calls[0].headers['idempotency-key']).toBe(co.orderId);
    const order = await store.getOrder(co.orderId);
    const body = JSON.stringify({ type: 'checkout.session.completed', data: { object: { id: order!.providerOrderId, payment_status: 'paid', amount_total: Math.round(order!.amount * 100), currency: 'usd', metadata: { orderId: co.orderId } } } });
    const t = Math.floor(Date.now() / 1000);
    const sig = (ts: number, secret = STRIPE.webhookSecret) => `t=${ts},v1=${hmac(secret, `${ts}.${body}`)}`;
    expect((await app.request('/api/pay/stripe/webhook', post(body, { 'stripe-signature': sig(t, 'wrong') }))).status).toBe(400);
    expect((await app.request('/api/pay/stripe/webhook', post(body, { 'stripe-signature': sig(t - 3600) }))).status).toBe(400);
    expect((await (await app.request('/api/pay/stripe/webhook', post(body, { 'stripe-signature': sig(t) }))).json()).applied).toBe(true);
    expect((await (await app.request('/api/pay/stripe/webhook', post(body, { 'stripe-signature': sig(t) }))).json()).applied).toBe(false);
    const u = await store.user(h.userId);
    expect(new Date(u.premiumUntil!).getTime()).toBeGreaterThan(Date.now() + 300 * 86_400_000);
    expect(verifyStripeWebhook('k', 'x', 't=1,v1=00')).toBe(false);
  });

  it('App Store / Play via RevenueCat: secret required, product mapped, renewals extend', async () => {
    const store = new FileStore(null);
    const app = createApp({ store, devOtp: true, strictAuth: true, paymentConfig: cfg });
    const h = await signedIn(app);
    const exp = Date.now() + 365 * 86_400_000;
    const ev = (id: string, e = exp) => ({ event: { id, type: 'INITIAL_PURCHASE', app_user_id: h.userId, product_id: 'tb.premium.year', price: 39.99, currency: 'USD', expiration_at_ms: e } });
    expect((await app.request('/api/pay/revenuecat/webhook', post(ev('e1'), { authorization: 'Bearer nope' }))).status).toBe(401);
    expect((await (await app.request('/api/pay/revenuecat/webhook', post(ev('e1'), { authorization: 'Bearer rc_secret' }))).json()).applied).toBe(true);
    expect((await (await app.request('/api/pay/revenuecat/webhook', post(ev('e1'), { authorization: 'Bearer rc_secret' }))).json()).applied).toBe(false);
    expect((await store.user(h.userId)).premiumUntil).toBe(new Date(exp).toISOString());
  });
});
