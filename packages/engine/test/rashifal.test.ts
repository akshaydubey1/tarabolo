import { describe, expect, it } from 'vitest';
import { rashiReading } from '../src';

describe('rashifal (daily horoscope by Moon sign)', () => {
  const at = new Date('2026-12-07T04:00:00Z');
  it('gives a reading for all 12 rashis in each language', () => {
    for (const lang of ['en', 'hi', 'hinglish'] as const) {
      for (let r = 0; r < 12; r++) {
        const x = rashiReading(r, at, lang);
        expect(x.text.length).toBeGreaterThan(60);
        for (const k of ['love', 'career', 'health', 'money'] as const) {
          expect(x.scores[k]).toBeGreaterThanOrEqual(1);
          expect(x.scores[k]).toBeLessThanOrEqual(5);
          expect(x.words[k]).toBeTruthy();
        }
      }
    }
  });
  it('is stable within a day and differs between rashis', () => {
    expect(rashiReading(3, at).text).toBe(rashiReading(3, new Date('2026-12-07T09:00:00Z')).text);
    const texts = new Set(Array.from({ length: 12 }, (_, r) => rashiReading(r, at).text));
    expect(texts.size).toBeGreaterThan(6);
  });
  it('flags Sade Sati for the three rashis around Saturn', () => {
    expect(Array.from({ length: 12 }, (_, r) => rashiReading(r, at).sadeSati).filter(Boolean)).toHaveLength(3);
  });
});
