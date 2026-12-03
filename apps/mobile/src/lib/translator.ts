// Translator for the AI-translated languages. Lookup order: reviewed pack (bundled) → server pack → device cache;
// anything missing is queued, translated in batches (server first, else Claude through the host page) and cached.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { extraLang, parseTranslation, placeholdersMatch, translationPrompt } from '@tarabolo/core';
import REVIEWED from '@/i18n/reviewed';
import { hostSample } from './ai';
import { remote } from './remote';
import type { Settings } from './types';

type Pack = Record<string, string>;
const packs = new Map<string, Pack>();
const outputs = new Map<string, Set<string>>(); // translated values, never re-sent for translation
const loaded = new Set<string>();
const tried = new Map<string, Set<string>>(); // asked once this session; not asked again
const high = new Map<string, Set<string>>(); // on-screen texts
const low = new Map<string, Set<string>>();  // catalog prefetch
const listeners = new Set<() => void>();
let version = 0;
let timer: ReturnType<typeof setTimeout> | null = null;
let running = false;
let settingsRef: Pick<Settings, 'apiUrl' | 'region'> = { apiUrl: '', region: 'US' };
let unavailableUntil = 0;
export type TxState = 'ok' | 'unavailable';
let state: TxState = 'ok';

const KEY = (code: string) => `tarabolo/i18n/${code}`;
const bump = () => { version++; listeners.forEach((l) => l()); };
const isText = (s: string) => /\p{L}{2,}/u.test(s) && s.length <= 2000;

export function configureTranslator(s: Pick<Settings, 'apiUrl' | 'region'>) { settingsRef = s; }
export function useTranslatorVersion() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => version, () => version);
}
export const translatorState = () => state;

function addAll(code: string, entries: Pack) {
  const p = packs.get(code) ?? {};
  const out = outputs.get(code) ?? new Set<string>();
  for (const [k, v] of Object.entries(entries)) { p[k] = v; out.add(v); }
  for (const [k, v] of Object.entries(REVIEWED[code] ?? {})) { p[k] = v; out.add(v); }
  packs.set(code, p); outputs.set(code, out);
}

/** Loads the device cache, the bundled reviewed pack and (when connected) the server's stored pack. */
export async function loadLanguage(code: string) {
  if (loaded.has(code) || !extraLang(code)) return;
  loaded.add(code);
  addAll(code, {});
  try { const raw = await AsyncStorage.getItem(KEY(code)); if (raw) addAll(code, JSON.parse(raw)); } catch { /* ignore */ }
  bump();
  if (settingsRef.apiUrl) {
    try { const r = await remote(settingsRef).get(`/api/i18n/${encodeURIComponent(code)}`); addAll(code, r.pack ?? {}); persist(code); bump(); } catch { /* offline */ }
  }
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
function persist(code: string) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { AsyncStorage.setItem(KEY(code), JSON.stringify(packs.get(code) ?? {})).catch(() => {}); }, 800);
}

/** Marks text the app already produced in the target language (e.g. a translated template with values filled in). */
export function markTranslated(code: string, text: string) {
  const out = outputs.get(code) ?? new Set<string>();
  if (out.size > 5000) out.clear();
  out.add(text); outputs.set(code, out);
}

/** Translation if known; otherwise queues it and returns undefined. */
export function lookup(code: string, text: string, priority: 'high' | 'low' = 'high'): string | undefined {
  const hit = packs.get(code)?.[text];
  if (hit !== undefined) return hit;
  if (!isText(text) || outputs.get(code)?.has(text) || tried.get(code)?.has(text)) return undefined;
  const q = priority === 'high' ? high : low;
  const set = q.get(code) ?? new Set<string>();
  if (!set.has(text)) { set.add(text); q.set(code, set); schedule(); }
  return undefined;
}

export function prefetch(code: string, texts: string[]) { for (const t of texts) lookup(code, t, 'low'); }
export function progress(code: string, catalog: string[]) {
  const p = packs.get(code) ?? {};
  return { done: catalog.filter((s) => p[s] !== undefined).length, total: catalog.length };
}

function schedule() {
  if (timer || running) return;
  timer = setTimeout(() => { timer = null; void flush(); }, 350);
}

async function translateRemote(code: string, texts: string[]): Promise<Pack | null> {
  if (settingsRef.apiUrl) {
    try { const r = await remote(settingsRef).post('/api/i18n/translate', { lang: code, texts }); return r.translations ?? {}; } catch { /* fall through */ }
  }
  const lang = extraLang(code);
  const sample = await hostSample();
  if (!sample || !lang) return null;
  const res = await sample(translationPrompt(lang, texts), { cache: true });
  const out = parseTranslation(res?.text ?? '', texts.length);
  if (!out) return {};
  const entries: Pack = {};
  texts.forEach((src, i) => { if (out[i]?.trim() && placeholdersMatch(src, out[i])) entries[src] = out[i]; });
  return entries;
}

async function flush() {
  if (Date.now() < unavailableUntil) { setTimeout(schedule, unavailableUntil - Date.now()); return; }
  running = true;
  try {
    for (;;) {
      const pick = (q: Map<string, Set<string>>) => { for (const [code, set] of q) if (set.size) return { code, set }; return null; };
      const next = pick(high) ?? pick(low);
      if (!next) break;
      const batch: string[] = [];
      for (const t of next.set) {
        next.set.delete(t); // always remove, so the loop ends even when everything is already known
        if (packs.get(next.code)?.[t] === undefined) batch.push(t);
        if (batch.length >= 40) break;
      }
      const tr = tried.get(next.code) ?? new Set<string>(); batch.forEach((t) => tr.add(t)); tried.set(next.code, tr);
      if (!batch.length) continue;
      const got = await translateRemote(next.code, batch).catch(() => null);
      if (got === null) {
        state = 'unavailable'; unavailableUntil = Date.now() + 60_000;
        batch.forEach((t) => { next.set.add(t); tr.delete(t); }); bump(); break;
      }
      state = 'ok';
      addAll(next.code, got); persist(next.code); bump();
    }
  } finally { running = false; }
}
