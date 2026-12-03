import { describe, expect, it, vi } from 'vitest';
import { LEGAL_VERSION, REQUIRED_CONSENTS } from '@tarabolo/core';
import { createApp } from '../src/app';
import { Store } from '../src/store';

const J = (body: unknown, h: Record<string, string> = {}) => ({ method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', ...h } });

describe('sign-in and consent', () => {
  it('email OTP: dev code, wrong code, success, token, consent, me, delete', async () => {
    const store = new Store(null);
    const app = createApp({ store, devOtp: true });
    const start = await (await app.request('/api/auth/otp/start', J({ channel: 'email', to: 'A@Example.com' }))).json();
    expect(start.devCode).toMatch(/^\d{6}$/);
    expect((await app.request('/api/auth/otp/start', J({ channel: 'email', to: 'a@example.com' }))).status).toBe(429);
    const wrong = await app.request('/api/auth/otp/verify', J({ channel: 'email', to: 'a@example.com', code: start.devCode === '000000' ? '111111' : '000000' }));
    expect(wrong.status).toBe(400);
    const ok = await (await app.request('/api/auth/otp/verify', J({ channel: 'email', to: 'a@example.com', code: start.devCode }))).json();
    expect(ok.token).toHaveLength(64);
    expect(ok.consentRequired).toBe(true);
    const H = { authorization: `Bearer ${ok.token}` };
    const partial = await app.request('/api/auth/consent', J({ version: LEGAL_VERSION, items: { age: true } }, H));
    expect(partial.status).toBe(400);
    const items = Object.fromEntries(REQUIRED_CONSENTS.map((id) => [id, true]));
    expect((await app.request('/api/auth/consent', J({ version: LEGAL_VERSION, items: { ...items, marketing: false } }, H))).status).toBe(200);
    const me = await (await app.request('/api/auth/me', { headers: H })).json();
    expect(me).toMatchObject({ email: 'a@example.com', consent: { version: LEGAL_VERSION } });
    expect((await app.request('/api/auth/consent', J({ version: 'old', items }, H))).status).toBe(409);
    await app.request('/api/account', { method: 'DELETE', headers: H });
    const after = await (await app.request('/api/auth/me', { headers: H })).json();
    expect(after.email).toBeNull();
  });
  it('phone OTP goes through a configured sender and validates the number', async () => {
    const send = vi.fn().mockResolvedValue(undefined);
    const app = createApp({ store: new Store(null), otp: { send } });
    expect((await app.request('/api/auth/otp/start', J({ channel: 'phone', to: '98123' }))).status).toBe(400);
    const r = await (await app.request('/api/auth/otp/start', J({ channel: 'phone', to: '+919812345678' }))).json();
    expect(r).toEqual({ sent: true });
    expect(send).toHaveBeenCalledWith('phone', '+919812345678', expect.stringMatching(/^\d{6}$/));
  });
  it('refuses to send codes when no provider is configured in production', async () => {
    const app = createApp({ store: new Store(null) });
    expect((await app.request('/api/auth/otp/start', J({ channel: 'email', to: 'b@example.com' }))).status).toBe(503);
  });
  it('locks the code after 5 wrong tries', async () => {
    const app = createApp({ store: new Store(null), devOtp: true });
    const { devCode } = await (await app.request('/api/auth/otp/start', J({ channel: 'email', to: 'c@example.com' }))).json();
    const bad = devCode === '123456' ? '654321' : '123456';
    for (let i = 0; i < 5; i++) await app.request('/api/auth/otp/verify', J({ channel: 'email', to: 'c@example.com', code: bad }));
    const r = await app.request('/api/auth/otp/verify', J({ channel: 'email', to: 'c@example.com', code: devCode }));
    expect((await r.json()).error).toBe('code_expired');
  });
});
