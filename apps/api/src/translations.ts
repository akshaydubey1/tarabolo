// Translation packs for the AI-translated languages. Each pack maps an English source string to its translation.
// Stored as data/i18n/<code>.json. Files in i18n-reviewed/<code>.json are human-reviewed and always win.
// The worker fills packs from the app's English string catalog whenever the server has been idle.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EXTRA_LANGS, ExtraLang, parseTranslation, placeholdersMatch, translationPrompt } from '@tarabolo/core';
import type { LlmClient } from './app';
import { AI_MODEL } from '@tarabolo/core';

export type Pack = Record<string, string>;

export class TranslationStore {
  private packs = new Map<string, Pack>();
  private reviewed = new Map<string, Pack>();
  /** `shared`: the data store, so every server instance sees packs any instance has translated. */
  constructor(private dir: string | null, private reviewedDir: string | null = null,
    private shared: { loadPacks(): Promise<Record<string, Pack>>; mergePack(code: string, e: Pack): Promise<void> } | null = null) {}
  /** Pull packs other instances have stored. Call at start-up and every few minutes. */
  async refresh() {
    if (!this.shared) return;
    for (const [code, p] of Object.entries(await this.shared.loadPacks())) Object.assign(this.load(code), p);
  }
  private file(code: string) { return this.dir ? join(this.dir, `${code}.json`) : null; }
  private load(code: string): Pack {
    const cached = this.packs.get(code);
    if (cached) return cached;
    let p: Pack = {};
    {
      const f = this.file(code);
      if (f && existsSync(f)) { try { p = JSON.parse(readFileSync(f, 'utf8')) as Pack; } catch { p = {}; } }
      this.packs.set(code, p);
      const rf = this.reviewedDir ? join(this.reviewedDir, `${code}.json`) : null;
      if (rf && existsSync(rf)) { try { this.reviewed.set(code, JSON.parse(readFileSync(rf, 'utf8'))); } catch { /* ignore */ } }
    }
    return p;
  }
  /** Reviewed text first, then AI text. */
  get(code: string, text: string): string | undefined { const p = this.load(code); return this.reviewed.get(code)?.[text] ?? p[text]; }
  pack(code: string): { pack: Pack; reviewed: number } {
    const p = this.load(code), r = this.reviewed.get(code) ?? {};
    return { pack: { ...p, ...r }, reviewed: Object.keys(r).length };
  }
  put(code: string, entries: Pack) {
    const p = this.load(code);
    Object.assign(p, entries);
    const f = this.file(code);
    if (f) { mkdirSync(this.dir!, { recursive: true }); writeFileSync(f, JSON.stringify(p)); }
    this.shared?.mergePack(code, entries).catch((e) => console.warn('pack save failed', (e as Error).message));
  }
  missing(code: string, catalog: string[]): string[] { return catalog.filter((s) => this.get(code, s) === undefined); }
}

/** Translates `texts` with the model and stores them. Returns what was translated. */
export async function translateBatch(llm: LlmClient, store: TranslationStore, lang: ExtraLang, texts: string[]): Promise<Pack> {
  if (!texts.length) return {};
  const res = await llm.messages.create({
    model: AI_MODEL, max_tokens: 4000, system: 'You are a professional app localizer. Reply with a JSON array only.',
    messages: [{ role: 'user', content: translationPrompt(lang, texts) }],
  });
  const reply = res.content.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('');
  const out = parseTranslation(reply, texts.length);
  if (!out) return {};
  const entries: Pack = {};
  texts.forEach((src, i) => { if (out[i].trim() && placeholdersMatch(src, out[i])) entries[src] = out[i]; });
  store.put(lang.code, entries);
  return entries;
}

/** Background translator: when the server has been idle for `idleMs`, translates the next chunk of the catalog. */
export function createTranslationWorker(opts: { llm: LlmClient | null; store: TranslationStore; catalog: string[]; idleMs?: number; chunk?: number; lastActivity: () => number }) {
  const { llm, store, catalog } = opts;
  const idleMs = opts.idleMs ?? 60_000, chunk = opts.chunk ?? 40;
  let busy = false;
  async function tick(now = Date.now()): Promise<'busy' | 'not_idle' | 'no_ai' | 'done' | string> {
    if (!llm) return 'no_ai';
    if (busy) return 'busy';
    if (now - opts.lastActivity() < idleMs) return 'not_idle';
    const lang = EXTRA_LANGS.find((l) => store.missing(l.code, catalog).length > 0);
    if (!lang) return 'done';
    busy = true;
    try { await translateBatch(llm, store, lang, store.missing(lang.code, catalog).slice(0, chunk)); return lang.code; }
    catch { return 'error'; }
    finally { busy = false; }
  }
  const status = () => Object.fromEntries(EXTRA_LANGS.map((l) => [l.code, { done: catalog.length - store.missing(l.code, catalog).length, total: catalog.length }]));
  return { tick, status };
}
