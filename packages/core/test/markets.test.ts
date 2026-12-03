import { describe, expect, it } from 'vitest';
import { CALENDARS } from '@tarabolo/engine';
import { EXTRA_LANGS, MARKETS, marketFor, canSignUp, quickLanguages, DEFAULT_MONETIZATION } from '../src';

const langs = new Set(['en', 'hi', 'hinglish', ...EXTRA_LANGS.map((l) => l.code)]);
const cals = new Set<string>(CALENDARS.map((c) => c.id));

describe('markets', () => {
  it('every market uses real languages, calendars and price lists', () => {
    for (const m of MARKETS) {
      for (const l of m.languages) expect(langs.has(l), `${m.code} language ${l}`).toBe(true);
      for (const c of m.calendars) expect(cals.has(c), `${m.code} calendar ${c}`).toBe(true);
      expect(DEFAULT_MONETIZATION.plans[0].prices[m.priceRegion], `${m.code} prices`).toBeTruthy();
      expect(m.code).toMatch(/^[A-Z]{2}$/);
    }
  });
  it('falls back sensibly', () => {
    expect(marketFor('in').name).toBe('India');
    expect(marketFor('DE').dataRegion).toBe('eu');
    expect(marketFor('BR').currency).toBe('USD');
    expect(marketFor(undefined).code).toBe('XX');
  });
  it('gates sign-up by status', () => {
    expect(canSignUp(marketFor('IN'))).toBe(true);
    expect(canSignUp(marketFor('CN'), true)).toBe(false);
    expect(canSignUp(marketFor('KE'))).toBe(false);
    expect(canSignUp(marketFor('US'))).toBe(true);
    expect(canSignUp(marketFor('BR'))).toBe(false);
    expect(MARKETS.filter((m) => canSignUp(m)).map((m) => m.code).sort()).toEqual(['IN', 'US']);
  });
  it('quick switcher keeps three built-in languages', () => {
    expect(quickLanguages(marketFor('IN'))).toEqual(['en', 'hi', 'hinglish']);
    expect(quickLanguages(marketFor('TH'))).toHaveLength(3);
  });
});
