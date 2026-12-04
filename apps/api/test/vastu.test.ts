import { describe, expect, it, vi } from 'vitest';
import { createApp, LlmClient } from '../src/app';
import { Store } from '../src/store';

const J = (body: unknown) => ({ method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', 'x-user-id': 'v1' } });
const birth = { date: '1990-08-15', time: '14:30', latitude: 20.93, longitude: 77.75, timeZone: 'Asia/Kolkata', placeName: 'Amravati' };

describe('Vastu API', () => {
  it('analyzes typed rooms in Hindi', async () => {
    const app = createApp({ store: new Store(null) });
    const r = await app.request('/api/vastu/analyze', J({ lang: 'hi', input: { rooms: [{ id: 'k', type: 'kitchen', zone: 'NE' }], cuts: ['SW'] } }));
    expect(r.status).toBe(200);
    const j = await r.json();
    expect(j.report.doshas).toHaveLength(2);
    expect(j.report.doshas[0].title).toContain('रसोई');
  });
  it('analyzes a drawn plan and rejects bad sizes', async () => {
    const app = createApp({ store: new Store(null) });
    const cells = Array(9).fill('empty'); cells[8] = 'kitchen';
    const ok = await app.request('/api/vastu/analyze', J({ plan: { cols: 3, rows: 3, top: 'N', cells } }));
    expect((await ok.json()).input.rooms[0]).toMatchObject({ type: 'kitchen', zone: 'SE' });
    const bad = await app.request('/api/vastu/analyze', J({ plan: { cols: 3, rows: 3, top: 'N', cells: ['empty'] } }));
    expect(bad.status).toBe(400);
  });
  it('reads a floor plan image through the AI model and sanitizes the JSON', async () => {
    const create = vi.fn().mockResolvedValue({ content: [{ type: 'text', text: 'Here: {"rooms":[{"type":"toilet","zone":"NE"},{"type":"ufo","zone":"N"}],"cuts":[],"extensions":[],"confidence":"medium","notes":"ok"}' }] });
    const app = createApp({ store: new Store(null), llm: { messages: { create } } as LlmClient });
    const r = await app.request('/api/vastu/read-plan', J({ imageBase64: 'A'.repeat(200), mediaType: 'image/png', top: 'E' }));
    const j = await r.json();
    expect(j.input.rooms).toEqual([{ id: 'ai-0', type: 'toilet', zone: 'NE' }]);
    expect(j.report.doshas[0].severity).toBe('high');
    expect(JSON.stringify(create.mock.calls[0][0].messages)).toContain('TOP of the image is E');
  });
  it('returns 503 for image reading without an AI key', async () => {
    const app = createApp({ store: new Store(null) });
    const r = await app.request('/api/vastu/read-plan', J({ imageBase64: 'A'.repeat(200), mediaType: 'image/png' }));
    expect(r.status).toBe(503);
  });
  it('chat answers Vastu questions from the home data offline', async () => {
    const app = createApp({ store: new Store(null) });
    const r = await app.request('/api/ai/chat', J({ birth, mode: 'vedic', lang: 'hinglish', messages: [{ role: 'user', content: 'Mere ghar ka vastu kaisa hai?' }],
      vastu: { rooms: [{ id: 't', type: 'toilet', zone: 'C' }], cuts: [], extensions: [] } }));
    const j = await r.json();
    expect(j.reply).toContain('Vastu score');
    expect(j.reply).toContain('Brahmasthan');
  });
});
