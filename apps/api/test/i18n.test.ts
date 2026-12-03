import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createApp, LlmClient } from '../src/app';
import { Store } from '../src/store';
import { TranslationStore } from '../src/translations';

const J = (body: unknown) => ({ method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });
// Fake model: "translates" by upper-casing and prefixing, keeping placeholders
const fakeLlm = () => {
  const create = vi.fn(async (args: { messages: { content: unknown }[] }) => {
    const prompt = String(args.messages[0].content);
    const texts: string[] = JSON.parse(prompt.slice(prompt.lastIndexOf('Strings:\n') + 9));
    return { content: [{ type: 'text', text: JSON.stringify(texts.map((t) => `TA:${t}`)) }] };
  });
  return { llm: { messages: { create } } as unknown as LlmClient, create };
};

describe('translations', () => {
  it('translates on demand, caches, and stores packs on disk; reviewed packs win', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'i18n-')), rev = join(dir, 'reviewed');
    mkdirSync(rev); writeFileSync(join(rev, 'ta.json'), JSON.stringify({ Hello: 'வணக்கம்' }));
    const { llm, create } = fakeLlm();
    const app = createApp({ store: new Store(null), llm, translations: new TranslationStore(dir, rev) });
    const r = await (await app.request('/api/i18n/translate', J({ lang: 'ta', texts: ['Hello', 'Hi {name}', 'Today'] }))).json();
    expect(r.translations).toEqual({ Hello: 'வணக்கம்', 'Hi {name}': 'TA:Hi {name}', Today: 'TA:Today' });
    expect(create).toHaveBeenCalledTimes(1);
    await app.request('/api/i18n/translate', J({ lang: 'ta', texts: ['Today'] }));
    expect(create).toHaveBeenCalledTimes(1); // cached
    expect(JSON.parse(readFileSync(join(dir, 'ta.json'), 'utf8')).Today).toBe('TA:Today');
    const pack = await (await app.request('/api/i18n/ta')).json();
    expect(pack.reviewed).toBe(1);
    expect((await app.request('/api/i18n/xx')).status).toBe(404);
  });
  it('drops translations that lose a placeholder', async () => {
    const create = vi.fn().mockResolvedValue({ content: [{ type: 'text', text: '["Hola"]' }] });
    const app = createApp({ store: new Store(null), llm: { messages: { create } } as unknown as LlmClient });
    const r = await (await app.request('/api/i18n/translate', J({ lang: 'es', texts: ['Hi {name}'] }))).json();
    expect(r.translations).toEqual({});
    expect(r.missing).toEqual(['Hi {name}']);
  });
  it('the idle worker fills the catalog only when the server is idle', async () => {
    const { llm } = fakeLlm();
    const app = createApp({ store: new Store(null), llm, catalog: ['Today', 'Chart', 'Match'] });
    await app.request('/health');
    expect(await app.translator.tick(Date.now())).toBe('bn'); // health checks do not count as activity
    await app.request('/api/i18n/translate', J({ lang: 'es', texts: [] }));
    expect(await app.translator.tick(Date.now())).toBe('not_idle');
    expect(await app.translator.tick(Date.now() + 61_000)).toBe('mr');
    const st = await (await app.request('/api/i18n/status')).json();
    expect(st.languages.bn).toEqual({ done: 3, total: 3 });
  });
});
