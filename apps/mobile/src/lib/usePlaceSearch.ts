import { useEffect, useRef, useState } from 'react';
import {
  CITIES, ParsedShard, Place, PlacesMeta, normalizePlace, parseShard, searchShard, shardFor,
} from '@tarabolo/engine';
import type { Region } from '@tarabolo/core';
import { loadMeta, loadShardText } from './places';

const REGION_COUNTRY: Record<Region, string | undefined> = { IN: 'IN', US: 'US', UK: 'GB', GLOBAL: undefined };
const shardCache = new Map<string, Promise<ParsedShard>>();

function shard(letter: string) {
  let p = shardCache.get(letter);
  if (!p) {
    p = loadShardText(letter).then(parseShard);
    p.catch(() => shardCache.delete(letter));
    shardCache.set(letter, p);
  }
  return p;
}

/** Instant results from the small built-in list while the full index loads (or if it can't load). */
function quickResults(q: string): Place[] {
  const n = normalizePlace(q.split(',')[0] ?? '');
  if (!n) return [];
  return CITIES.filter((c) => normalizePlace(c.name).startsWith(n)).slice(0, 5).map((c) => ({
    name: c.name, state: '', country: c.country, countryCode: '', latitude: c.latitude, longitude: c.longitude,
    timeZone: c.timeZone, population: 0, label: `${c.name}, ${c.country}`,
  }));
}

export function usePlaceSearch(query: string, region: Region, limit = 8) {
  const [results, setResults] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [total, setTotal] = useState<number | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    loadMeta().then((m: PlacesMeta) => setTotal(m.places)).catch(() => {});
  }, []);

  useEffect(() => {
    const id = ++seq.current;
    const letter = shardFor(query);
    if (!letter || normalizePlace(query).length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setResults((prev) => (prev.length ? prev : quickResults(query)));
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const [m, s] = await Promise.all([loadMeta(), shard(letter)]);
        if (id !== seq.current) return;
        setResults(searchShard(s, m, query, limit, REGION_COUNTRY[region]));
        setError('');
      } catch {
        if (id !== seq.current) return;
        setResults(quickResults(query));
        setError('offline');
      } finally {
        if (id === seq.current) setLoading(false);
      }
    }, 150);
    return () => clearTimeout(t);
  }, [query, region, limit]);

  return { results, loading, error, total };
}
