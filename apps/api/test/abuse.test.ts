import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { FileStore } from '../src/store';

const post = (b: unknown, h: Record<string, string> = {}) => ({ method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) });
const owner = { channel: 'email', to: 'tarabolo03@gmail.com' };
const mk = () => createApp({ store: new FileStore(null), strictAuth: true, superUsers: [owner.to], superUserCode: '482913' });

describe('sign-in abuse protection', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-07T10:00:00Z')); });
  afterEach(() => vi.useRealTimers());
  const later = (ms: number) => vi.setSystemTime(new Date(Date.now() + ms));

  it('sends at most 5 codes an hour to one address, even from many addresses', async () => {
    const app = mk();
    for (let i = 0; i < 5; i++) {
      expect((await app.request('/api/auth/otp/start', post(owner, { 'x-forwarded-for': `10.0.0.${i}` }))).status).toBe(200);
      later(31_000);
    }
    const r = await app.request('/api/auth/otp/start', post(owner, { 'x-forwarded-for': '10.0.0.99' }));
    expect(r.status).toBe(429);
    later(60 * 60_000);
    expect((await app.request('/api/auth/otp/start', post(owner))).status).toBe(200);
  });

  it('pauses an address for 24 hours after 10 wrong codes, so a fixed code cannot be guessed', async () => {
    const app = mk();
    for (let round = 0; round < 2; round++) {
      await app.request('/api/auth/otp/start', post(owner));
      for (let i = 0; i < 5; i++) await app.request('/api/auth/otp/verify', post({ ...owner, code: '000000' }));
      later(31_000);
    }
    const s = await app.request('/api/auth/otp/start', post(owner));
    expect(s.status).toBe(429);
    expect((await s.json()).error).toBe('locked');
    expect((await app.request('/api/auth/otp/verify', post({ ...owner, code: '482913' }))).status).toBe(429);
    later(24 * 60 * 60_000 + 1000);
    await app.request('/api/auth/otp/start', post(owner));
    expect((await (await app.request('/api/auth/otp/verify', post({ ...owner, code: '482913' }))).json()).token).toBeTruthy();
  });

  it('a forged X-Forwarded-For does not get around per-IP limits', async () => {
    const app = mk();
    let limited = false;
    for (let i = 0; i < 120 && !limited; i++) {
      const r = await app.request('/api/auth/otp/start', post({ channel: 'email', to: `x${i}@example.com` }, { 'x-forwarded-for': `1.2.3.${i}, 203.0.113.7` }));
      limited = r.status === 429;
    }
    expect(limited).toBe(true);
  });
});
