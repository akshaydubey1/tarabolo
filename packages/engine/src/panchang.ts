// Panchang (Hindu almanac) and Moon phase for a place and day.
import * as Astronomy from 'astronomy-engine';
import {
  MOVABLE_KARANAS, NAKSHATRA_SPAN, TITHI_NAMES, VARA_NAMES, YOGA_NAMES, norm360, signOf, SIGNS,
} from './constants';
import { ayanamsa, tropicalLongitude } from './positions';
import { nakshatraOf } from './vedic';

export interface MoonPhaseInfo {
  angle: number; // 0 new → 180 full
  illumination: number; // 0–1
  name: string;
  emoji: string;
  waxing: boolean;
}

export function moonPhase(at: Date): MoonPhaseInfo {
  const angle = Astronomy.MoonPhase(at);
  const illumination = (1 - Math.cos((angle * Math.PI) / 180)) / 2;
  const names: [number, string, string][] = [
    [22.5, 'New Moon', '🌑'], [67.5, 'Waxing Crescent', '🌒'], [112.5, 'First Quarter', '🌓'],
    [157.5, 'Waxing Gibbous', '🌔'], [202.5, 'Full Moon', '🌕'], [247.5, 'Waning Gibbous', '🌖'],
    [292.5, 'Last Quarter', '🌗'], [337.5, 'Waning Crescent', '🌘'], [360.1, 'New Moon', '🌑'],
  ];
  const [, name, emoji] = names.find(([lim]) => angle < lim)!;
  return { angle, illumination, name, emoji, waxing: angle < 180 };
}

function elongation(at: Date): number {
  return norm360(tropicalLongitude('Moon', at) - tropicalLongitude('Sun', at));
}

function yogaValue(at: Date): number {
  const ay = ayanamsa(at);
  return norm360(tropicalLongitude('Moon', at) + tropicalLongitude('Sun', at) - 2 * ay);
}

function moonSidereal(at: Date): number {
  return norm360(tropicalLongitude('Moon', at) - ayanamsa(at));
}

/** Find when a monotonically increasing angle function next reaches `target` (mod 360). */
function nextCrossing(fn: (d: Date) => number, from: Date, target: number, maxHours = 36): Date | null {
  const t0 = from.getTime();
  const dist = (d: Date) => norm360(target - fn(d));
  let lo = t0;
  const startDist = dist(from);
  let hi = t0;
  const step = 3600000;
  // Step forward until the remaining distance wraps (crossed target).
  let prev = startDist;
  for (let h = 1; h <= maxHours; h++) {
    hi = t0 + h * step;
    const d = dist(new Date(hi));
    if (d > prev + 180) break; // wrapped past target
    prev = d;
    lo = hi;
    if (h === maxHours) return null;
  }
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    const d = dist(new Date(mid));
    if (d > 180) hi = mid; else lo = mid;
  }
  return new Date(hi);
}

export interface Panchang {
  date: string;
  vara: { vedic: string; english: string; lord: string };
  tithi: { index: number; name: string; paksha: 'Shukla' | 'Krishna'; endsAt: Date | null };
  nakshatra: { index: number; name: string; pada: number; lord: string; endsAt: Date | null };
  yoga: { index: number; name: string; endsAt: Date | null };
  karana: { name: string };
  moonSign: { index: number; name: string; vedic: string };
  sunSign: { index: number; name: string; vedic: string };
  sunrise: Date | null;
  sunset: Date | null;
  moonrise: Date | null;
  rahuKaal: { start: Date; end: Date } | null;
  yamaganda: { start: Date; end: Date } | null;
  gulika: { start: Date; end: Date } | null;
  abhijit: { start: Date; end: Date } | null;
  moon: MoonPhaseInfo;
}

const RAHU = [8, 2, 7, 5, 6, 4, 3];
const YAMA = [5, 4, 3, 2, 1, 7, 6];
const GULIKA = [7, 6, 5, 4, 3, 2, 1];

/**
 * Panchang for the local civil date that contains `at`, at the given place.
 * `utcOffsetMinutes` is the place's offset on that date.
 */
export function computePanchang(at: Date, latitude: number, longitude: number, utcOffsetMinutes: number): Panchang {
  const observer = new Astronomy.Observer(latitude, longitude, 0);
  const local = new Date(at.getTime() + utcOffsetMinutes * 60000);
  const y = local.getUTCFullYear();
  const m = local.getUTCMonth();
  const d = local.getUTCDate();
  const localMidnightUtc = new Date(Date.UTC(y, m, d) - utcOffsetMinutes * 60000);

  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, localMidnightUtc, 1);
  const set = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, rise?.date ?? localMidnightUtc, 1);
  const moonRise = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, +1, localMidnightUtc, 1);
  const sunrise = rise?.date ?? null;
  const sunset = set?.date ?? null;
  // Panchang elements are reckoned at sunrise.
  const ref = sunrise ?? new Date(localMidnightUtc.getTime() + 6 * 3600000);

  const weekday = new Date(Date.UTC(y, m, d)).getUTCDay();
  const elong = elongation(ref);
  const tithiIdx = Math.floor(elong / 12); // 0–29
  const paksha = tithiIdx < 15 ? 'Shukla' : 'Krishna';
  const tithiName = tithiIdx === 14 ? 'Purnima' : tithiIdx === 29 ? 'Amavasya' : TITHI_NAMES[tithiIdx % 15];

  const moonSid = moonSidereal(ref);
  const nak = nakshatraOf(moonSid);
  const yv = yogaValue(ref);
  const yogaIdx = Math.floor(yv / NAKSHATRA_SPAN);

  // Karana: 60 half-tithis. 0 = Kimstughna, 1–56 the seven movable repeating, 57–59 fixed.
  const k = Math.floor(elong / 6);
  const karana = k === 0 ? 'Kimstughna' : k >= 57 ? ['Shakuni', 'Chatushpada', 'Naga'][k - 57] : MOVABLE_KARANAS[(k - 1) % 7];

  const sunSid = norm360(tropicalLongitude('Sun', ref) - ayanamsa(ref));

  const segment = (n: number) => {
    if (!sunrise || !sunset) return null;
    const len = (sunset.getTime() - sunrise.getTime()) / 8;
    return { start: new Date(sunrise.getTime() + (n - 1) * len), end: new Date(sunrise.getTime() + n * len) };
  };
  let abhijit: Panchang['abhijit'] = null;
  if (sunrise && sunset) {
    const mid = (sunrise.getTime() + sunset.getTime()) / 2;
    const muhurta = (sunset.getTime() - sunrise.getTime()) / 15;
    abhijit = { start: new Date(mid - muhurta / 2), end: new Date(mid + muhurta / 2) };
  }

  return {
    date: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    vara: { ...VARA_NAMES[weekday], lord: VARA_NAMES[weekday].lord },
    tithi: { index: tithiIdx + 1, name: tithiName, paksha, endsAt: nextCrossing(elongation, ref, (tithiIdx + 1) * 12) },
    nakshatra: {
      index: nak.index + 1,
      name: nak.info.name,
      pada: nak.pada,
      lord: nak.info.lord,
      endsAt: nextCrossing(moonSidereal, ref, (nak.index + 1) * NAKSHATRA_SPAN),
    },
    yoga: { index: yogaIdx + 1, name: YOGA_NAMES[yogaIdx], endsAt: nextCrossing(yogaValue, ref, (yogaIdx + 1) * NAKSHATRA_SPAN) },
    karana: { name: karana },
    moonSign: { index: signOf(moonSid), name: SIGNS[signOf(moonSid)].name, vedic: SIGNS[signOf(moonSid)].vedic },
    sunSign: { index: signOf(sunSid), name: SIGNS[signOf(sunSid)].name, vedic: SIGNS[signOf(sunSid)].vedic },
    sunrise,
    sunset,
    moonrise: moonRise?.date ?? null,
    rahuKaal: segment(RAHU[weekday]),
    yamaganda: segment(YAMA[weekday]),
    gulika: segment(GULIKA[weekday]),
    abhijit,
    moon: moonPhase(at),
  };
}

/** Moon phase for each day of a month (local noon), for calendar views. */
export function moonCalendar(year: number, month: number, utcOffsetMinutes = 0) {
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return Array.from({ length: days }, (_, i) => {
    const noon = new Date(Date.UTC(year, month, i + 1, 12) - utcOffsetMinutes * 60000);
    const phase = moonPhase(noon);
    const tithi = Math.floor(elongation(noon) / 12) + 1;
    return { day: i + 1, ...phase, tithi };
  });
}
