// Planetary positions from astronomy-engine (MIT; VSOP87/ELP-based, ~1 arcminute accuracy).
import * as Astronomy from 'astronomy-engine';
import { PlanetId, norm360 } from './constants';
import { centuriesSinceJ2000, julianDay } from './time';

const BODY: Partial<Record<PlanetId, Astronomy.Body>> = {
  Sun: Astronomy.Body.Sun,
  Moon: Astronomy.Body.Moon,
  Mercury: Astronomy.Body.Mercury,
  Venus: Astronomy.Body.Venus,
  Mars: Astronomy.Body.Mars,
  Jupiter: Astronomy.Body.Jupiter,
  Saturn: Astronomy.Body.Saturn,
  Uranus: Astronomy.Body.Uranus,
  Neptune: Astronomy.Body.Neptune,
  Pluto: Astronomy.Body.Pluto,
};

/** Mean lunar ascending node (Rahu), tropical, degrees. Meeus 47.7. */
export function meanNode(date: Date): number {
  const T = centuriesSinceJ2000(date);
  return norm360(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - (T ** 4) / 60616000);
}

/** Geocentric apparent tropical ecliptic longitude (true equinox of date). */
export function tropicalLongitude(planet: PlanetId, date: Date): number {
  if (planet === 'Rahu') return meanNode(date);
  if (planet === 'Ketu') return norm360(meanNode(date) + 180);
  if (planet === 'Moon') return norm360(Astronomy.EclipticGeoMoon(date).lon);
  if (planet === 'Sun') return norm360(Astronomy.SunPosition(date).elon);
  const body = BODY[planet];
  if (body === undefined) throw new Error(`Unknown planet ${planet}`);
  const vec = Astronomy.GeoVector(body, date, true);
  return norm360(Astronomy.Ecliptic(vec).elon);
}

export function eclipticLatitude(planet: PlanetId, date: Date): number {
  if (planet === 'Rahu' || planet === 'Ketu') return 0;
  if (planet === 'Moon') return Astronomy.EclipticGeoMoon(date).lat;
  if (planet === 'Sun') return Astronomy.SunPosition(date).elat;
  const vec = Astronomy.GeoVector(BODY[planet]!, date, true);
  return Astronomy.Ecliptic(vec).elat;
}

/** Daily motion in degrees/day (negative = retrograde). */
export function dailySpeed(planet: PlanetId, date: Date): number {
  if (planet === 'Rahu' || planet === 'Ketu') return -0.0529539;
  const h = 0.5; // days
  const a = tropicalLongitude(planet, new Date(date.getTime() - h * 86400000));
  const b = tropicalLongitude(planet, new Date(date.getTime() + h * 86400000));
  let d = b - a;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d / (2 * h);
}

/** True obliquity of the ecliptic (degrees): IAU mean obliquity + main nutation term. */
export function obliquity(date: Date): number {
  const T = centuriesSinceJ2000(date);
  const eps0 = 23.43929111 - (46.815 * T + 0.00059 * T * T - 0.001813 * T * T * T) / 3600;
  const omega = (125.04452 - 1934.136261 * T) * (Math.PI / 180);
  return eps0 + 0.00256 * Math.cos(omega);
}

/** Local apparent sidereal time in degrees. */
export function localSiderealDegrees(date: Date, longitude: number): number {
  return norm360(Astronomy.SiderealTime(date) * 15 + longitude);
}

export type Ayanamsa = 'lahiri' | 'raman' | 'krishnamurti';

/**
 * Ayanamsa in degrees. Lahiri (Chitrapaksha) anchored at 23°51′11″ on J2000 and moved by the
 * general precession rate (50.2879″/yr + 0.000222″/yr²). Matches published Lahiri values to ~0.01°
 * over 1900–2100. Raman and KP are constant offsets from Lahiri.
 */
export function ayanamsa(date: Date, kind: Ayanamsa = 'lahiri'): number {
  const years = (julianDay(date) - 2451545.0) / 365.25;
  const lahiri = 23.85306 + (50.2879 * years + 0.000111 * years * years) / 3600;
  if (kind === 'raman') return lahiri - 1.4466;
  if (kind === 'krishnamurti') return lahiri - 0.0967;
  return lahiri;
}
