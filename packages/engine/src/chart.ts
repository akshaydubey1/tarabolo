// The natal chart: one computation, two lenses (Western tropical and Vedic sidereal).
import {
  PlanetId, SIGNS, VEDIC_PLANETS, WESTERN_PLANETS, formatDegree, norm360, signOf,
} from './constants';
import { Aspect, aspectsBetween } from './aspects';
import { HouseSystem, computeAngles, houseCusps, houseOf } from './houses';
import { Ayanamsa, ayanamsa as ayanamsaOf, dailySpeed, tropicalLongitude } from './positions';
import { BirthInput, birthToUtc, julianDay, utcOffsetFor } from './time';
import {
  DashaPeriod, ManglikResult, NakshatraPosition, currentDasha, manglik, nakshatraOf, navamsaSign, vimshottariDasha,
} from './vedic';

export type AstroMode = 'western' | 'vedic' | 'both';

export interface PlanetPosition {
  id: PlanetId;
  longitude: number;
  sign: number;
  signName: string;
  degreeText: string;
  house: number | null;
  speed: number;
  retrograde: boolean;
}

export interface VedicPlanetPosition extends PlanetPosition {
  nakshatra: NakshatraPosition;
  navamsa: number;
}

export interface ChartOptions {
  houseSystem?: HouseSystem;
  ayanamsa?: Ayanamsa;
}

export interface NatalChart {
  input: BirthInput;
  utc: Date;
  julianDay: number;
  utcOffsetMinutes: number;
  timeKnown: boolean;
  ayanamsa: number;
  ayanamsaKind: Ayanamsa;
  western: {
    houseSystem: HouseSystem;
    ascendant: number | null;
    midheaven: number | null;
    cusps: number[] | null;
    planets: PlanetPosition[];
    aspects: Aspect[];
    sunSign: number;
    moonSign: number;
    risingSign: number | null;
    elements: Record<'Fire' | 'Earth' | 'Air' | 'Water', number>;
    modalities: Record<'Cardinal' | 'Fixed' | 'Mutable', number>;
  };
  vedic: {
    lagna: number | null;
    lagnaSign: number | null;
    planets: VedicPlanetPosition[];
    rashi: number; // Moon sign
    nakshatra: NakshatraPosition; // Moon nakshatra
    sunSign: number;
    dashas: DashaPeriod[];
    currentDasha: ReturnType<typeof currentDasha>;
    manglik: ManglikResult;
  };
}

function position(id: PlanetId, lon: number, speed: number, cusps: number[] | null): PlanetPosition {
  const sign = signOf(lon);
  return {
    id,
    longitude: lon,
    sign,
    signName: SIGNS[sign].name,
    degreeText: formatDegree(lon),
    house: cusps ? houseOf(lon, cusps) : null,
    speed,
    retrograde: id === 'Rahu' || id === 'Ketu' ? true : speed < 0,
  };
}

export function computeChart(input: BirthInput, options: ChartOptions = {}, now: Date = new Date()): NatalChart {
  const houseSystem = options.houseSystem ?? 'placidus';
  const ayanamsaKind = options.ayanamsa ?? 'lahiri';
  const timeKnown = input.timeKnown !== false;
  const utc = birthToUtc(input);
  const ayan = ayanamsaOf(utc, ayanamsaKind);

  const allIds: PlanetId[] = [...WESTERN_PLANETS, 'Rahu', 'Ketu'];
  const tropical = new Map<PlanetId, { lon: number; speed: number }>();
  for (const id of allIds) {
    tropical.set(id, { lon: tropicalLongitude(id, utc), speed: dailySpeed(id, utc) });
  }

  // Western
  const angles = timeKnown ? computeAngles(utc, input.latitude, input.longitude) : null;
  const cusps = angles ? houseCusps(houseSystem, angles, input.latitude) : null;
  const wPlanets = WESTERN_PLANETS.map((id) => {
    const t = tropical.get(id)!;
    return position(id, t.lon, t.speed, cusps);
  });
  const wAspects = aspectsBetween(
    wPlanets.map((p) => ({ id: p.id, longitude: p.longitude })),
    wPlanets.map((p) => ({ id: p.id, longitude: p.longitude })),
    { sameSet: true },
  );
  const elements = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
  const modalities = { Cardinal: 0, Fixed: 0, Mutable: 0 };
  const weights: Partial<Record<PlanetId, number>> = { Sun: 3, Moon: 3, Mercury: 2, Venus: 2, Mars: 2, Jupiter: 1, Saturn: 1 };
  for (const p of wPlanets) {
    const w = weights[p.id] ?? 0;
    elements[SIGNS[p.sign].element] += w;
    modalities[SIGNS[p.sign].modality] += w;
  }
  if (angles) {
    elements[SIGNS[signOf(angles.ascendant)].element] += 3;
    modalities[SIGNS[signOf(angles.ascendant)].modality] += 3;
  }

  // Vedic (sidereal, whole-sign houses from Lagna)
  const lagna = angles ? norm360(angles.ascendant - ayan) : null;
  const vCusps = lagna !== null ? houseCusps('whole-sign', { ascendant: lagna, midheaven: 0, ramc: 0, obliquity: 0 }, 0) : null;
  const vPlanets: VedicPlanetPosition[] = VEDIC_PLANETS.map((id) => {
    const t = tropical.get(id)!;
    const lon = norm360(t.lon - ayan);
    return { ...position(id, lon, t.speed, vCusps), nakshatra: nakshatraOf(lon), navamsa: navamsaSign(lon) };
  });
  const moonSid = vPlanets.find((p) => p.id === 'Moon')!.longitude;
  const marsSid = vPlanets.find((p) => p.id === 'Mars')!.longitude;
  const sunSid = vPlanets.find((p) => p.id === 'Sun')!.longitude;
  const dashas = vimshottariDasha(moonSid, utc);

  return {
    input,
    utc,
    julianDay: julianDay(utc),
    utcOffsetMinutes: utcOffsetFor(input),
    timeKnown,
    ayanamsa: ayan,
    ayanamsaKind,
    western: {
      houseSystem,
      ascendant: angles?.ascendant ?? null,
      midheaven: angles?.midheaven ?? null,
      cusps,
      planets: wPlanets,
      aspects: wAspects,
      sunSign: signOf(tropical.get('Sun')!.lon),
      moonSign: signOf(tropical.get('Moon')!.lon),
      risingSign: angles ? signOf(angles.ascendant) : null,
      elements,
      modalities,
    },
    vedic: {
      lagna,
      lagnaSign: lagna !== null ? signOf(lagna) : null,
      planets: vPlanets,
      rashi: signOf(moonSid),
      nakshatra: nakshatraOf(moonSid),
      sunSign: signOf(sunSid),
      dashas,
      currentDasha: currentDasha(dashas, now),
      manglik: manglik(marsSid, lagna, moonSid),
    },
  };
}

/** Current sky (transits) in both zodiacs. */
export function computeSky(at: Date = new Date(), ayanamsaKind: Ayanamsa = 'lahiri') {
  const ayan = ayanamsaOf(at, ayanamsaKind);
  const ids: PlanetId[] = [...WESTERN_PLANETS, 'Rahu', 'Ketu'];
  return ids.map((id) => {
    const lon = tropicalLongitude(id, at);
    const speed = dailySpeed(id, at);
    const sid = norm360(lon - ayan);
    return {
      id,
      tropical: lon,
      sidereal: sid,
      tropicalSign: signOf(lon),
      siderealSign: signOf(sid),
      speed,
      retrograde: id === 'Rahu' || id === 'Ketu' ? true : speed < 0,
    };
  });
}
