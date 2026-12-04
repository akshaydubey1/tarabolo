import { describe, expect, it, vi } from 'vitest';
import { createApp, LlmClient } from '../src/app';
import { Store } from '../src/store';

const birth = { date: '1990-08-15', time: '14:30', latitude: 19.076, longitude: 72.8777, timeZone: 'Asia/Kolkata', placeName: 'Mumbai' };
const J = (body: unknown, h: Record<string, string> = {}) => ({ method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', 'x-user-id': 'u1', ...h } });

describe('API', () => {
  it('computes a chart with summary and daily reading', async () => {
    const app = createApp({ store: new Store(null) });
    const res = await app.request('/api/chart', J({ birth, mode: 'both' }));
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.summary).toContain('VEDIC');
    expect(j.reading.headline).toBeTruthy();
  });

  it('rejects bad input with 400', async () => {
    const app = createApp({ store: new Store(null) });
    const res = await app.request('/api/chart', J({ birth: { ...birth, latitude: 999 } }));
    expect(res.status).toBe(400);
  });

  it('AI chat uses the AI model when configured, enforces the free quota, then uses credits', async () => {
    const create = vi.fn().mockResolvedValue({ content: [{ type: 'text', text: 'Your Saturn says patience.' }] });
    const llm: LlmClient = { messages: { create } };
    const app = createApp({ store: new Store(null), llm });
    const ask = () => app.request('/api/ai/chat', J({ birth, mode: 'vedic', name: 'A', messages: [{ role: 'user', content: 'career?' }] }));
    for (let i = 0; i < 3; i++) {
      const r = await ask();
      expect(r.status).toBe(200);
      expect((await r.json()).source).toBe('ai');
    }
    expect(create.mock.calls[0][0].system).toContain('Never predict death');
    expect((await ask()).status).toBe(402);
    await app.request('/api/credits', J({ packId: 'ai_20' }));
    expect((await ask()).status).toBe(200);
  });

  it('falls back to offline reading when the AI call fails', async () => {
    const llm: LlmClient = { messages: { create: vi.fn().mockRejectedValue(new Error('network')) } };
    const app = createApp({ store: new Store(null), llm });
    const r = await app.request('/api/ai/chat', J({ birth, mode: 'western', messages: [{ role: 'user', content: 'love?' }] }));
    const j = await r.json();
    expect(j.source).toBe('offline');
    expect(j.reply).toContain('Venus');
  });

  it('wallet top-up, free first consult, then billed consult with commission', async () => {
    const store = new Store(null);
    const app = createApp({ store });
    const h = { 'x-region': 'IN' };
    // First consult is free (5 min) even with empty wallet
    let r = await app.request('/api/consult/start', J({ astrologerId: 'a1' }, h));
    expect(r.status).toBe(200);
    const s1 = (await r.json()).session;
    r = await app.request(`/api/consult/${s1.id}/end`, J({}, h));
    expect((await r.json()).bill.charged).toBe(0);
    // Second consult needs balance
    r = await app.request('/api/consult/start', J({ astrologerId: 'a1' }, h));
    expect(r.status).toBe(402);
    r = await app.request('/api/wallet/topup', J({ packId: 'w_25' }, h));
    expect((await r.json()).credited).toBe(550);
    r = await app.request('/api/consult/start', J({ astrologerId: 'a1' }, h));
    const s2 = (await r.json()).session;
    // Simulate 3.5 minutes elapsed
    store._session(s2.id)!.startedAt -= 210000;
    r = await app.request(`/api/consult/${s2.id}/message`, J({ text: 'Will I change jobs?' }, h));
    expect((await r.json()).session.messages.length).toBe(3);
    r = await app.request(`/api/consult/${s2.id}/end`, J({}, h));
    const j = await r.json();
    expect(j.bill.billableMinutes).toBe(4);
    expect(j.bill.charged).toBe(180);
    expect(j.bill.platformEarning).toBe(45);
    expect(j.user.wallet).toBe(370);
  });

  it('offline astrologer cannot be booked', async () => {
    const app = createApp({ store: new Store(null) });
    expect((await app.request('/api/consult/start', J({ astrologerId: 'a3' }))).status).toBe(409);
  });

  it('subscription grants premium entitlements', async () => {
    const app = createApp({ store: new Store(null) });
    await app.request('/api/subscribe', J({ planId: 'premium_year' }));
    const me = await (await app.request('/api/me', { headers: { 'x-user-id': 'u1' } })).json();
    expect(me.entitlements.premium).toBe(true);
    expect(me.aiRemainingToday).toBeNull();
  });

  it('matching returns guna + synastry', async () => {
    const app = createApp({ store: new Store(null) });
    const j = await (await app.request('/api/match', J({ a: birth, b: { ...birth, date: '1992-02-03', time: '07:15' } }))).json();
    expect(j.guna.kootas).toHaveLength(8);
    expect(typeof j.synastry.score).toBe('number');
  });
});

describe('place search API', () => {
  it('finds Amravati in Maharashtra and filters by state', async () => {
    const app = createApp({ store: new Store(null) });
    const a = await (await app.request('/api/geo?q=amravati', { headers: { 'x-region': 'IN' } })).json();
    expect(a[0].label).toBe('Amravati, Maharashtra, India');
    const r = await (await app.request('/api/geo?q=' + encodeURIComponent('Raipur, Rajasthan'))).json();
    expect(r[0].state).toBe('Rajasthan');
  });
});

describe('guidance + language', () => {
  it('returns a three-part roadmap and answers in Hindi offline', async () => {
    const app = createApp({ store: new Store(null) });
    const g = await (await app.request('/api/guidance', J({ birth, mode: 'vedic', lang: 'hi' }))).json();
    expect(g.ahead.length).toBeGreaterThanOrEqual(3);
    expect(g.text).toContain('आगे कैसे बढ़ें');
    const r = await (await app.request('/api/ai/chat', J({ birth, mode: 'vedic', lang: 'hi', messages: [{ role: 'user', content: 'मेरा भविष्य?' }] }))).json();
    expect(r.reply).toMatch(/[ऀ-ॿ]/);
  });
});
