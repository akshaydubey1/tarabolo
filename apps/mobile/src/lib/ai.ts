// AI astrologer client. Order of preference:
// 1. Your Tara Bolo API (Claude via server key) when Settings.apiUrl is set.
// 2. Claude through the host page, when the web build runs as a published Claude artifact.
// 3. Offline reading computed from the chart (always available).
import { Platform } from 'react-native';
import { floorPlanPrompt, sanitizeVastuInput } from '@tarabolo/engine';
import type { AstroMode, Dir8, NatalChart, VastuInput } from '@tarabolo/engine';
import { AboutForPrompt, ChatMessage, buildSystemPrompt, extraLang, fallbackAnswer } from '@tarabolo/core';
import { remote } from './remote';
import type { Settings } from './types';

export type AiSource = 'server' | 'claude' | 'offline';

type SampleFn = (((input: ChatMessage[] | string, opts?: Record<string, unknown>) => Promise<{ text: string }>) & { limits?: () => Promise<{ images?: boolean }> }) | null;
let samplePromise: Promise<SampleFn> | null = null;

export function hostSample(): Promise<SampleFn> {
  if (Platform.OS !== 'web') return Promise.resolve(null);
  const host = (globalThis as unknown as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;
  if (!host?.use) return Promise.resolve(null);
  if (!samplePromise) {
    samplePromise = Promise.race([
      host.use('sample').then((s) => (s as SampleFn) ?? null).catch(() => null),
      new Promise<SampleFn>((r) => setTimeout(() => r(null), 10000)),
    ]);
  }
  return samplePromise;
}

export async function askAstrologer(args: {
  messages: ChatMessage[];
  chart: NatalChart;
  mode: AstroMode;
  name: string;
  settings: Settings;
  vastu?: VastuInput | null;
  about?: AboutForPrompt | null;
  onText?: (text: string) => void;
}): Promise<{ reply: string; source: AiSource }> {
  const { messages, chart, mode, name, settings, vastu = null, about = null } = args;
  const replyIn = extraLang(settings.extraLang)?.name ?? null;
  const convo = messages.slice(messages.findIndex((m) => m.role === 'user'));
  const lastUser = [...convo].reverse().find((m) => m.role === 'user')?.content ?? '';

  if (settings.apiUrl) {
    try {
      const res = await remote(settings).post('/api/ai/chat', { birth: chart.input, mode, name, lang: settings.language, messages: convo.slice(-20), vastu, replyIn, about });
      return { reply: res.reply, source: res.source === 'ai' ? 'server' : 'offline' };
    } catch (e) {
      const err = e as Error & { code?: string };
      if (err.code === 'quota_exceeded') throw e;
      // network or server issue: fall through
    }
  }

  const sample = await hostSample();
  if (sample) {
    try {
      const system = buildSystemPrompt(chart, mode, name, new Date(), replyIn ? 'en' : settings.language, vastu, replyIn, about);
      const input: ChatMessage[] = convo.slice(-16).map((m, i) =>
        i === 0 ? { role: 'user', content: `${system}\n\n---\nUser's message:\n${m.content}` } : m,
      );
      const res = await sample(input, {
        cache: false,
        onText: ({ text }: { text: string }) => args.onText?.(text),
      });
      if (res?.text?.trim()) return { reply: res.text.trim(), source: 'claude' };
    } catch {
      // not granted / rate limited → offline
    }
  }

  return { reply: fallbackAnswer(lastUser, chart, mode, new Date(), replyIn ? 'en' : settings.language, vastu), source: 'offline' };
}

/** Reads a floor-plan image into rooms and zones. Throws Error('unavailable') when no AI can see images here. */
export async function readFloorPlan(img: { base64: string; mediaType: string; blob: Blob | null }, top: Dir8, settings: Settings):
  Promise<{ input: VastuInput; confidence: string; notes: string; source: AiSource }> {
  if (settings.apiUrl) {
    try {
      const r = await remote(settings).post('/api/vastu/read-plan', { imageBase64: img.base64, mediaType: img.mediaType, top, lang: settings.language });
      return { input: r.input, confidence: r.confidence, notes: r.notes, source: 'server' };
    } catch { /* fall through */ }
  }
  const sample = await hostSample();
  if (sample && img.blob) {
    const lim = await sample.limits?.().catch(() => null);
    if (lim?.images) {
      const res = await sample(floorPlanPrompt(top), { images: [img.blob], cache: false, modelTier: 'complex' });
      const m = res?.text?.match(/\{[\s\S]*\}/);
      let parsed: Record<string, unknown> = {};
      try { parsed = m ? JSON.parse(m[0]) : {}; } catch { /* ignore */ }
      return { input: sanitizeVastuInput(parsed), confidence: String(parsed.confidence ?? 'low'), notes: typeof parsed.notes === 'string' ? parsed.notes : '', source: 'claude' };
    }
  }
  throw new Error('unavailable');
}
