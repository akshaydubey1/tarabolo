import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { FileStore } from '../src/store';

const req = (app: ReturnType<typeof createApp>, host: string, path = '/', method = 'GET', fwd?: string) =>
  app.request(path, { method, redirect: 'manual', headers: { host, ...(fwd ? { 'x-forwarded-host': fwd } : {}) } });

describe('one public address', () => {
  const app = createApp({ store: new FileStore(null), canonicalHost: 'tarabolo.com' });
  it('moves page visits on default addresses to tarabolo.com, keeping the path', async () => {
    for (const h of ['tarabolo-prod.web.app', 'tarabolo-prod.firebaseapp.com', 'tarabolo-abc-uk.a.run.app']) {
      const r = await req(app, h, '/app/settings?x=1');
      expect(r.status).toBe(301);
      expect(r.headers.get('location')).toBe('https://tarabolo.com/app/settings?x=1');
    }
    // Firebase forwards the original host in x-forwarded-host while Host is the run.app address
    const r = await req(app, 'tarabolo-abc.a.run.app', '/privacy', 'GET', 'tarabolo.com');
    expect(r.status).not.toBe(301);
  });
  it('never moves API calls, webhooks, health checks or the real domain', async () => {
    expect((await req(app, 'tarabolo-prod.web.app', '/health')).status).toBe(200);
    expect((await req(app, 'tarabolo-prod.web.app', '/api/config')).status).toBe(200);
    expect((await req(app, 'tarabolo-prod.web.app', '/api/pay/stripe/webhook', 'POST')).status).not.toBe(301);
    expect((await req(app, 'tarabolo.com', '/health')).status).toBe(200);
  });
  it('is off unless configured', async () => {
    const off = createApp({ store: new FileStore(null) });
    expect((await req(off, 'tarabolo-prod.web.app', '/health')).status).toBe(200);
  });
});
