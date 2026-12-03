// Jyotish-specific calculations: nakshatra, Vimshottari Dasha, Navamsa, Manglik.
import {
  DASHA_SEQUENCE, NAKSHATRAS, NAKSHATRA_SPAN, NakshatraInfo, PlanetId, norm360, signOf,
} from './constants';

export interface NakshatraPosition {
  index: number; // 0–26
  pada: number; // 1–4
  info: NakshatraInfo;
  /** Fraction of the nakshatra already traversed, 0–1. */
  traversed: number;
}

export function nakshatraOf(siderealLongitude: number): NakshatraPosition {
  const lon = norm360(siderealLongitude);
  const index = Math.min(26, Math.floor(lon / NAKSHATRA_SPAN));
  const within = lon - index * NAKSHATRA_SPAN;
  const pada = Math.min(4, Math.floor(within / (NAKSHATRA_SPAN / 4)) + 1);
  return { index, pada, info: NAKSHATRAS[index], traversed: within / NAKSHATRA_SPAN };
}

/** Navamsa (D9) sign index for a sidereal longitude. */
export function navamsaSign(siderealLongitude: number): number {
  const lon = norm360(siderealLongitude);
  const sign = signOf(lon);
  const part = Math.floor((lon % 30) / (30 / 9)); // 0–8
  // Movable signs start from themselves, fixed from the 9th, dual from the 5th.
  const startOffset = [0, 8, 4][sign % 3];
  return (sign + startOffset + part) % 12;
}

export interface DashaPeriod {
  lord: PlanetId;
  start: Date;
  end: Date;
  years: number;
  sub?: DashaPeriod[];
}

const YEAR_MS = 365.25 * 86400000;

function sequenceFrom(lord: PlanetId) {
  const i = DASHA_SEQUENCE.findIndex((d) => d.lord === lord);
  return [...DASHA_SEQUENCE.slice(i), ...DASHA_SEQUENCE.slice(0, i)];
}

/**
 * Vimshottari Mahadashas from birth (with Antardashas), covering 120 years.
 * The first period is shortened by the portion of the Moon's nakshatra already traversed.
 */
export function vimshottariDasha(moonSidereal: number, birth: Date): DashaPeriod[] {
  const nak = nakshatraOf(moonSidereal);
  const seq = sequenceFrom(nak.info.lord);
  const periods: DashaPeriod[] = [];
  // Virtual start of the first dasha (before birth) so sub-periods line up correctly.
  let cursor = birth.getTime() - nak.traversed * seq[0].years * YEAR_MS;
  for (let cycle = 0; cycle < 2 && periods.length < 10; cycle++) {
    for (const { lord, years } of seq) {
      const start = cursor;
      const end = cursor + years * YEAR_MS;
      const subSeq = sequenceFrom(lord);
      let subCursor = start;
      const sub: DashaPeriod[] = subSeq.map((s) => {
        const subYears = (years * s.years) / 120;
        const p = { lord: s.lord, start: new Date(subCursor), end: new Date(subCursor + subYears * YEAR_MS), years: subYears };
        subCursor += subYears * YEAR_MS;
        return p;
      });
      periods.push({ lord, start: new Date(Math.max(start, birth.getTime())), end: new Date(end), years, sub });
      cursor = end;
      if (periods.length >= 10) break;
    }
  }
  return periods;
}

export function currentDasha(periods: DashaPeriod[], at: Date = new Date()) {
  const t = at.getTime();
  const maha = periods.find((p) => p.start.getTime() <= t && p.end.getTime() > t);
  const antar = maha?.sub?.find((p) => p.start.getTime() <= t && p.end.getTime() > t);
  return { maha, antar };
}

export interface ManglikResult {
  isManglik: boolean;
  fromLagna: number;
  fromMoon: number;
  strength: 'none' | 'mild' | 'strong';
  note: string;
}

const MANGLIK_HOUSES = [1, 2, 4, 7, 8, 12];

/** Mars dosha: Mars in houses 1, 2, 4, 7, 8 or 12 counted (whole-sign) from Lagna and from the Moon. */
export function manglik(marsSidereal: number, lagnaSidereal: number | null, moonSidereal: number): ManglikResult {
  const mars = signOf(marsSidereal);
  const fromMoon = ((mars - signOf(moonSidereal) + 12) % 12) + 1;
  const fromLagna = lagnaSidereal === null ? 0 : ((mars - signOf(lagnaSidereal) + 12) % 12) + 1;
  const a = fromLagna > 0 && MANGLIK_HOUSES.includes(fromLagna);
  const b = MANGLIK_HOUSES.includes(fromMoon);
  // Common cancellations: Mars in own sign (Aries/Scorpio) or exalted (Capricorn).
  const cancelled = [0, 7, 9].includes(mars);
  const isManglik = (a || b) && !cancelled;
  const strength = !isManglik ? 'none' : a && b ? 'strong' : 'mild';
  const note = cancelled && (a || b)
    ? 'Mars sits in its own or exalted sign, which traditionally cancels the dosha.'
    : isManglik
      ? `Mars is in house ${a ? fromLagna : fromMoon} from ${a ? 'the Lagna' : 'the Moon'}.`
      : 'Mars is not in a dosha house from the Lagna or the Moon.';
  return { isManglik, fromLagna, fromMoon, strength, note };
}

/** Sade Sati: Saturn transiting the 12th, 1st or 2nd sign from the natal Moon. */
export function sadeSati(natalMoonSidereal: number, transitSaturnSidereal: number) {
  const pos = ((signOf(transitSaturnSidereal) - signOf(natalMoonSidereal) + 12) % 12) + 1;
  const phase = pos === 12 ? 'rising' : pos === 1 ? 'peak' : pos === 2 ? 'setting' : null;
  return { active: phase !== null, phase, houseFromMoon: pos };
}
