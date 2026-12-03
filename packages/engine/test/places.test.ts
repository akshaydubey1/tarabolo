import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { PlacesMeta, parseShard, searchShard, shardFor, timeZoneAt } from '../src';

const require = createRequire(import.meta.url);
const meta: PlacesMeta = require('@tarabolo/geo-data/data/meta.json');
const shardDir = require.resolve('@tarabolo/geo-data/data/meta.json').replace(/meta\.json$/, 'shards/');
const cache = new Map<string, ReturnType<typeof parseShard>>();
const search = (q: string, limit = 5, cc?: string) => {
  const l = shardFor(q)!;
  if (!cache.has(l)) cache.set(l, parseShard(readFileSync(shardDir + l + '.txt', 'utf8')));
  return searchShard(cache.get(l)!, meta, q, limit, cc);
};

describe('worldwide place search', () => {
  it('has well over 150,000 places', () => {
    expect(meta.places).toBeGreaterThan(150000);
  });
  it('finds Amravati, Maharashtra with correct coordinates and zone', () => {
    const [p] = search('Amravati');
    expect(p.label).toBe('Amravati, Maharashtra, India');
    expect(p.latitude).toBeCloseTo(20.93, 1);
    expect(p.longitude).toBeCloseTo(77.75, 1);
    expect(p.timeZone).toBe('Asia/Kolkata');
  });
  it('is case and accent insensitive, and matches while typing', () => {
    expect(search('amrav')[0].name).toBe('Amravati');
    expect(search('sao paulo')[0].name).toBe('São Paulo');
  });
  it('finds old names and aliases', () => {
    expect(search('Bombay')[0].name).toBe('Mumbai');
    expect(search('Gurgaon')[0].state).toBe('Haryana');
    expect(search('Nava Raipur')[0].state).toBe('Chhattisgarh');
  });
  it('disambiguates by population, and filters by state after a comma', () => {
    expect(search('Raipur')[0].state).toBe('Chhattisgarh');
    expect(search('Raipur, Rajasthan')[0].state).toBe('Rajasthan');
    expect(search('Springfield, Illinois')[0].state).toBe('Illinois');
    expect(search('Dallas')[0].label).toBe('Dallas, Texas, United States');
  });
  it('covers small Indian towns', () => {
    for (const q of ['Wardha', 'Yavatmal', 'Akola', 'Achalpur', 'Bhilai', 'Dhamtari']) {
      expect(search(q)[0]?.name).toBe(q);
    }
  });
  it('prefers the user region on ties', () => {
    expect(search('Hyderabad', 3, 'PK')[0].countryCode).toBe('PK');
    expect(search('Hyderabad', 3, 'IN')[0].countryCode).toBe('IN');
  });
  it('time zone from coordinates for manual entry', () => {
    expect(timeZoneAt(20.93, 77.75)).toBe('Asia/Kolkata');
    expect(timeZoneAt(32.78, -96.8)).toBe('America/Chicago');
  });
});

describe('historical city names', () => {
  it.each([['Madras', 'Chennai'], ['Calcutta', 'Kolkata'], ['Poona', 'Pune'], ['Baroda', 'Vadodara']])('%s → %s', (old, now) => {
    expect(search(old)[0].name).toBe(now);
  });
});
