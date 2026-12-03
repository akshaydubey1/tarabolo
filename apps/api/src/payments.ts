// Payments. Card and UPI details never reach this server: people pay on the provider's own page or sheet
// (Razorpay Checkout, Stripe Checkout, Apple / Google in-app purchase), so we stay out of PCI card scope.
// We only ever grant a purchase after checking the provider's signature, for an amount the server set itself,
// and each payment reference can be applied once (DataStore.applyPayment).
import { createHmac, timingSafeEqual } from 'node:crypto';

export type ProductKind = 'subscription' | 'credits' | 'report' | 'wallet';
/** A purchase the server priced and is waiting to see paid. */
export interface Order {
  id: string; userId: string; kind: ProductKind; productId: string;
  amount: number; currency: string; provider: 'razorpay' | 'stripe'; providerOrderId?: string;
  status: 'pending' | 'paid'; createdAt: string;
}

export interface PaymentConfig {
  razorpay?: { keyId: string; keySecret: string; webhookSecret?: string };
  stripe?: { secretKey: string; webhookSecret: string; successUrl: string; cancelUrl: string };
  /** RevenueCat sends this exact value in the Authorization header of its webhooks. */
  revenuecatWebhookAuth?: string;
  /** Store product id (App Store / Play) → our product. */
  storeProducts?: Record<string, { kind: ProductKind; productId: string }>;
}

export function paymentConfigFromEnv(env: NodeJS.ProcessEnv = process.env): PaymentConfig {
  const site = env.PUBLIC_URL ?? 'https://tarabolo.com';
  return {
    razorpay: env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET
      ? { keyId: env.RAZORPAY_KEY_ID, keySecret: env.RAZORPAY_KEY_SECRET, webhookSecret: env.RAZORPAY_WEBHOOK_SECRET } : undefined,
    stripe: env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET
      ? { secretKey: env.STRIPE_SECRET_KEY, webhookSecret: env.STRIPE_WEBHOOK_SECRET, successUrl: `${site}/app/premium?paid=1`, cancelUrl: `${site}/app/premium` } : undefined,
    revenuecatWebhookAuth: env.REVENUECAT_WEBHOOK_AUTH || undefined,
    storeProducts: env.STORE_PRODUCTS ? JSON.parse(env.STORE_PRODUCTS) : undefined,
  };
}

/** True only for live keys: test keys are fine while testing, but say so loudly. */
export const isLiveKey = (k?: string) => !!k && (k.startsWith('rzp_live_') || k.startsWith('sk_live_'));

const hmacHex = (secret: string, data: string) => createHmac('sha256', secret).update(data).digest('hex');
function safeEqualHex(a: string, b: string) {
  const x = Buffer.from(a, 'utf8'), y = Buffer.from(b, 'utf8');
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Razorpay Checkout success callback: signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
export function verifyRazorpayPayment(keySecret: string, orderId: string, paymentId: string, signature: string) {
  return safeEqualHex(hmacHex(keySecret, `${orderId}|${paymentId}`), signature);
}
/** Razorpay webhook: X-Razorpay-Signature = HMAC_SHA256(raw body, webhook secret). */
export function verifyRazorpayWebhook(webhookSecret: string, rawBody: string, signature: string) {
  return safeEqualHex(hmacHex(webhookSecret, rawBody), signature);
}
/** Stripe webhook: Stripe-Signature "t=…,v1=…"; signed payload is `${t}.${raw body}`; reject stale timestamps. */
export function verifyStripeWebhook(webhookSecret: string, rawBody: string, header: string, nowSec = Math.floor(Date.now() / 1000), toleranceSec = 300) {
  const parts = Object.fromEntries(header.split(',').map((p) => p.split('=') as [string, string]).filter((p) => p.length === 2));
  const t = Number(parts.t);
  if (!t || Math.abs(nowSec - t) > toleranceSec) return false;
  const expected = hmacHex(webhookSecret, `${t}.${rawBody}`);
  return header.split(',').filter((p) => p.startsWith('v1=')).some((p) => safeEqualHex(expected, p.slice(3)));
}
/** RevenueCat webhook: compare the Authorization header to the configured secret. */
export function verifyRevenueCat(expected: string, header: string | undefined) {
  return !!header && safeEqualHex(expected, header);
}

/** Smallest currency unit (paise, cents). Zero-decimal currencies are not used in our price lists. */
export const minorUnits = (amount: number) => Math.round(amount * 100);

export type Http = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

export async function createRazorpayOrder(http: Http, cfg: NonNullable<PaymentConfig['razorpay']>, o: Order): Promise<string> {
  const res = await http('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Basic ${Buffer.from(`${cfg.keyId}:${cfg.keySecret}`).toString('base64')}` },
    body: JSON.stringify({ amount: minorUnits(o.amount), currency: o.currency, receipt: o.id, notes: { orderId: o.id, kind: o.kind, productId: o.productId } }),
  });
  const j = (await res.json()) as { id?: string; error?: { description?: string } };
  if (!res.ok || !j.id) throw new Error(`razorpay: ${j.error?.description ?? res.status}`);
  return j.id;
}

export async function createStripeCheckout(http: Http, cfg: NonNullable<PaymentConfig['stripe']>, o: Order, label: string): Promise<{ id: string; url: string }> {
  const form = new URLSearchParams({
    mode: 'payment', success_url: cfg.successUrl, cancel_url: cfg.cancelUrl, client_reference_id: o.id,
    'metadata[orderId]': o.id, 'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': o.currency.toLowerCase(),
    'line_items[0][price_data][unit_amount]': String(minorUnits(o.amount)),
    'line_items[0][price_data][product_data][name]': label,
  });
  const res = await http('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', authorization: `Bearer ${cfg.secretKey}`, 'idempotency-key': o.id },
    body: form.toString(),
  });
  const j = (await res.json()) as { id?: string; url?: string; error?: { message?: string } };
  if (!res.ok || !j.id || !j.url) throw new Error(`stripe: ${j.error?.message ?? res.status}`);
  return { id: j.id, url: j.url };
}
