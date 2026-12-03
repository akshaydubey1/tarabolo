import { describe, expect, it } from 'vitest';
import { computeChart } from '@tarabolo/engine';
import { matchReport } from '../src';

const A = computeChart({ date: '1990-08-15', time: '14:30', latitude: 20.93, longitude: 77.75, timeZone: 'Asia/Kolkata' });
const B = computeChart({ date: '1993-02-11', time: '07:20', latitude: 28.61, longitude: 77.21, timeZone: 'Asia/Kolkata' });

describe('match report', () => {
  it('gives a comparison, strengths, cautions with help, and never a negative headline', () => {
    for (const lang of ['en', 'hi', 'hinglish'] as const) {
      const r = matchReport(A, B, 'Akshay', 'Priya', 'both', lang);
      expect(r.comparison).toHaveLength(9);
      expect(r.kootas).toHaveLength(8);
      expect(r.best.length).toBeGreaterThanOrEqual(1);
      const all = [r.headline, r.summary, ...r.keepInMind, ...r.canHelp, ...r.best].join(' ').toLowerCase();
      for (const word of ['definitely', 'guarantee', 'will surely', 'not compatible', 'avoid this match', 'reject']) expect(all).not.toContain(word);
      r.kootas.filter((k) => k.level === 'care').forEach((k) => expect(k.help.length).toBeGreaterThan(0));
    }
  });
  it('keeps low scores constructive', () => {
    const same = matchReport(A, A, 'Akshay', 'Twin', 'vedic', 'en'); // same nakshatra → Nadi dosha
    const nadi = same.kootas.find((k) => k.name === 'Nadi')!;
    expect(nadi.level).toBe('care');
    expect(nadi.help.join(' ')).toMatch(/can|often|optional/);
    expect(same.note).toContain('no reading can guarantee');
  });
});
