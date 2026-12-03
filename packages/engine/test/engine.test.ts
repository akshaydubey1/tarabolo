import { describe, expect, it } from 'vitest';
import * as Astronomy from 'astronomy-engine';
import {
  ayanamsa, birthToUtc, computeAngles, computeChart, computePanchang, dailyReading, gunaMilan,
  houseCusps, moonPhase, nakshatraOf, personFromChart, synastry, tropicalLongitude, zoneOffsetMinutes,
  norm360, obliquity, searchCities, chartSummary, navamsaSign, computeForecast, forecastSummary,
} from '../src';

const RAD = Math.PI / 180;

describe('planet positions vs Meeus reference values', () => {
  it('Sun, 1992-10-13 0h TD = 199.906° (Meeus ex. 25.b)', () => {
    const d = new Date(Date.UTC(1992, 9, 13, 0, 0, 0) - 59000); // TD → UT
    expect(tropicalLongitude('Sun', d)).toBeCloseTo(199.906, 2);
  });
  it('Moon, 1992-04-12 0h TD = 133.163° (Meeus ex. 47.a)', () => {
    const d = new Date(Date.UTC(1992, 3, 12, 0, 0, 0) - 59000);
    expect(Math.abs(tropicalLongitude('Moon', d) - 133.1627)).toBeLessThan(0.02);
  });
  it('Sun at J2000 noon ≈ 280.37° apparent', () => {
    expect(Math.abs(tropicalLongitude('Sun', new Date('2000-01-01T12:00:00Z')) - 280.37)).toBeLessThan(0.05);
  });
});

describe('ascendant and midheaven', () => {
  const cases = [
    { date: '1990-08-15T09:00:00Z', lat: 19.076, lon: 72.8777 },
    { date: '1985-03-02T16:45:00Z', lat: 32.7767, lon: -96.797 },
    { date: '2001-12-21T03:10:00Z', lat: -33.8688, lon: 151.2093 },
    { date: '1975-06-30T22:00:00Z', lat: 51.5074, lon: -0.1278 },
  ];
  for (const c of cases) {
    it(`ascendant sits on the eastern horizon (${c.date})`, () => {
      const date = new Date(c.date);
      const a = computeAngles(date, c.lat, c.lon);
      const eps = obliquity(date) * RAD;
      const lam = a.ascendant * RAD;
      const ra = norm360(Math.atan2(Math.sin(lam) * Math.cos(eps), Math.cos(lam)) / RAD);
      const dec = Math.asin(Math.sin(eps) * Math.sin(lam)) / RAD;
      const hor = Astronomy.Horizon(date, new Astronomy.Observer(c.lat, c.lon, 0), ra / 15, dec, undefined);
      expect(Math.abs(hor.altitude)).toBeLessThan(0.05);
      expect(hor.azimuth).toBeGreaterThan(0);
      expect(hor.azimuth).toBeLessThan(180);
    });
  }
  it('Placidus: 1st cusp = Asc, 10th = MC, cusps increase around the zodiac', () => {
    const date = new Date('1990-08-15T09:00:00Z');
    const a = computeAngles(date, 19.076, 72.8777);
    const cusps = houseCusps('placidus', a, 19.076);
    expect(cusps[0]).toBeCloseTo(a.ascendant, 6);
    expect(cusps[9]).toBeCloseTo(a.midheaven, 6);
    let total = 0;
    for (let i = 0; i < 12; i++) {
      const span = norm360(cusps[(i + 1) % 12] - cusps[i]);
      expect(span).toBeGreaterThan(5);
      expect(span).toBeLessThan(60);
      total += span;
    }
    expect(total).toBeCloseTo(360, 6);
  });
  it('falls back to Porphyry inside the polar circle', () => {
    const date = new Date('2000-06-21T12:00:00Z');
    const a = computeAngles(date, 75, 20);
    const cusps = houseCusps('placidus', a, 75);
    expect(cusps).toHaveLength(12);
    expect(cusps.every((c) => Number.isFinite(c))).toBe(true);
  });
});

describe('time zones', () => {
  it('IST birth converts to UTC', () => {
    expect(birthToUtc({ date: '1990-08-15', time: '14:30', latitude: 19, longitude: 72, timeZone: 'Asia/Kolkata' }).toISOString())
      .toBe('1990-08-15T09:00:00.000Z');
  });
  it('handles US daylight saving time', () => {
    expect(zoneOffsetMinutes('America/Chicago', new Date('2024-07-01T12:00:00Z'))).toBe(-300);
    expect(zoneOffsetMinutes('America/Chicago', new Date('2024-01-01T12:00:00Z'))).toBe(-360);
  });
  it('explicit offset overrides zone', () => {
    expect(birthToUtc({ date: '2000-01-01', time: '05:30', latitude: 0, longitude: 0, utcOffsetMinutes: 330 }).toISOString())
      .toBe('2000-01-01T00:00:00.000Z');
  });
});

describe('Vedic', () => {
  it('Lahiri ayanamsa matches published values', () => {
    expect(ayanamsa(new Date('2000-01-01T12:00:00Z'))).toBeCloseTo(23.853, 2);
    expect(Math.abs(ayanamsa(new Date('2024-01-01T00:00:00Z')) - 24.19)).toBeLessThan(0.02);
  });
  it('nakshatra boundaries and padas', () => {
    expect(nakshatraOf(0.1).info.name).toBe('Ashwini');
    expect(nakshatraOf(0.1).pada).toBe(1);
    expect(nakshatraOf(13.4).info.name).toBe('Bharani');
    expect(nakshatraOf(359.9).info.name).toBe('Revati');
    expect(nakshatraOf(359.9).pada).toBe(4);
  });
  it('navamsa of 0° Aries is Aries, of 0° Taurus is Capricorn', () => {
    expect(navamsaSign(1)).toBe(0);
    expect(navamsaSign(31)).toBe(9);
    expect(navamsaSign(61)).toBe(6);
  });
  it('Vimshottari dasha starts from the Moon nakshatra lord and is contiguous', () => {
    const c = computeChart({ date: '1990-08-15', time: '14:30', latitude: 19.076, longitude: 72.8777, timeZone: 'Asia/Kolkata' });
    expect(c.vedic.dashas[0].lord).toBe(c.vedic.nakshatra.info.lord);
    for (let i = 1; i < c.vedic.dashas.length; i++) {
      expect(Math.abs(c.vedic.dashas[i].start.getTime() - c.vedic.dashas[i - 1].end.getTime())).toBeLessThan(1000);
    }
    const subTotal = c.vedic.dashas[1].sub!.reduce((s, p) => s + p.years, 0);
    expect(subTotal).toBeCloseTo(c.vedic.dashas[1].years, 6);
  });
  it('sidereal = tropical − ayanamsa for every planet', () => {
    const c = computeChart({ date: '1995-01-10', time: '06:00', latitude: 28.61, longitude: 77.2, timeZone: 'Asia/Kolkata' });
    for (const vp of c.vedic.planets) {
      const wp = c.western.planets.find((p) => p.id === vp.id);
      if (wp) expect(norm360(wp.longitude - c.ayanamsa)).toBeCloseTo(vp.longitude, 6);
    }
  });
});

describe('Panchang and Moon', () => {
  it('Moon is full near 2025-01-13 22:27 UTC', () => {
    const p = moonPhase(new Date('2025-01-13T22:27:00Z'));
    expect(Math.abs(p.angle - 180)).toBeLessThan(0.5);
    expect(p.name).toBe('Full Moon');
  });
  it('tithi is Purnima (15) at sunrise in Delhi on the full-moon day 2025-01-13', () => {
    const p = computePanchang(new Date('2025-01-13T06:00:00Z'), 28.6139, 77.209, 330);
    expect(p.tithi.paksha).toBe('Shukla');
    expect(p.tithi.index).toBe(15);
    expect(p.tithi.name).toBe('Purnima');
    expect(p.sunrise).not.toBeNull();
    expect(p.rahuKaal).not.toBeNull();
    expect(p.vara.english).toBe('Monday');
  });
  it('tithi end time comes after sunrise and within 30 hours', () => {
    const p = computePanchang(new Date('2026-12-02T06:00:00Z'), 21.25, 81.63, 330);
    expect(p.tithi.endsAt).not.toBeNull();
    const dt = p.tithi.endsAt!.getTime() - p.sunrise!.getTime();
    expect(dt).toBeGreaterThan(0);
    expect(dt).toBeLessThan(30 * 3600000);
  });
});

describe('compatibility', () => {
  const a = computeChart({ date: '1990-08-15', time: '14:30', latitude: 19.076, longitude: 72.8777, timeZone: 'Asia/Kolkata' });
  const b = computeChart({ date: '1992-02-03', time: '07:15', latitude: 28.6139, longitude: 77.209, timeZone: 'Asia/Kolkata' });
  it('self-match scores 28 (only Nadi fails)', () => {
    const r = gunaMilan(personFromChart(a), personFromChart(a));
    expect(r.total).toBe(28);
    expect(r.kootas.find((k) => k.name === 'Nadi')!.score).toBe(0);
  });
  it('Guna Milan is within 0–36 with 8 kootas', () => {
    const r = gunaMilan(personFromChart(a), personFromChart(b));
    expect(r.kootas).toHaveLength(8);
    expect(r.total).toBeGreaterThanOrEqual(0);
    expect(r.total).toBeLessThanOrEqual(36);
    for (const k of r.kootas) expect(k.score).toBeLessThanOrEqual(k.max);
  });
  it('synastry returns a bounded score', () => {
    const s = synastry(a, b);
    expect(s.score).toBeGreaterThanOrEqual(5);
    expect(s.score).toBeLessThanOrEqual(98);
  });
});

describe('daily reading + summary', () => {
  const c = computeChart({ date: '1990-08-15', time: '14:30', latitude: 19.076, longitude: 72.8777, timeZone: 'Asia/Kolkata', placeName: 'Mumbai' });
  it('is deterministic per day and mode', () => {
    const at = new Date('2026-12-02T12:00:00Z');
    expect(dailyReading(c, 'both', at)).toEqual(dailyReading(c, 'both', at));
    expect(dailyReading(c, 'vedic', at).vedic).toBeDefined();
    expect(dailyReading(c, 'western', at).vedic).toBeUndefined();
  });
  it('chart summary mentions both systems', () => {
    const s = chartSummary(c, 'both');
    expect(s).toContain('WESTERN');
    expect(s).toContain('VEDIC');
  });
  it('unknown birth time omits houses and lagna', () => {
    const u = computeChart({ date: '1990-08-15', time: '00:00', timeKnown: false, latitude: 19, longitude: 72, timeZone: 'Asia/Kolkata' });
    expect(u.western.ascendant).toBeNull();
    expect(u.vedic.lagna).toBeNull();
    expect(u.western.planets[0].house).toBeNull();
  });
  it('city search finds Raipur and Dallas', () => {
    expect(searchCities('raip')[0].name).toBe('Raipur');
    expect(searchCities('dal')[0].name).toBe('Dallas');
  });
});

describe('daily reading in three languages', () => {
  const c = computeChart({ date: '1990-08-15', time: '14:30', latitude: 20.93, longitude: 77.75, timeZone: 'Asia/Kolkata' });
  const at = new Date('2026-12-02T12:00:00Z');
  it('Hindi uses Devanagari, Hinglish stays in Roman script, nothing blank', () => {
    for (const mode of ['western', 'vedic', 'both'] as const) {
      const hi = dailyReading(c, mode, at, 'hi');
      const hl = dailyReading(c, mode, at, 'hinglish');
      expect(hi.headline + hi.summary + hi.doThis).toMatch(/[ऀ-ॿ]/);
      expect(hl.headline + hl.summary + hl.doThis + hl.luckyColor).not.toMatch(/[ऀ-ॿ]/);
      for (const r of [hi, hl]) expect(JSON.stringify(r)).not.toMatch(/undefined/);
    }
  });
  it('scores do not depend on language', () => {
    expect(dailyReading(c, 'both', at, 'hi').scores).toEqual(dailyReading(c, 'both', at, 'en').scores);
  });
});

describe('forecast timeline', () => {
  const c = computeChart({ date: '1990-08-15', time: '14:30', latitude: 20.93, longitude: 77.75, timeZone: 'Asia/Kolkata' });
  const from = new Date('2026-12-02T12:00:00Z');
  const f = computeForecast(c, from, 3);
  it('knows the running dasha chain', () => {
    expect(f.maha!.lord).toBe(c.vedic.currentDasha.maha!.lord);
    expect(f.antar!.lord).toBe(c.vedic.currentDasha.antar!.lord);
    expect(f.pratyantar!.start.getTime()).toBeLessThanOrEqual(from.getTime());
    expect(f.pratyantar!.end.getTime()).toBeGreaterThan(from.getTime());
  });
  it('finds Jupiter, Saturn and Rahu stays covering the window, in order', () => {
    for (const p of ['Jupiter', 'Saturn', 'Rahu']) {
      const stays = f.transits.filter((s: { planet: string }) => s.planet === p);
      expect(stays.length).toBeGreaterThanOrEqual(1);
      expect(stays[0].start.getTime()).toBeLessThanOrEqual(from.getTime());
      expect(stays.at(-1)!.end).toBeNull();
    }
    // Jupiter changes sign roughly yearly
    expect(f.transits.filter((s: { planet: string }) => s.planet === 'Jupiter').length).toBeGreaterThanOrEqual(3);
  });
  it('finds eclipses and Mercury retrogrades', () => {
    expect(f.eclipses.length).toBeGreaterThanOrEqual(4);
    expect(f.mercuryRetrogrades.length).toBeGreaterThanOrEqual(2);
  });
  it('summary lists real dates for the AI', () => {
    const s = forecastSummary(f);
    expect(s).toContain('Mahadasha');
    expect(s).toMatch(/Saturn in \w+ \d{4}-\d{2}-\d{2}/);
    expect(s).not.toContain('undefined');
  });
});
