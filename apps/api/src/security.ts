// Security helpers: field encryption (AES-256-GCM), keyed hashing for lookups, token hashing, and rate limiting.
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'node:crypto';

/** Encrypts personal fields at rest. Without a key (local development) values pass through unchanged. */
export class FieldCipher {
  private key: Buffer | null;
  constructor(keyB64OrHex?: string | null) {
    if (!keyB64OrHex) { this.key = null; return; }
    const k = /^[0-9a-f]{64}$/i.test(keyB64OrHex) ? Buffer.from(keyB64OrHex, 'hex') : Buffer.from(keyB64OrHex, 'base64');
    if (k.length !== 32) throw new Error('DATA_KEY must be 32 bytes (64 hex chars or base64)');
    this.key = k;
  }
  get enabled() { return !!this.key; }
  enc(plain: string): string {
    if (!this.key) return plain;
    const iv = randomBytes(12);
    const c = createCipheriv('aes-256-gcm', this.key, iv);
    const ct = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
    return `enc:v1:${Buffer.concat([iv, c.getAuthTag(), ct]).toString('base64')}`;
  }
  dec(value: string): string {
    if (!value.startsWith('enc:v1:')) return value;
    if (!this.key) throw new Error('encrypted data but no DATA_KEY configured');
    const raw = Buffer.from(value.slice(7), 'base64');
    const d = createDecipheriv('aes-256-gcm', this.key, raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString('utf8');
  }
  /** Keyed hash for lookups (e.g. email → account) so identifiers are never stored in plain text. */
  lookup(value: string): string {
    return this.key ? createHmac('sha256', this.key).update(value).digest('hex') : `plain:${value}`;
  }
}

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

/** In-memory sliding-window rate limiter. Use Redis or the edge (Cloudflare/API gateway) when running several instances. */
export class RateLimiter {
  private hits = new Map<string, number[]>();
  constructor(private now: () => number = Date.now) {}
  /** Returns seconds to wait, or 0 if allowed. */
  check(key: string, limit: number, windowMs: number): number {
    const t = this.now();
    const arr = (this.hits.get(key) ?? []).filter((x) => t - x < windowMs);
    if (arr.length >= limit) { this.hits.set(key, arr); return Math.ceil((windowMs - (t - arr[0])) / 1000); }
    arr.push(t); this.hits.set(key, arr);
    // Bounded memory: drop the oldest keys, never everything (clearing all would reset every limit).
    while (this.hits.size > 50_000) this.hits.delete(this.hits.keys().next().value as string);
    return 0;
  }
}
