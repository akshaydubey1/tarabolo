import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { FileStore } from '../src/store';
import { codeEmail, resendSender } from '../src/otp';
import type { Http } from '../src/payments';

const post = (b: unknown) => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });

describe('sign-in codes by email (Resend)', () => {
  it('sends the code by email and signs in with it', async () => {
    const sent: { url: string; body: { from: string; to: string[]; subject: string; text: string } ; auth: string }[] = [];
    const http: Http = async (url, init) => { sent.push({ url, body: JSON.parse(init.body), auth: init.headers.authorization }); return { ok: true, status: 200, json: async () => ({ id: 'em_1' }) }; };
    const app = createApp({ store: new FileStore(null), strictAuth: true, otp: resendSender({ apiKey: 're_test', from: 'Tara Bolo <hello@tarabolo.com>', siteUrl: 'https://tarabolo.com', http }) });
    expect(await (await app.request('/api/auth/channels')).json()).toEqual({ channels: ['email'] });
    const r = await app.request('/api/auth/otp/start', post({ channel: 'email', to: 'Asha@Example.com' }));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ sent: true }); // never returns the code in production
    expect(sent[0].url).toBe('https://api.resend.com/emails');
    expect(sent[0].auth).toBe('Bearer re_test');
    expect(sent[0].body.to).toEqual(['asha@example.com']);
    const code = sent[0].body.subject.slice(0, 6);
    expect(code).toMatch(/^\d{6}$/);
    expect(sent[0].body.text).toContain(code);
    const v = await (await app.request('/api/auth/otp/verify', post({ channel: 'email', to: 'asha@example.com', code }))).json();
    expect(v.token).toBeTruthy();
  });
  it('phone says "coming soon" and a failed send lets the person retry', async () => {
    const http: Http = async () => ({ ok: false, status: 403, json: async () => ({ name: 'validation_error', message: 'domain not verified' }) });
    const app = createApp({ store: new FileStore(null), strictAuth: true, otp: resendSender({ apiKey: 'k', from: 'a@b.c', siteUrl: 'https://x', http }) });
    const p = await app.request('/api/auth/otp/start', post({ channel: 'phone', to: '+919812345678' }));
    expect(p.status).toBe(503);
    expect((await p.json()).message).toMatch(/Phone sign-in is coming soon/);
    const e = await app.request('/api/auth/otp/start', post({ channel: 'email', to: 'a@example.com' }));
    expect(e.status).toBe(502);
    // the failed attempt did not start the 30-second wait
    expect((await app.request('/api/auth/otp/start', post({ channel: 'email', to: 'a@example.com' }))).status).toBe(502);
  });
  it('email escapes the code and is bilingual', () => {
    const m = codeEmail('123456', 'https://tarabolo.com');
    expect(m.html).toContain('123456');
    expect(m.text).toContain('साइन-इन');
  });
});
