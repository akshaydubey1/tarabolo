// Compatibility: Vedic Ashtakoota Guna Milan (36 points) and Western synastry.
import { NAKSHATRAS, PLANET_FRIENDSHIP, PlanetId, SIGNS, Yoni, signOf } from './constants';
import { aspectsBetween, Aspect } from './aspects';
import type { NatalChart } from './chart';
import { nakshatraOf, manglik } from './vedic';

export interface KootaScore {
  name: string;
  max: number;
  score: number;
  meaning: string;
  detail: string;
}

export interface GunaMilanResult {
  total: number;
  max: 36;
  kootas: KootaScore[];
  verdict: string;
  manglik: { a: boolean; b: boolean; compatible: boolean; note: string };
  doshas: string[];
}

// Varna: 0 Shudra, 1 Vaishya, 2 Kshatriya, 3 Brahmin
const VARNA_OF_SIGN = [2, 1, 0, 3, 2, 1, 0, 3, 2, 1, 0, 3];
const VARNA_NAMES = ['Shudra', 'Vaishya', 'Kshatriya', 'Brahmin'];

// Vashya groups: 0 Chatushpada, 1 Manava, 2 Jalachara, 3 Vanachara, 4 Keeta
function vashyaGroup(siderealMoon: number): number {
  const s = signOf(siderealMoon);
  const deg = siderealMoon % 30;
  switch (s) {
    case 0: case 1: return 0;
    case 2: case 5: case 6: case 10: return 1;
    case 3: case 11: return 2;
    case 4: return 3;
    case 7: return 4;
    case 8: return deg < 15 ? 1 : 0;
    case 9: return deg < 15 ? 0 : 2;
    default: return 1;
  }
}
const VASHYA_NAMES = ['Chatushpada', 'Manava', 'Jalachara', 'Vanachara', 'Keeta'];
// Rows = person A (groom in tradition), cols = person B. Common convention; schools differ slightly.
const VASHYA_MATRIX = [
  [2, 1, 1, 0.5, 1],
  [1, 2, 0.5, 0, 1],
  [1, 0.5, 2, 1, 1],
  [0, 0, 0, 2, 0],
  [1, 1, 1, 0, 2],
];

const YONI_ENEMIES: [Yoni, Yoni][] = [
  ['Horse', 'Buffalo'], ['Elephant', 'Lion'], ['Sheep', 'Monkey'], ['Serpent', 'Mongoose'],
  ['Dog', 'Deer'], ['Cat', 'Rat'], ['Cow', 'Tiger'],
];
const YONI_FRIENDS: [Yoni, Yoni][] = [
  ['Horse', 'Deer'], ['Elephant', 'Sheep'], ['Cow', 'Buffalo'], ['Cat', 'Lion'], ['Monkey', 'Mongoose'],
];

function pairIn(list: [Yoni, Yoni][], a: Yoni, b: Yoni) {
  return list.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

function relation(of: PlanetId, toward: PlanetId): 'friend' | 'neutral' | 'enemy' | 'same' {
  if (of === toward) return 'same';
  const f = PLANET_FRIENDSHIP[of];
  if (!f) return 'neutral';
  if (f.friends.includes(toward)) return 'friend';
  if (f.enemies.includes(toward)) return 'enemy';
  return 'neutral';
}

/** Nadi: 0 Adi, 1 Madhya, 2 Antya — follows a zig-zag over the 27 nakshatras. */
function nadiOf(nakIndex: number): number {
  const pattern = [0, 1, 2, 2, 1, 0];
  return pattern[nakIndex % 6];
}
const NADI_NAMES = ['Adi (Vata)', 'Madhya (Pitta)', 'Antya (Kapha)'];

export interface MatchPerson {
  moonSidereal: number;
  marsSidereal: number;
  lagnaSidereal: number | null;
}

export function personFromChart(c: NatalChart): MatchPerson {
  return {
    moonSidereal: c.vedic.planets.find((p) => p.id === 'Moon')!.longitude,
    marsSidereal: c.vedic.planets.find((p) => p.id === 'Mars')!.longitude,
    lagnaSidereal: c.vedic.lagna,
  };
}

/** Ashtakoota matching. Person A is conventionally the groom, B the bride; scores are mostly symmetric. */
export function gunaMilan(a: MatchPerson, b: MatchPerson): GunaMilanResult {
  const nA = nakshatraOf(a.moonSidereal);
  const nB = nakshatraOf(b.moonSidereal);
  const sA = signOf(a.moonSidereal);
  const sB = signOf(b.moonSidereal);
  const kootas: KootaScore[] = [];

  // 1. Varna (1)
  const vA = VARNA_OF_SIGN[sA];
  const vB = VARNA_OF_SIGN[sB];
  kootas.push({
    name: 'Varna', max: 1, score: vA >= vB ? 1 : 0,
    meaning: 'Work ethic and spiritual temperament',
    detail: `${VARNA_NAMES[vA]} and ${VARNA_NAMES[vB]}`,
  });

  // 2. Vashya (2)
  const gA = vashyaGroup(a.moonSidereal);
  const gB = vashyaGroup(b.moonSidereal);
  kootas.push({
    name: 'Vashya', max: 2, score: VASHYA_MATRIX[gA][gB],
    meaning: 'Mutual attraction and influence',
    detail: `${VASHYA_NAMES[gA]} and ${VASHYA_NAMES[gB]}`,
  });

  // 3. Tara (3)
  const taraFrom = (from: number, to: number) => ((to - from + 27) % 27) % 9 + 1;
  const bad = [3, 5, 7];
  const t1 = taraFrom(nB.index, nA.index);
  const t2 = taraFrom(nA.index, nB.index);
  const tara = (bad.includes(t1) ? 0 : 1.5) + (bad.includes(t2) ? 0 : 1.5);
  kootas.push({ name: 'Tara', max: 3, score: tara, meaning: 'Health and wellbeing of the bond', detail: `Tara counts ${t1} and ${t2}` });

  // 4. Yoni (4)
  const yA = nA.info.yoni;
  const yB = nB.info.yoni;
  const yoni = yA === yB ? 4 : pairIn(YONI_ENEMIES, yA, yB) ? 0 : pairIn(YONI_FRIENDS, yA, yB) ? 3 : 2;
  kootas.push({ name: 'Yoni', max: 4, score: yoni, meaning: 'Physical and intimate compatibility', detail: `${yA} and ${yB}` });

  // 5. Graha Maitri (5)
  const lA = SIGNS[sA].lord;
  const lB = SIGNS[sB].lord;
  const r1 = relation(lA, lB);
  const r2 = relation(lB, lA);
  let maitri: number;
  if (r1 === 'same' || (r1 === 'friend' && r2 === 'friend')) maitri = 5;
  else if ((r1 === 'friend' && r2 === 'neutral') || (r1 === 'neutral' && r2 === 'friend')) maitri = 4;
  else if (r1 === 'neutral' && r2 === 'neutral') maitri = 3;
  else if ((r1 === 'friend' && r2 === 'enemy') || (r1 === 'enemy' && r2 === 'friend')) maitri = 1;
  else if ((r1 === 'neutral' && r2 === 'enemy') || (r1 === 'enemy' && r2 === 'neutral')) maitri = 0.5;
  else maitri = 0;
  kootas.push({ name: 'Graha Maitri', max: 5, score: maitri, meaning: 'Mental wavelength and friendship', detail: `Moon-sign lords ${lA} and ${lB}` });

  // 6. Gana (6)
  const ganaA = nA.info.gana;
  const ganaB = nB.info.gana;
  let gana: number;
  if (ganaA === ganaB) gana = 6;
  else if ([ganaA, ganaB].includes('Deva') && [ganaA, ganaB].includes('Manushya')) gana = ganaA === 'Deva' ? 6 : 5;
  else if ([ganaA, ganaB].includes('Deva') && [ganaA, ganaB].includes('Rakshasa')) gana = 1;
  else gana = 0;
  kootas.push({ name: 'Gana', max: 6, score: gana, meaning: 'Temperament and nature', detail: `${ganaA} and ${ganaB}` });

  // 7. Bhakoot (7)
  const dist = ((sB - sA + 12) % 12) + 1;
  const badPairs = [2, 12, 5, 9, 6, 8];
  const bhakoot = badPairs.includes(dist) ? 0 : 7;
  kootas.push({ name: 'Bhakoot', max: 7, score: bhakoot, meaning: 'Family welfare, finances and growth', detail: `Moon signs ${dist}/${((sA - sB + 12) % 12) + 1} apart` });

  // 8. Nadi (8)
  const ndA = nadiOf(nA.index);
  const ndB = nadiOf(nB.index);
  const nadi = ndA === ndB ? 0 : 8;
  kootas.push({ name: 'Nadi', max: 8, score: nadi, meaning: 'Health and progeny', detail: `${NADI_NAMES[ndA]} and ${NADI_NAMES[ndB]}` });

  const total = kootas.reduce((s, k) => s + k.score, 0);
  const doshas: string[] = [];
  if (nadi === 0) doshas.push(nA.index === nB.index ? 'Nadi dosha (same nakshatra; many traditions consider it cancelled when padas differ)' : 'Nadi dosha');
  if (bhakoot === 0) doshas.push('Bhakoot dosha');
  if (gana === 0) doshas.push('Gana dosha');

  const mA = manglik(a.marsSidereal, a.lagnaSidereal, a.moonSidereal);
  const mB = manglik(b.marsSidereal, b.lagnaSidereal, b.moonSidereal);
  const manglikCompatible = mA.isManglik === mB.isManglik;

  const verdict =
    total >= 28 ? 'Excellent match' :
    total >= 24 ? 'Very good match' :
    total >= 18 ? 'Acceptable match' :
    'Below the traditional threshold of 18';

  return {
    total,
    max: 36,
    kootas,
    verdict,
    manglik: {
      a: mA.isManglik,
      b: mB.isManglik,
      compatible: manglikCompatible,
      note: manglikCompatible
        ? mA.isManglik ? 'Both are Manglik, which traditionally balances out.' : 'Neither is Manglik.'
        : 'Only one partner is Manglik; traditional astrologers look for cancellations before deciding.',
    },
    doshas,
  };
}

export interface SynastryResult {
  score: number; // 0–100
  aspects: Aspect[];
  highlights: string[];
  categories: { name: string; score: number }[];
}

const SYN_WEIGHTS: Partial<Record<PlanetId, number>> = {
  Sun: 3, Moon: 3, Venus: 3, Mars: 2.5, Mercury: 2, Jupiter: 1.5, Saturn: 1.5,
};

/** Western synastry: inter-chart aspects among personal planets → 0–100 score with themes. */
export function synastry(a: NatalChart, b: NatalChart): SynastryResult {
  const pick = (c: NatalChart) =>
    c.western.planets.filter((p) => SYN_WEIGHTS[p.id] !== undefined).map((p) => ({ id: p.id, longitude: p.longitude }));
  const aspects = aspectsBetween(pick(a), pick(b), { orbScale: 0.8 });
  let raw = 50;
  const cat = { Love: 50, Communication: 50, Stability: 50, Passion: 50 };
  const highlights: string[] = [];
  for (const asp of aspects) {
    const w = ((SYN_WEIGHTS[asp.a] ?? 1) + (SYN_WEIGHTS[asp.b] ?? 1)) / 2;
    const tight = 1 - asp.orb / 8;
    const val = (asp.nature === 'easy' ? 4 : asp.nature === 'hard' ? -3 : 2.5) * w * tight;
    raw += val;
    const pair = [asp.a, asp.b];
    if (pair.includes('Venus') || pair.includes('Moon')) cat.Love += val * 1.4;
    if (pair.includes('Mercury')) cat.Communication += val * 1.6;
    if (pair.includes('Saturn') || pair.includes('Jupiter')) cat.Stability += val * 1.5;
    if (pair.includes('Mars')) cat.Passion += Math.abs(val) * 1.3;
    if (highlights.length < 5 && tight > 0.5) {
      highlights.push(`${asp.a} ${asp.glyph} ${asp.b} (${asp.type}, ${asp.orb.toFixed(1)}°)`);
    }
  }
  const clamp = (x: number) => Math.max(5, Math.min(98, Math.round(x)));
  return {
    score: clamp(raw),
    aspects,
    highlights,
    categories: Object.entries(cat).map(([name, score]) => ({ name, score: clamp(score) })),
  };
}

