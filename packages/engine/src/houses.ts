// Ascendant, Midheaven and house systems.
import { norm360 } from './constants';
import { localSiderealDegrees, obliquity } from './positions';

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

export type HouseSystem = 'placidus' | 'whole-sign' | 'equal' | 'porphyry';

export interface Angles {
  ascendant: number;
  midheaven: number;
  ramc: number;
  obliquity: number;
}

export function computeAngles(date: Date, latitude: number, longitude: number): Angles {
  const eps = obliquity(date);
  const ramc = localSiderealDegrees(date, longitude);
  const t = ramc * RAD;
  const e = eps * RAD;
  const phi = latitude * RAD;
  const mc = norm360(Math.atan2(Math.sin(t), Math.cos(t) * Math.cos(e)) * DEG);
  // Standard ascendant formula; atan2 resolves the quadrant to the eastern horizon.
  const asc = norm360(
    Math.atan2(Math.cos(t), -(Math.sin(t) * Math.cos(e) + Math.tan(phi) * Math.sin(e))) * DEG,
  );
  return { ascendant: asc, midheaven: mc, ramc, obliquity: eps };
}

/** Ecliptic longitude of the point with right ascension `ra` (degrees). */
function eclipticFromRA(ra: number, eps: number): number {
  return norm360(Math.atan2(Math.sin(ra * RAD), Math.cos(ra * RAD) * Math.cos(eps * RAD)) * DEG);
}

function declinationOf(lambda: number, eps: number): number {
  return Math.asin(Math.sin(eps * RAD) * Math.sin(lambda * RAD)) * DEG;
}

/** Placidus intermediate cusp via semi-arc iteration. Returns null if it cannot converge (polar). */
function placidusCusp(ramc: number, eps: number, lat: number, fraction: number, above: boolean): number | null {
  // Initial guess: equal division of the equator
  let lambda = eclipticFromRA(ramc + (above ? fraction * 90 : 180 - fraction * 90), eps);
  for (let i = 0; i < 50; i++) {
    const dec = declinationOf(lambda, eps);
    const x = Math.tan(lat * RAD) * Math.tan(dec * RAD);
    if (Math.abs(x) >= 1) return null;
    const ad = Math.asin(x) * DEG; // ascensional difference
    const ra = above
      ? ramc + fraction * (90 + ad)
      : ramc + 180 - fraction * (90 - ad);
    const next = eclipticFromRA(ra, eps);
    if (Math.abs(((next - lambda + 540) % 360) - 180) < 1e-7) return next;
    lambda = next;
  }
  return lambda;
}

/** Returns 12 cusp longitudes, cusps[0] = 1st house. */
export function houseCusps(system: HouseSystem, angles: Angles, latitude: number): number[] {
  const { ascendant: asc, midheaven: mc, ramc, obliquity: eps } = angles;
  if (system === 'whole-sign') {
    const start = Math.floor(asc / 30) * 30;
    return Array.from({ length: 12 }, (_, i) => norm360(start + i * 30));
  }
  if (system === 'equal') {
    return Array.from({ length: 12 }, (_, i) => norm360(asc + i * 30));
  }
  if (system === 'placidus') {
    const c11 = placidusCusp(ramc, eps, latitude, 1 / 3, true);
    const c12 = placidusCusp(ramc, eps, latitude, 2 / 3, true);
    const c2 = placidusCusp(ramc, eps, latitude, 2 / 3, false);
    const c3 = placidusCusp(ramc, eps, latitude, 1 / 3, false);
    if (c11 !== null && c12 !== null && c2 !== null && c3 !== null) {
      const cusps = new Array<number>(12);
      cusps[0] = asc; cusps[1] = c2; cusps[2] = c3; cusps[3] = norm360(mc + 180);
      cusps[9] = mc; cusps[10] = c11; cusps[11] = c12;
      cusps[4] = norm360(c11 + 180); cusps[5] = norm360(c12 + 180);
      cusps[6] = norm360(asc + 180); cusps[7] = norm360(c2 + 180); cusps[8] = norm360(c3 + 180);
      return cusps;
    }
    // Placidus is undefined near the poles: fall back to Porphyry.
  }
  // Porphyry: trisect each quadrant along the ecliptic.
  const ic = norm360(mc + 180);
  const q1 = norm360(ic - asc); // asc → ic
  const q2 = norm360(norm360(asc + 180) - ic);
  const cusps = new Array<number>(12);
  cusps[0] = asc;
  cusps[1] = norm360(asc + q1 / 3);
  cusps[2] = norm360(asc + (2 * q1) / 3);
  cusps[3] = ic;
  cusps[4] = norm360(ic + q2 / 3);
  cusps[5] = norm360(ic + (2 * q2) / 3);
  for (let i = 0; i < 6; i++) cusps[i + 6] = norm360(cusps[i] + 180);
  return cusps;
}

/** House number (1–12) for a longitude given cusps. */
export function houseOf(longitude: number, cusps: number[]): number {
  const lon = norm360(longitude);
  for (let i = 0; i < 12; i++) {
    const start = cusps[i];
    const end = cusps[(i + 1) % 12];
    const span = norm360(end - start);
    if (norm360(lon - start) < span) return i + 1;
  }
  return 1;
}
