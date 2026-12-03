// Forward-looking timeline built only from calculations: dasha periods, slow-planet sign changes (gochar),
// Sade Sati, eclipses and Mercury retrogrades. Feeds the AI astrologer and the offline guidance.
import * as Astronomy from 'astronomy-engine';
import { DASHA_SEQUENCE, PlanetId, norm360, signOf } from './constants';
import type { NatalChart } from './chart';
import { houseOf } from './houses';
import { ayanamsa, dailySpeed, tropicalLongitude } from './positions';

const DAY = 86400000;
const YEAR = 365.25 * DAY;

export type Nature = 'supportive' | 'challenging' | 'mixed';

export interface Period { lord: PlanetId; start: Date; end: Date }

export interface TransitStay {
  planet: PlanetId;
  sign: number; // sidereal sign
  start: Date;
  end: Date | null; // null = beyond the window
  houseFromMoon: number;
  houseFromLagna: number | null;
  westernSign: number; // tropical sign at start
  westernHouse: number | null; // natal Western house at start
  nature: Nature;
}

export interface ForecastEvent {
  date: Date;
  end?: Date;
  kind: 'antardasha' | 'mahadasha' | 'ingress' | 'sade-sati' | 'eclipse' | 'retrograde';
  planet?: PlanetId;
  detail: string; // English, compact, for AI context
  nature: Nature;
}

export interface Forecast {
  from: Date;
  to: Date;
  maha: Period | null;
  antar: Period | null;
  pratyantar: Period | null;
  nextAntardashas: Period[];
  nextMahadasha: Period | null;
  transits: TransitStay[]; // Jupiter, Saturn, Rahu stays overlapping the window
  sadeSati: { active: boolean; phase: 'rising' | 'peak' | 'setting' | null; start: Date | null; end: Date | null; nextStart: Date | null };
  eclipses: { date: Date; kind: 'solar' | 'lunar'; type: string; siderealSign: number; houseFromMoon: number }[];
  mercuryRetrogrades: { start: Date; end: Date }[];
  events: ForecastEvent[];
}

// Classical gochar results counted from the natal Moon sign.
const GOOD_FROM_MOON: Partial<Record<PlanetId, number[]>> = {
  Jupiter: [2, 5, 7, 9, 11],
  Saturn: [3, 6, 11],
  Rahu: [3, 6, 10, 11],
};
const HARD_FROM_MOON: Partial<Record<PlanetId, number[]>> = {
  Jupiter: [3, 6, 8, 12],
  Saturn: [1, 2, 4, 8, 12],
  Rahu: [1, 2, 5, 8, 12],
};

function natureOf(planet: PlanetId, house: number): Nature {
  if (GOOD_FROM_MOON[planet]?.includes(house)) return 'supportive';
  if (HARD_FROM_MOON[planet]?.includes(house)) return 'challenging';
  return 'mixed';
}

const sidereal = (p: PlanetId, d: Date) => norm360(tropicalLongitude(p, d) - ayanamsa(d));
const fromSign = (sign: number, base: number) => ((sign - base + 12) % 12) + 1;

/** Find the moment within [a, b] where `f` changes value (bisection to ~1 hour). */
function refine<T>(f: (d: Date) => T, a: number, b: number): Date {
  const va = f(new Date(a));
  while (b - a > 3600000) {
    const m = (a + b) / 2;
    if (f(new Date(m)) === va) a = m; else b = m;
  }
  return new Date(b);
}

function sequenceFrom(lord: PlanetId) {
  const i = DASHA_SEQUENCE.findIndex((d) => d.lord === lord);
  return [...DASHA_SEQUENCE.slice(i), ...DASHA_SEQUENCE.slice(0, i)];
}

function pratyantar(antar: Period, at: Date): Period | null {
  const total = antar.end.getTime() - antar.start.getTime();
  let cursor = antar.start.getTime();
  for (const s of sequenceFrom(antar.lord)) {
    const len = (total * s.years) / 120;
    if (at.getTime() < cursor + len) return { lord: s.lord, start: new Date(cursor), end: new Date(cursor + len) };
    cursor += len;
  }
  return null;
}

export function computeForecast(chart: NatalChart, from: Date = new Date(), years = 3): Forecast {
  const to = new Date(from.getTime() + years * YEAR);
  const moonSign = chart.vedic.rashi;
  const lagnaSign = chart.vedic.lagnaSign;
  const events: ForecastEvent[] = [];

  // --- Dashas
  const t = from.getTime();
  const mahaIdx = chart.vedic.dashas.findIndex((d) => d.start.getTime() <= t && d.end.getTime() > t);
  const mahaP = chart.vedic.dashas[mahaIdx] ?? null;
  const antarP = mahaP?.sub?.find((s) => s.start.getTime() <= t && s.end.getTime() > t) ?? null;
  const maha = mahaP ? { lord: mahaP.lord, start: mahaP.start, end: mahaP.end } : null;
  const antar = antarP ? { lord: antarP.lord, start: antarP.start, end: antarP.end } : null;
  const praty = antar ? pratyantar(antar, from) : null;
  const allAntars = chart.vedic.dashas.flatMap((d) => (d.sub ?? []).map((s) => ({ lord: s.lord, start: s.start, end: s.end, maha: d.lord })));
  const nextAntardashas = allAntars.filter((s) => s.start.getTime() > t && s.start < to).slice(0, 6);
  for (const s of nextAntardashas) {
    events.push({ date: s.start, end: s.end, kind: 'antardasha', planet: s.lord, nature: 'mixed', detail: `${s.maha}–${s.lord} antardasha begins (runs to ${s.end.toISOString().slice(0, 10)})` });
  }
  const nextMahaP = mahaIdx >= 0 ? chart.vedic.dashas[mahaIdx + 1] ?? null : null;
  const nextMahadasha = nextMahaP ? { lord: nextMahaP.lord, start: nextMahaP.start, end: nextMahaP.end } : null;
  if (nextMahadasha && nextMahadasha.start < to) {
    events.push({ date: nextMahadasha.start, kind: 'mahadasha', planet: nextMahadasha.lord, nature: 'mixed', detail: `${nextMahadasha.lord} Mahadasha begins — a new life chapter` });
  }

  // --- Slow-planet stays (daily scan, refined to the hour)
  const transits: TransitStay[] = [];
  for (const planet of ['Jupiter', 'Saturn', 'Rahu'] as PlanetId[]) {
    const signAt = (d: Date) => signOf(sidereal(planet, d));
    let stayStart = from;
    let current = signAt(from);
    // Walk back to find when the current stay began (Saturn can take 2.5 years).
    for (let d = t - 7 * DAY; d > t - 3 * YEAR; d -= 7 * DAY) {
      if (signAt(new Date(d)) !== current) { stayStart = refine(signAt, d, d + 7 * DAY); break; }
    }
    const pushStay = (sign: number, start: Date, end: Date | null) => {
      const h = fromSign(sign, moonSign);
      const trop = tropicalLongitude(planet, start < from ? from : start);
      transits.push({
        planet, sign, start, end, houseFromMoon: h,
        houseFromLagna: lagnaSign === null ? null : fromSign(sign, lagnaSign),
        westernSign: signOf(trop),
        westernHouse: chart.western.cusps ? houseOf(trop, chart.western.cusps) : null,
        nature: natureOf(planet, h),
      });
    };
    let prevT = t;
    for (let d = t + DAY; d <= to.getTime(); d += DAY) {
      const s = signAt(new Date(d));
      if (s !== current) {
        const at = refine(signAt, prevT, d);
        pushStay(current, stayStart, at);
        events.push({
          date: at, kind: 'ingress', planet, nature: natureOf(planet, fromSign(s, moonSign)),
          detail: `${planet} enters sidereal ${['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'][s]} = house ${fromSign(s, moonSign)} from natal Moon${lagnaSign !== null ? `, house ${fromSign(s, lagnaSign)} from Lagna` : ''}`,
        });
        current = s;
        stayStart = at;
      }
      prevT = d;
    }
    pushStay(current, stayStart, null);
  }

  // --- Sade Sati (Saturn in 12th, 1st or 2nd from Moon)
  const phaseOf = (d: Date) => {
    const h = fromSign(signOf(sidereal('Saturn', d)), moonSign);
    return h === 12 ? 'rising' : h === 1 ? 'peak' : h === 2 ? 'setting' : null;
  };
  const inSS = (d: Date) => phaseOf(d) !== null;
  const activeNow = inSS(from);
  let ssStart: Date | null = null;
  let ssEnd: Date | null = null;
  let nextStart: Date | null = null;
  if (activeNow) {
    for (let d = t; d > t - 8 * YEAR; d -= 7 * DAY) if (!inSS(new Date(d))) { ssStart = refine(inSS, d, d + 7 * DAY); break; }
    for (let d = t; d < t + 8 * YEAR; d += 7 * DAY) if (!inSS(new Date(d))) { ssEnd = refine(inSS, d - 7 * DAY, d); break; }
  } else {
    for (let d = t; d < t + 30 * YEAR; d += 7 * DAY) if (inSS(new Date(d))) { nextStart = refine(inSS, d - 7 * DAY, d); break; }
  }
  if (nextStart && nextStart < to) events.push({ date: nextStart, kind: 'sade-sati', planet: 'Saturn', nature: 'challenging', detail: 'Sade Sati begins (Saturn moves to the 12th from your Moon) — 7½ years of maturing and responsibility' });
  if (ssEnd && ssEnd < to) events.push({ date: ssEnd, kind: 'sade-sati', planet: 'Saturn', nature: 'supportive', detail: 'Sade Sati ends — pressure lifts' });

  // --- Eclipses
  const eclipses: Forecast['eclipses'] = [];
  let lunar = Astronomy.SearchLunarEclipse(from);
  while (lunar.peak.date < to) {
    if (lunar.kind !== 'penumbral') {
      const sg = signOf(sidereal('Moon', lunar.peak.date));
      eclipses.push({ date: lunar.peak.date, kind: 'lunar', type: lunar.kind, siderealSign: sg, houseFromMoon: fromSign(sg, moonSign) });
    }
    lunar = Astronomy.SearchLunarEclipse(new Date(lunar.peak.date.getTime() + 10 * DAY));
  }
  let solar = Astronomy.SearchGlobalSolarEclipse(from);
  while (solar.peak.date < to) {
    const sg = signOf(sidereal('Sun', solar.peak.date));
    eclipses.push({ date: solar.peak.date, kind: 'solar', type: solar.kind, siderealSign: sg, houseFromMoon: fromSign(sg, moonSign) });
    solar = Astronomy.SearchGlobalSolarEclipse(new Date(solar.peak.date.getTime() + 10 * DAY));
  }
  eclipses.sort((a, b) => a.date.getTime() - b.date.getTime());
  for (const e of eclipses.filter((x) => x.date.getTime() < t + YEAR)) {
    const touchesMoon = [1, 7].includes(e.houseFromMoon);
    events.push({ date: e.date, kind: 'eclipse', nature: touchesMoon ? 'challenging' : 'mixed', detail: `${e.type} ${e.kind} eclipse in house ${e.houseFromMoon} from natal Moon${touchesMoon ? ' (close to your Moon axis — keep plans flexible)' : ''}` });
  }

  // --- Mercury retrogrades in the next 12 months
  const mercuryRetrogrades: { start: Date; end: Date }[] = [];
  const retro = (d: Date) => dailySpeed('Mercury', d) < 0;
  let inRetro = retro(from);
  let rStart: Date | null = inRetro ? from : null;
  for (let d = t + DAY; d < t + YEAR; d += DAY) {
    const r = retro(new Date(d));
    if (r !== inRetro) {
      const at = refine(retro, d - DAY, d);
      if (r) rStart = at; else if (rStart) mercuryRetrogrades.push({ start: rStart, end: at });
      inRetro = r;
    }
  }
  for (const r of mercuryRetrogrades) events.push({ date: r.start, end: r.end, kind: 'retrograde', planet: 'Mercury', nature: 'mixed', detail: `Mercury retrograde to ${r.end.toISOString().slice(0, 10)} — double-check contracts, travel and messages` });

  events.sort((a, b) => a.date.getTime() - b.date.getTime());
  return {
    from, to, maha, antar, pratyantar: praty, nextAntardashas, nextMahadasha, transits,
    sadeSati: { active: activeNow, phase: phaseOf(from), start: ssStart, end: ssEnd, nextStart },
    eclipses, mercuryRetrogrades, events,
  };
}

const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : 'beyond window');
const SIGN_EN = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

/** Compact English timeline for the AI system prompt. */
export function forecastSummary(f: Forecast): string {
  const lines: string[] = [];
  lines.push(`FORECAST ${iso(f.from)} to ${iso(f.to)} (computed; cite these dates, never invent others):`);
  if (f.maha) lines.push(`  Now: ${f.maha.lord} Mahadasha (to ${iso(f.maha.end)}) / ${f.antar?.lord} Antardasha (to ${iso(f.antar?.end ?? null)}) / ${f.pratyantar?.lord} Pratyantar (to ${iso(f.pratyantar?.end ?? null)})`);
  if (f.nextAntardashas.length) lines.push(`  Next antardashas: ${f.nextAntardashas.map((p) => `${p.lord} from ${iso(p.start)}`).join('; ')}`);
  if (f.nextMahadasha) lines.push(`  Next Mahadasha: ${f.nextMahadasha.lord} from ${iso(f.nextMahadasha.start)}`);
  lines.push('  Slow transits (sidereal sign, house from natal Moon, classical gochar result):');
  for (const s of f.transits) {
    lines.push(`    ${s.planet} in ${SIGN_EN[s.sign]} ${iso(s.start)} → ${iso(s.end)}: house ${s.houseFromMoon} from Moon${s.houseFromLagna ? `, ${s.houseFromLagna} from Lagna` : ''}${s.westernHouse ? `, Western natal house ${s.westernHouse}` : ''} — ${s.nature}`);
  }
  const ss = f.sadeSati;
  lines.push(`  Sade Sati: ${ss.active ? `ACTIVE (${ss.phase} phase), ${iso(ss.start)} to ${iso(ss.end)}` : `not active; next begins ${iso(ss.nextStart)}`}`);
  if (f.eclipses.length) lines.push(`  Eclipses: ${f.eclipses.slice(0, 6).map((e) => `${iso(e.date)} ${e.type} ${e.kind} (house ${e.houseFromMoon} from Moon)`).join('; ')}`);
  if (f.mercuryRetrogrades.length) lines.push(`  Mercury retrograde: ${f.mercuryRetrogrades.map((r) => `${iso(r.start)}–${iso(r.end)}`).join('; ')}`);
  return lines.join('\n');
}
