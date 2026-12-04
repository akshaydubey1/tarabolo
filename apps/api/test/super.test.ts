import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { FileStore } from '../src/store';

const post = (b: unknown, h: Record<string, string> = {}) => ({ method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) });
const mk = (code = '482913') => createApp({ store: new FileStore(null), strictAuth: true, superUsers: ['Tarabolo03@gmail.com'], superUserCode: code });

describe('owner / review account', () => {
  it('signs in with the stored code, no email needed, and gets Premium', async () => {
    const app = mk();
    expect(await (await app.request('/api/auth/channels')).json()).toEqual({ channels: ['email'] });
    const s = await app.request('/api/auth/otp/start', post({ channel: 'email', to: 'tarabolo03@gmail.com' }));
    expect(await s.json()).toEqual({ sent: true });
    const v = await (await app.request('/api/auth/otp/verify', post({ channel: 'email', to: 'TARABOLO03@gmail.com', code: '482913' }))).json();
    expect(v.token).toBeTruthy();
    const me = await (await app.request('/api/me', { headers: { authorization: `Bearer ${v.token}` } })).json();
    expect(new Date(me.user.premiumUntil).getFullYear()).toBeGreaterThan(new Date().getFullYear() + 40);
  });
  it('wrong code fails, 5 wrong tries end the attempt, others cannot use the code', async () => {
    const app = mk();
    await app.request('/api/auth/otp/start', post({ channel: 'email', to: 'tarabolo03@gmail.com' }));
    for (let i = 0; i < 5; i++) expect((await app.request('/api/auth/otp/verify', post({ channel: 'email', to: 'tarabolo03@gmail.com', code: '000000' }))).status).toBe(400);
    expect((await app.request('/api/auth/otp/verify', post({ channel: 'email', to: 'tarabolo03@gmail.com', code: '482913' }))).status).toBe(400);
    // a different email gets no special treatment (no email provider here → unavailable)
    expect((await app.request('/api/auth/otp/start', post({ channel: 'email', to: 'someone@gmail.com' }))).status).toBe(503);
  });
  it('is off when the code is missing or not 6 digits', async () => {
    for (const code of ['', '12345', 'abcdef']) {
      const app = mk(code);
      expect(await (await app.request('/api/auth/channels')).json()).toEqual({ channels: [] });
      expect((await app.request('/api/auth/otp/start', post({ channel: 'email', to: 'tarabolo03@gmail.com' }))).status).toBe(503);
    }
  });
});
