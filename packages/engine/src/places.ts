/// <reference path="./types/tz-lookup.d.ts" />
// Worldwide place search over the sharded gazetteer in @tarabolo/geo-data.
// Pure functions: the caller supplies shard text (loaded by fetch on web, bundled on native, or from disk on the server).
import tzlookup from 'tz-lookup';

export interface PlacesMeta {
  version: number;
  places: number;
  countries: Record<string, string>;
  states: string[];
  timeZones: string[];
  shards: string[];
}

export interface Place {
  name: string;
  state: string;
  country: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  timeZone: string;
  population: number;
  /** "Amravati, Maharashtra, India" */
  label: string;
}

interface Row { keys: string[]; line: string }
export interface ParsedShard { rows: Row[] }

export function normalizePlace(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[‘’`´]/g, "'").replace(/[^a-z0-9' .-]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Shard key for a query: first letter a–z, or "0" for anything else. */
export function shardFor(query: string): string | null {
  const q = normalizePlace(query.split(',')[0] ?? '');
  if (!q) return null;
  return /[a-z]/.test(q[0]) ? q[0] : '0';
}

export function parseShard(text: string): ParsedShard {
  const rows: Row[] = [];
  for (const line of text.split('\n')) {
    if (!line) continue;
    const bar1 = line.indexOf('|');
    const bar2 = line.indexOf('|', bar1 + 1);
    const display = line.slice(0, bar1);
    const extra = line.slice(bar1 + 1, bar2);
    const keys = [normalizePlace(display), ...(extra ? extra.split(';') : [])];
    rows.push({ keys, line });
  }
  return { rows };
}

function toPlace(line: string, meta: PlacesMeta): Place {
  const f = line.split('|');
  const state = meta.states[parseInt(f[2], 36)] ?? '';
  const country = meta.countries[f[3]] ?? f[3];
  const name = f[0];
  return {
    name,
    state,
    country,
    countryCode: f[3],
    latitude: Number(f[4]),
    longitude: Number(f[5]),
    timeZone: meta.timeZones[parseInt(f[6], 36)] ?? 'UTC',
    population: parseInt(f[7], 36) || 0,
    label: [name, state && state !== name ? state : '', country].filter(Boolean).join(', '),
  };
}

/**
 * Search one shard. Query may be "Amravati" or "Amravati, Maharashtra" / "Springfield, Illinois, US":
 * text after the first comma filters by state or country.
 * Ranking: exact name > exact alias > prefix name > prefix alias > word match, weighted by log population.
 * `preferCountry` (ISO code) breaks near-ties toward the user's region.
 */
export function searchShard(shard: ParsedShard, meta: PlacesMeta, query: string, limit = 10, preferCountry?: string): Place[] {
  const [head, ...rest] = query.split(',');
  const q = normalizePlace(head ?? '');
  if (!q) return [];
  const filters = rest.map(normalizePlace).filter(Boolean);
  const scored: { score: number; pop: number; line: string }[] = [];
  for (const row of shard.rows) {
    let s = 0;
    for (let i = 0; i < row.keys.length; i++) {
      const k = row.keys[i];
      const v = k === q ? (i === 0 ? 50 : 40) : k.startsWith(q) ? (i === 0 ? 30 : 20) : k.includes(` ${q}`) ? 10 : 0;
      if (v > s) s = v;
      if (s === 50) break;
    }
    if (!s) continue;
    if (filters.length) {
      const f = row.line.split('|');
      const hay = normalizePlace(`${meta.states[parseInt(f[2], 36)] ?? ''} ${meta.countries[f[3]] ?? ''} ${f[3]}`);
      if (!filters.every((x) => hay.includes(x))) continue;
    }
    const f = row.line.split('|');
    const pop = parseInt(f[7], 36) || 0;
    if (preferCountry && f[3] === preferCountry) s += 5;
    // Population lifts big places over tiny namesakes ("Bombay" → Mumbai, not Bombay, NY).
    scored.push({ score: s + 4 * Math.log10(pop + 1), pop, line: row.line });
  }
  scored.sort((a, b) => b.score - a.score || b.pop - a.pop);
  const out: Place[] = [];
  const seen = new Set<string>();
  for (const r of scored) {
    const p = toPlace(r.line, meta);
    const key = `${p.label}|${p.latitude.toFixed(2)}|${p.longitude.toFixed(2)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
    if (out.length >= limit) break;
  }
  return out;
}

// Time zone for arbitrary coordinates (manual entry of a village not in the list).
// tz-lookup ships a compact boundary grid (~70 KB) and needs no network.

export function timeZoneAt(latitude: number, longitude: number): string {
  try {
    return tzlookup(latitude, longitude);
  } catch {
    return 'UTC';
  }
}
