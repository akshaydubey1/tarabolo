// Time handling: local birth time + place → UTC instant.

export interface BirthInput {
  /** Local calendar date, YYYY-MM-DD */
  date: string;
  /** Local clock time, HH:mm (24h). Ignored for houses/ascendant when timeKnown is false. */
  time: string;
  timeKnown?: boolean;
  latitude: number;
  longitude: number;
  /** IANA zone such as "Asia/Kolkata". Used when utcOffsetMinutes is not given. */
  timeZone?: string;
  /** Explicit offset from UTC in minutes (e.g. 330 for IST). Overrides timeZone. */
  utcOffsetMinutes?: number;
  placeName?: string;
}

/** Offset of a zone from UTC (minutes, east positive) at a given instant, via Intl. */
export function zoneOffsetMinutes(timeZone: string, at: Date): number {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const parts: Record<string, number> = {};
  for (const p of fmt.formatToParts(at)) {
    if (p.type !== 'literal') parts[p.type] = Number(p.value);
  }
  const hour = parts.hour === 24 ? 0 : parts.hour;
  const wall = Date.UTC(parts.year, parts.month - 1, parts.day, hour, parts.minute, parts.second);
  return Math.round((wall - Math.floor(at.getTime() / 1000) * 1000) / 60000);
}

function parseLocal(date: string, time: string): number {
  const [y, mo, d] = date.split('-').map(Number);
  const [h, mi] = (time || '12:00').split(':').map(Number);
  if ([y, mo, d, h, mi].some((v) => Number.isNaN(v))) {
    throw new Error(`Invalid date/time: ${date} ${time}`);
  }
  return Date.UTC(y, mo - 1, d, h, mi, 0);
}

/** Convert local wall-clock birth data to a UTC Date, handling DST. */
export function birthToUtc(b: BirthInput): Date {
  const wall = parseLocal(b.date, b.timeKnown === false ? '12:00' : b.time);
  if (typeof b.utcOffsetMinutes === 'number') {
    return new Date(wall - b.utcOffsetMinutes * 60000);
  }
  if (b.timeZone) {
    try {
      const off1 = zoneOffsetMinutes(b.timeZone, new Date(wall));
      let t = wall - off1 * 60000;
      const off2 = zoneOffsetMinutes(b.timeZone, new Date(t));
      if (off2 !== off1) t = wall - off2 * 60000;
      return new Date(t);
    } catch {
      // Fall through to solar-time estimate if Intl lacks zone data on this runtime.
    }
  }
  // Last resort: local mean time from longitude.
  return new Date(wall - Math.round((b.longitude / 15) * 60) * 60000);
}

export function utcOffsetFor(b: BirthInput): number {
  if (typeof b.utcOffsetMinutes === 'number') return b.utcOffsetMinutes;
  const utc = birthToUtc(b);
  const wall = parseLocal(b.date, b.timeKnown === false ? '12:00' : b.time);
  return Math.round((wall - utc.getTime()) / 60000);
}

/** Julian Day (UT) from a JS Date. */
export function julianDay(d: Date): number {
  return d.getTime() / 86400000 + 2440587.5;
}

/** Julian centuries since J2000.0 */
export function centuriesSinceJ2000(d: Date): number {
  return (julianDay(d) - 2451545.0) / 36525;
}

export function addDays(d: Date, days: number): Date {
  return new Date(d.getTime() + days * 86400000);
}

/** Format a Date as local wall time in a fixed UTC offset (minutes). */
export function formatInOffset(d: Date, offsetMinutes: number): string {
  const t = new Date(d.getTime() + offsetMinutes * 60000);
  const hh = String(t.getUTCHours()).padStart(2, '0');
  const mm = String(t.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function isoDate(d: Date, offsetMinutes = 0): string {
  const t = new Date(d.getTime() + offsetMinutes * 60000);
  return t.toISOString().slice(0, 10);
}
