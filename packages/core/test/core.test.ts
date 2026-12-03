import { describe, expect, it } from 'vitest';
import { computeChart } from '@tarabolo/engine';
import {
  DEFAULT_MONETIZATION, affordableMinutes, billSession, buildSystemPrompt, enabledPlans, entitlementsFor,
  fallbackAnswer, formatPrice,
} from '../src';

const chart = computeChart({ date: '1990-08-15', time: '14:30', latitude: 19.076, longitude: 72.8777, timeZone: 'Asia/Kolkata', placeName: 'Mumbai' });

describe('billing', () => {
  it('rounds up started minutes and splits commission', () => {
    const b = billSession({ ratePerMinute: 40, seconds: 61, commissionPct: 25 });
    expect(b.billableMinutes).toBe(2);
    expect(b.charged).toBe(80);
    expect(b.platformEarning).toBe(20);
    expect(b.astrologerEarning).toBe(60);
  });
  it('applies free minutes then member discount', () => {
    const b = billSession({ ratePerMinute: 10, seconds: 600, freeMinutes: 5, discountPct: 10, commissionPct: 25 });
    expect(b.freeMinutesUsed).toBe(5);
    expect(b.gross).toBe(50);
    expect(b.charged).toBe(45);
  });
  it('refunds sessions the platform dropped early', () => {
    expect(billSession({ ratePerMinute: 10, seconds: 90, commissionPct: 25, droppedByPlatform: true, refundIfDroppedWithinSec: 120 }).refunded).toBe(true);
  });
  it('affordable minutes', () => {
    expect(affordableMinutes(100, 20)).toBe(5);
    expect(affordableMinutes(100, 20, 10)).toBe(5);
    expect(affordableMinutes(90, 20, 10)).toBe(5);
  });
});

describe('monetization config', () => {
  it('lifetime plan hidden unless enabled', () => {
    expect(enabledPlans(DEFAULT_MONETIZATION).some((p) => p.interval === 'lifetime')).toBe(false);
    const cfg = { ...DEFAULT_MONETIZATION, models: { ...DEFAULT_MONETIZATION.models, lifetime: true } };
    expect(enabledPlans(cfg).some((p) => p.interval === 'lifetime')).toBe(true);
  });
  it('subscription off hides all plans', () => {
    const cfg = { ...DEFAULT_MONETIZATION, models: { ...DEFAULT_MONETIZATION.models, subscription: false } };
    expect(enabledPlans(cfg)).toHaveLength(0);
  });
  it('entitlements differ for premium', () => {
    expect(entitlementsFor(DEFAULT_MONETIZATION, false).aiQuestionsPerDay).toBe(3);
    expect(entitlementsFor(DEFAULT_MONETIZATION, true).aiQuestionsPerDay).toBe(Infinity);
  });
  it('formats INR with Indian grouping', () => {
    expect(formatPrice({ amount: 1499, currency: 'INR' })).toBe('₹1,499');
    expect(formatPrice({ amount: 7.99, currency: 'USD' })).toBe('$7.99');
  });
});

describe('AI', () => {
  it('system prompt carries chart facts and safety rules', () => {
    const p = buildSystemPrompt(chart, 'both', 'Akshay');
    expect(p).toContain('Nakshatra');
    expect(p).toContain('Never predict death');
  });
  it('fallback answers by topic in each mode', () => {
    for (const mode of ['western', 'vedic', 'both'] as const) {
      for (const q of ['How is my career?', 'When will I get married?', 'Money?', 'What about today?', 'Tell me about me', 'hello']) {
        const a = fallbackAnswer(q, chart, mode, new Date('2026-12-02T12:00:00Z'));
        expect(a.length).toBeGreaterThan(40);
        expect(a).not.toContain('undefined');
      }
    }
  });
});

describe('languages', () => {
  const DEVANAGARI = /[ऀ-ॿ]/;
  const at = new Date('2026-12-02T12:00:00Z');
  const qs = ['career?', 'मेरी शादी कब होगी?', 'paisa kaisa rahega', 'aaj ka din', 'mera swabhav', 'hello'];
  it('Hindi answers are in Devanagari, Hinglish answers never are', () => {
    for (const mode of ['western', 'vedic', 'both'] as const) {
      for (const q of qs) {
        const hi = fallbackAnswer(q, chart, mode, at, 'hi');
        const hl = fallbackAnswer(q, chart, mode, at, 'hinglish');
        expect(hi).toMatch(DEVANAGARI);
        expect(hl).not.toMatch(DEVANAGARI);
        for (const a of [hi, hl]) {
          expect(a).not.toMatch(/undefined|\{\w+\}/);
          expect(a.length).toBeGreaterThan(40);
        }
      }
    }
  });
  it('understands questions typed in Hindi and Hinglish', async () => {
    const { topicOf } = await import('../src/ai');
    expect(topicOf('मेरी नौकरी कैसी रहेगी')).toBe('career');
    expect(topicOf('shaadi kab hogi')).toBe('love');
    expect(topicOf('मेरा स्वास्थ्य')).toBe('health');
    expect(topicOf('aaj kya karun')).toBe('today');
  });
  it('system prompt carries the language rule', () => {
    expect(buildSystemPrompt(chart, 'vedic', 'A', at, 'hi')).toContain('Devanagari');
    expect(buildSystemPrompt(chart, 'vedic', 'A', at, 'hinglish')).toContain('Roman');
  });
});

describe('life guidance (future / now / how to proceed)', () => {
  const at = new Date('2026-12-02T12:00:00Z');
  it('answers future questions with three sections and real dates, in every language', async () => {
    const { buildGuidance, GUIDANCE_HEADINGS } = await import('../src/guidance');
    for (const lang of ['en', 'hi', 'hinglish'] as const) {
      for (const q of ['What does my future look like?', 'मुझे अभी क्या करना चाहिए?', 'aage kaise badhun, kya karun']) {
        const a = fallbackAnswer(q, chart, 'both', at, lang);
        const h = GUIDANCE_HEADINGS[lang];
        expect(a).toContain(h.ahead);
        expect(a).toContain(h.now);
        expect(a).toContain(h.steps);
        expect(a).toMatch(/20\d\d/);
        expect(a).not.toMatch(/undefined|\{\w+\}/);
      }
      const g = buildGuidance(chart, 'vedic', at, lang);
      expect(g.ahead.length).toBeGreaterThanOrEqual(3);
      expect(g.steps.length).toBeGreaterThanOrEqual(3);
    }
  });
  it('system prompt includes the computed forecast and the three-part format', () => {
    const p = buildSystemPrompt(chart, 'both', 'A', at, 'en');
    expect(p).toContain('FORECAST');
    expect(p).toContain('What lies ahead');
    expect(p).toMatch(/Saturn in \w+ 20\d\d-\d\d-\d\d/);
  });
});
