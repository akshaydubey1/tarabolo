import { mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LEGAL_VERSION } from '@tarabolo/core';
import { createApp } from '../src/app';
import { FieldCipher, RateLimiter } from '../src/security';
import { Store } from '../src/store';

const KEY = 'a'.repeat(64);
const J = (body: unknown, h: Record<string, string> = {}, method = 'POST') => ({ method, body: JSON.stringify(body), headers: { 'content-type': 'application/json', ...h } });
async function signIn(app: ReturnType<typeof createApp>, email = 'sec@example.com') {
  const { devCode } = await (await app.request('/api/auth/otp/start', J({ channel: 'email', to: email }))).json();
  const r = await (await app.request('/api/auth/otp/verify', J({ channel: 'email', to: email, code: devCode }))).json();
  return { authorization: `Bearer ${r.token}` };
}

describe('security', () => {
  it('encrypts personal fields and stores only token hashes', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sec-')), file = join(dir, 'db.json');
    const app = createApp({ store: new Store(file), devOtp: true, cipher: new FieldCipher(KEY) });
    const H = await signIn(app, 'secret.person@example.com');
    await app.request('/api/sync', J({ baseVersion: 0, data: { profiles: [{ name: 'Akshay', birth: { date: '1990-08-15' } }] } }, H, 'PUT'));
    const raw = readFileSync(file, 'utf8');
    expect(raw).not.toContain('secret.person');
    expect(raw).not.toContain('1990-08-15');
    expect(raw).not.toContain(H.authorization.slice(7));
    expect(raw).toContain('enc:v1:');
    const me = await (await app.request('/api/auth/me', { headers: H })).json();
    expect(me.email).toBe('secret.person@example.com');
    expect(readdirSync(join(dir, 'backups')).length).toBe(1);
  });
  it('production mode refuses anonymous access to account data', async () => {
    const app = createApp({ store: new Store(null), devOtp: true, strictAuth: true });
    expect((await app.request('/api/auth/me', { headers: { 'x-user-id': 'someone' } })).status).toBe(401);
    expect((await app.request('/api/ai/chat', J({ birth: { date: '1990-08-15', time: '14:30', latitude: 20, longitude: 77 }, mode: 'vedic', messages: [{ role: 'user', content: 'hi' }] }, { 'x-user-id': 'x' }))).status).toBe(401);
    const H = await signIn(app);
    expect((await app.request('/api/auth/me', { headers: H })).status).toBe(200);
    expect((await app.request('/api/chart', J({ birth: { date: '1990-08-15', time: '14:30', latitude: 20, longitude: 77 }, mode: 'vedic' }))).status).toBe(200); // public
  });
  it('expires tokens and revokes them on sign-out', async () => {
    const store = new Store(null);
    await store.issueToken('t1', 'u1', new Date('2026-01-01'));
    expect(await store.userIdForToken('t1', new Date('2026-01-20'))).toBe('u1');
    expect(await store.userIdForToken('t1', new Date('2026-02-15'))).toBeUndefined();
    const app = createApp({ store: new Store(null), devOtp: true, strictAuth: true });
    const H = await signIn(app);
    await app.request('/api/auth/signout', J({}, H));
    expect((await app.request('/api/auth/me', { headers: H })).status).toBe(401);
  });
  it('rate-limits sign-in codes and sets security headers', async () => {
    const app = createApp({ store: new Store(null), devOtp: true, limiter: new RateLimiter() });
    let last = 0;
    for (let i = 0; i < 6; i++) last = (await app.request('/api/auth/otp/start', J({ channel: 'email', to: `r${i}@example.com` }, { 'x-forwarded-for': '9.9.9.9' }))).status;
    expect(last).toBe(429);
    const h = (await app.request('/health')).headers;
    expect(h.get('x-frame-options')).toBe('DENY');
    expect(h.get('strict-transport-security')).toContain('max-age');
    expect(h.get('x-content-type-options')).toBe('nosniff');
  });
  it('rejects oversized requests', async () => {
    const app = createApp({ store: new Store(null) });
    const big = JSON.stringify({ birth: 'x'.repeat(300 * 1024) });
    const r = await app.request('/api/chart', { method: 'POST', body: big, headers: { 'content-type': 'application/json', 'content-length': String(big.length) } });
    expect(r.status).toBe(413);
  });
  it('sync: versioned saves, conflict returns the server copy, export includes everything', async () => {
    const app = createApp({ store: new Store(null), devOtp: true, cipher: new FieldCipher(KEY) });
    const H = await signIn(app);
    const put = (base: number, data: unknown) => app.request('/api/sync', J({ baseVersion: base, data }, H, 'PUT'));
    expect((await (await put(0, { a: 1 })).json()).version).toBe(1);
    const conflict = await put(0, { a: 2 });
    expect(conflict.status).toBe(409);
    expect((await conflict.json()).data).toEqual({ a: 1 });
    expect((await (await put(1, { a: 3 })).json()).version).toBe(2);
    expect((await (await app.request('/api/sync', { headers: H })).json()).data).toEqual({ a: 3 });
    await app.request('/api/auth/consent', J({ version: LEGAL_VERSION, items: { agreement: true, marketing: false } }, H));
    const ex = await (await app.request('/api/account/export', { headers: H })).json();
    expect(ex.account.email).toBe('sec@example.com');
    expect(ex.appData).toEqual({ a: 3 });
    expect(ex.activity.map((x: { type: string }) => x.type)).toEqual(expect.arrayContaining(['signin', 'consent', 'export']));
  });
});
