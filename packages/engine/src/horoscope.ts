// Personal daily reading from real transits to the natal chart, in Western, Vedic or both lenses.
import { PlanetId, SIGNS, norm360, signOf } from './constants';
import { findAspect } from './aspects';
import type { AstroMode, NatalChart } from './chart';
import { computeSky } from './chart';
import { houseOf } from './houses';
import { DASHA_THEMES } from './interpret';
import { DASHA_THEMES_L, HOUSE_MEANING_L, LUCKY_COLORS_L, Lang, planetName, signName } from './i18n';
import {
  ASPECT_WORD, AVOID_LIST, DO_LIST, HEADLINES, MEANING_SHORT, PHRASE, SENTENCES, taraName,
} from './reading-text';
import { moonPhase } from './panchang';
import { nakshatraOf, sadeSati } from './vedic';

export interface DailyReading {
  date: string;
  mode: AstroMode;
  headline: string;
  summary: string;
  transits: { text: string; nature: 'easy' | 'hard' | 'neutral'; weight: number; planets: PlanetId[] }[];
  scores: { love: number; career: number; energy: number; mood: number };
  doThis: string;
  avoidThis: string;
  luckyColor: string;
  luckyNumber: number;
  moon: { phase: string; emoji: string; sign: string };
  vedic?: { taraBala: string; taraGood: boolean; chandraHouse: number; chandraGood: boolean; dasha: string; sadeSati: string | null };
}

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const SLOW_WEIGHT: Partial<Record<PlanetId, number>> = {
  Moon: 1, Sun: 2, Mercury: 2, Venus: 2, Mars: 3, Jupiter: 4, Saturn: 5, Uranus: 4, Neptune: 4, Pluto: 5,
};
const NATAL_WEIGHT: Partial<Record<PlanetId, number>> = {
  Sun: 3, Moon: 3, Mercury: 2, Venus: 2.5, Mars: 2, Jupiter: 1.5, Saturn: 1.5,
};

const TARA_GOOD = [false, true, false, true, false, true, false, true, true];
const CHANDRA_GOOD = [1, 3, 6, 7, 10, 11];


export function dailyReading(chart: NatalChart, mode: AstroMode, at: Date = new Date(), lang: Lang = 'en'): DailyReading {
  const dateKey = new Date(at.getTime() + chart.utcOffsetMinutes * 60000).toISOString().slice(0, 10);
  const rand = seeded(hashString(`${dateKey}|${chart.julianDay.toFixed(4)}|${mode}`));
  const wSign = (i: number) => signName(i, lang, 'western');
  const vSign = (i: number) => signName(i, lang, 'vedic');
  const sky = computeSky(at, chart.ayanamsaKind);
  const phase = moonPhase(at);
  const tMoon = sky.find((p) => p.id === 'Moon')!;

  // Western transits to natal personal planets (tight 3° orb).
  const transits: DailyReading['transits'] = [];
  for (const t of sky) {
    if (t.id === 'Rahu' || t.id === 'Ketu') continue;
    for (const n of chart.western.planets) {
      if (NATAL_WEIGHT[n.id] === undefined) continue;
      const hit = findAspect(t.tropical, n.longitude, 0.4);
      if (!hit) continue;
      const weight = (SLOW_WEIGHT[t.id] ?? 1) * (NATAL_WEIGHT[n.id] ?? 1) * (1 - hit.orb / 4);
      transits.push({
        text: SENTENCES.transit[lang](planetName(t.id, lang), ASPECT_WORD[lang][hit.type], planetName(n.id, lang), PHRASE[lang][t.id][hit.nature], MEANING_SHORT[lang][n.id]),
        planets: [t.id, n.id],
        nature: hit.nature,
        weight,
      });
    }
  }
  transits.sort((a, b) => b.weight - a.weight);
  const top = transits.slice(0, 4);

  // Vedic: Chandra (Moon) transit from natal Moon + Tara Bala + dasha.
  const natalMoon = chart.vedic.planets.find((p) => p.id === 'Moon')!;
  const chandraHouse = ((tMoon.siderealSign - signOf(natalMoon.longitude) + 12) % 12) + 1;
  const tNak = nakshatraOf(tMoon.sidereal);
  const taraIdx = ((tNak.index - chart.vedic.nakshatra.index + 27) % 27) % 9;
  const tSaturn = sky.find((p) => p.id === 'Saturn')!;
  const ss = sadeSati(natalMoon.longitude, tSaturn.sidereal);
  const maha = chart.vedic.currentDasha.maha?.lord;
  const antar = chart.vedic.currentDasha.antar?.lord;

  let ease = 0;
  if (mode !== 'vedic') ease += top.reduce((s, t) => s + (t.nature === 'easy' ? 1 : t.nature === 'hard' ? -1 : 0.3) * Math.min(3, t.weight / 4), 0);
  if (mode !== 'western') {
    ease += (CHANDRA_GOOD.includes(chandraHouse) ? 1.5 : -1) + (TARA_GOOD[taraIdx] ? 1 : -1);
  }
  const tone: 'easy' | 'hard' = ease >= 0 ? 'easy' : 'hard';

  // Moon house in the natal chart sets the day's arena.
  const houses = HOUSE_MEANING_L[lang];
  const moonArena = chart.western.cusps
    ? houses[houseOf(tMoon.tropical, chart.western.cusps) - 1]
    : houses[(chandraHouse - 1) % 12];
  const vedicArena = houses[chandraHouse - 1];

  const sunSignName = mode === 'vedic' ? vSign(chart.vedic.rashi) : wSign(chart.western.sunSign);
  const headlines = HEADLINES[lang][tone];
  const headline = headlines[Math.floor(rand() * headlines.length)];

  const parts: string[] = [];
  if (mode !== 'vedic') {
    parts.push(SENTENCES.moonFocus[lang](wSign(tMoon.tropicalSign), moonArena));
    if (top[0]) parts.push(top[0].text);
  }
  if (mode !== 'western') {
    parts.push(SENTENCES.chandra[lang](chandraHouse, vSign(chart.vedic.rashi), vedicArena, CHANDRA_GOOD.includes(chandraHouse), taraName(taraIdx, lang), TARA_GOOD[taraIdx]));
    if (maha) parts.push(SENTENCES.dasha[lang](planetName(maha, lang), planetName(antar ?? maha, lang), (lang === 'en' ? DASHA_THEMES : DASHA_THEMES_L[lang])[maha]));
  }
  if (parts.length === 0) parts.push(SENTENCES.quiet[lang](sunSignName));

  const base = tone === 'easy' ? 3.6 : 2.6;
  const jitter = () => Math.max(1, Math.min(5, Math.round((base + (rand() - 0.5) * 2) * 2) / 2));
  const scores = { love: jitter(), career: jitter(), energy: jitter(), mood: jitter() };
  for (const t of top) {
    const delta = t.nature === 'easy' ? 0.5 : t.nature === 'hard' ? -0.5 : 0;
    const ps = t.planets;
    if (ps.some((x) => x === 'Venus' || x === 'Moon')) scores.love = Math.max(1, Math.min(5, scores.love + delta));
    if (ps.some((x) => x === 'Saturn' || x === 'Sun' || x === 'Jupiter')) scores.career = Math.max(1, Math.min(5, scores.career + delta));
    if (ps.includes('Mars')) scores.energy = Math.max(1, Math.min(5, scores.energy + delta));
  }

  return {
    date: dateKey,
    mode,
    headline,
    summary: parts.join(' '),
    transits: top,
    scores,
    doThis: DO_LIST[lang][tone][Math.floor(rand() * DO_LIST[lang][tone].length)],
    avoidThis: AVOID_LIST[lang][tone][Math.floor(rand() * AVOID_LIST[lang][tone].length)],
    luckyColor: LUCKY_COLORS_L[lang][Math.floor(rand() * LUCKY_COLORS_L[lang].length)],
    luckyNumber: 1 + Math.floor(rand() * 9),
    moon: { phase: phase.name, emoji: phase.emoji, sign: mode === 'vedic' ? vSign(tMoon.siderealSign) : wSign(tMoon.tropicalSign) },
    vedic: mode === 'western' ? undefined : {
      taraBala: taraName(taraIdx, lang),
      taraGood: TARA_GOOD[taraIdx],
      chandraHouse,
      chandraGood: CHANDRA_GOOD.includes(chandraHouse),
      dasha: maha ? `${planetName(maha, lang)} / ${planetName(antar ?? maha, lang)}` : '—',
      sadeSati: ss.active ? SENTENCES.sadeSati[lang](ss.phase!) : null,
    },
  };
}

/** Compact text summary of a chart, used as AI context and for share cards. */
export function chartSummary(chart: NatalChart, mode: AstroMode): string {
  const lines: string[] = [];
  const name = chart.input.placeName ? ` in ${chart.input.placeName}` : '';
  lines.push(`Born ${chart.input.date}${chart.timeKnown ? ' ' + chart.input.time : ' (time unknown)'}${name}.`);
  if (mode !== 'vedic') {
    lines.push('WESTERN (tropical, ' + chart.western.houseSystem + ' houses):');
    if (chart.western.ascendant !== null) lines.push(`  Rising ${SIGNS[signOf(chart.western.ascendant)].name}`);
    for (const p of chart.western.planets) {
      lines.push(`  ${p.id} ${p.signName} ${p.degreeText}${p.house ? ` house ${p.house}` : ''}${p.retrograde ? ' Rx' : ''}`);
    }
    lines.push('  Key aspects: ' + chart.western.aspects.slice(0, 8).map((a) => `${a.a} ${a.type} ${a.b}`).join('; '));
  }
  if (mode !== 'western') {
    lines.push(`VEDIC (sidereal, ${chart.ayanamsaKind} ayanamsa ${chart.ayanamsa.toFixed(2)}°, whole-sign houses):`);
    if (chart.vedic.lagna !== null) lines.push(`  Lagna ${SIGNS[signOf(chart.vedic.lagna)].vedic} (${SIGNS[signOf(chart.vedic.lagna)].name})`);
    lines.push(`  Rashi ${SIGNS[chart.vedic.rashi].vedic}; Nakshatra ${chart.vedic.nakshatra.info.name} pada ${chart.vedic.nakshatra.pada}`);
    for (const p of chart.vedic.planets) {
      lines.push(`  ${p.id} ${SIGNS[p.sign].vedic} ${p.degreeText}${p.house ? ` bhava ${p.house}` : ''} ${p.nakshatra.info.name}${p.retrograde && p.id !== 'Rahu' && p.id !== 'Ketu' ? ' (R)' : ''}`);
    }
    const cd = chart.vedic.currentDasha;
    if (cd.maha) lines.push(`  Current dasha: ${cd.maha.lord} Mahadasha until ${cd.maha.end.toISOString().slice(0, 10)}, ${cd.antar?.lord ?? ''} Antardasha until ${cd.antar?.end.toISOString().slice(0, 10) ?? ''}`);
    lines.push(`  Manglik: ${chart.vedic.manglik.isManglik ? 'yes (' + chart.vedic.manglik.strength + ')' : 'no'}`);
  }
  return lines.join('\n');
}

export { norm360 };
