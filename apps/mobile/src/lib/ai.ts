// AI astrologer client. Order of preference:
// 1. Your Tara Bolo API (AI model via server key) when Settings.apiUrl is set.
// 2. Offline reading computed from the chart (always available).
import type { AstroMode, Dir8, NatalChart, VastuInput } from '@tarabolo/engine';
import { AboutForPrompt, ChatMessage, extraLang, fallbackAnswer } from '@tarabolo/core';
import { remote } from './remote';
import type { Settings } from './types';

export type AiSource = 'server' | 'offline';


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
  throw new Error('unavailable');
}
