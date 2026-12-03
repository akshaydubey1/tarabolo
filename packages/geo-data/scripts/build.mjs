// Builds the worldwide place index used for birth-place search.
// Sources: GeoNames cities1000 (CC BY 4.0, every place with 1000+ people, with time zone and population)
//          + country-state-city (ODbL; ~148k cities with state names) for state labels and smaller towns.
// Output: data/meta.json + data/shards/<letter>.txt (one shard per first letter of each search key).
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'data');
const geonames = require('cities-with-1000');
const cscCities = require('country-state-city/lib/assets/city.json');
const cscStates = require('country-state-city/lib/assets/state.json');
const cscCountries = require('country-state-city/lib/assets/country.json');
const tzlookup = require('tz-lookup');

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[‘’`´]/g, "'").replace(/[^a-z0-9' .-]/g, ' ').replace(/\s+/g, ' ').trim();
const ASCII_ONLY = /^[A-Za-z][A-Za-z .'-]{1,29}$/;
const SOUTH_ASIA = new Set(['IN', 'PK', 'BD', 'NP', 'LK', 'BT', 'MV']);

const countryName = Object.fromEntries(cscCountries.map((c) => [c.isoCode, c.name]));
const stateName = new Map(cscStates.map((s) => [`${s.countryCode}|${s.isoCode}`, s.name]));

// Index country-state-city by country + normalised name.
const cscIndex = new Map();
cscCities.forEach((c, i) => {
  const [name, cc] = c;
  const key = `${cc}|${norm(name)}`;
  if (!cscIndex.has(key)) cscIndex.set(key, []);
  cscIndex.get(key).push(i);
});

const lines = readFileSync(geonames.file, 'utf8').split('\n').filter(Boolean);
const gn = lines.map((l) => {
  const f = l.split('\t');
  return { name: f[1], ascii: f[2], alts: f[3], lat: +f[4], lon: +f[5], cc: f[8], admin1: f[10], pop: +f[14] || 0, tz: f[17] };
});

// 1. Match GeoNames places to country-state-city entries; vote admin1 code -> state name.
const votes = new Map();
const matchedCsc = new Set();
const gnState = new Array(gn.length).fill(null);
gn.forEach((g, gi) => {
  const cands = cscIndex.get(`${g.cc}|${norm(g.ascii)}`) ?? cscIndex.get(`${g.cc}|${norm(g.name)}`) ?? [];
  let best = null; let bestD = 0.35;
  for (const ci of cands) {
    const c = cscCities[ci];
    const d = Math.hypot(+c[3] - g.lat, +c[4] - g.lon);
    if (d < bestD) { bestD = d; best = ci; }
  }
  if (best !== null) {
    matchedCsc.add(best);
    const st = stateName.get(`${g.cc}|${cscCities[best][2]}`);
    if (st) {
      gnState[gi] = st;
      const vk = `${g.cc}|${g.admin1}`;
      if (!votes.has(vk)) votes.set(vk, new Map());
      votes.get(vk).set(st, (votes.get(vk).get(st) ?? 0) + 1);
    }
  }
});
const admin1ToState = new Map();
for (const [k, m] of votes) admin1ToState.set(k, [...m.entries()].sort((a, b) => b[1] - a[1])[0][0]);

// 2. Collect records. EXTRA covers new or renamed places missing from both sources.
const EXTRA = [
  ['Nava Raipur (Atal Nagar)', ['nava raipur', 'naya raipur', 'atal nagar'], 'Chhattisgarh', 'IN', 21.1606, 81.7869, 'Asia/Kolkata'],
  ['Navi Mumbai', ['navi mumbai', 'new bombay'], 'Maharashtra', 'IN', 19.0330, 73.0297, 'Asia/Kolkata'],
  ['Amaravati (Andhra Pradesh capital)', ['amaravati', 'amaravati capital'], 'Andhra Pradesh', 'IN', 16.5131, 80.5165, 'Asia/Kolkata'],
  ['Gurugram (Gurgaon)', ['gurugram', 'gurgaon'], 'Haryana', 'IN', 28.4595, 77.0266, 'Asia/Kolkata'],
];
// pop here is only a ranking weight so these show near the top, not a population figure.
const records = EXTRA.map(([display, keys, state, cc, lat, lon, tz]) => ({ display, keys, state, cc, lat, lon, tz, pop: 100000 }));
gn.forEach((g, gi) => {
  if (!g.tz) return;
  const display = SOUTH_ASIA.has(g.cc) || !g.name ? g.ascii : g.name;
  const keys = new Set([norm(display), norm(g.ascii)]);
  // Big cities keep all their Latin-script names (Bombay, Madras, Calcutta, Poona…); small places keep a few.
  const maxKeys = g.pop >= 100000 ? 40 : 6;
  for (const a of (g.alts || '').split(',')) {
    if (keys.size >= maxKeys) break;
    if (ASCII_ONLY.test(a)) keys.add(norm(a));
  }
  records.push({
    display, keys: [...keys].filter(Boolean), state: gnState[gi] ?? admin1ToState.get(`${g.cc}|${g.admin1}`) ?? '',
    cc: g.cc, lat: g.lat, lon: g.lon, tz: g.tz, pop: g.pop,
  });
});
let added = 0;
cscCities.forEach((c, ci) => {
  if (matchedCsc.has(ci)) return;
  const [name, cc, sc, latS, lonS] = c;
  const lat = +latS; const lon = +lonS;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !name) return;
  if (/\sDivision$/.test(name)) return; // administrative regions, not birth places
  let tz;
  try { tz = tzlookup(lat, lon); } catch { return; }
  records.push({ display: name, keys: [norm(name)], state: stateName.get(`${cc}|${sc}`) ?? '', cc, lat, lon, tz, pop: 0 });
  added++;
});

// 3. Dedupe exact duplicates (same display, state, country, ~1 km).
const seen = new Set();
const unique = records.filter((r) => {
  const k = `${r.cc}|${r.state}|${norm(r.display)}|${r.lat.toFixed(2)}|${r.lon.toFixed(2)}`;
  if (seen.has(k)) return false;
  seen.add(k);
  return true;
});

// 4. Write shards. Line: display|extra keys(;-sep, display key implied)|stateIdx(b36)|cc|lat|lon|tzIdx(b36)|pop(b36)
const states = [...new Set(unique.map((r) => r.state))].sort();
const tzs = [...new Set(unique.map((r) => r.tz))].sort();
const sIdx = new Map(states.map((s, i) => [s, i]));
const tIdx = new Map(tzs.map((t, i) => [t, i]));
const shards = new Map();
for (const r of unique) {
  const dk = norm(r.display);
  const extraKeys = r.keys.filter((k) => k !== dk);
  const line = [r.display.replace(/[|\n]/g, ' '), extraKeys.join(';'), sIdx.get(r.state).toString(36), r.cc, r.lat.toFixed(3), r.lon.toFixed(3), tIdx.get(r.tz).toString(36), r.pop.toString(36)].join('|');
  const letters = new Set(r.keys.map((k) => (/[a-z]/.test(k[0]) ? k[0] : '0')));
  for (const l of letters) {
    if (!shards.has(l)) shards.set(l, []);
    shards.get(l).push({ line, pop: r.pop });
  }
}
rmSync(join(out, 'shards'), { recursive: true, force: true });
mkdirSync(join(out, 'shards'), { recursive: true });
const shardSizes = {};
for (const [l, rows] of shards) {
  rows.sort((a, b) => b.pop - a.pop);
  const text = rows.map((r) => r.line).join('\n');
  writeFileSync(join(out, 'shards', `${l}.txt`), text);
  shardSizes[l] = text.length;
}
rmSync(join(out, 'native'), { recursive: true, force: true });
mkdirSync(join(out, 'native'), { recursive: true });
for (const l of shards.keys()) {
  const text = readFileSync(join(out, 'shards', `${l}.txt`), 'utf8');
  // Keep the bundled string pure ASCII (Hermes stores any string with a non-ASCII char as UTF-16, doubling it).
  // Non-ASCII chars become the 7-char text "~uXXXX"; loadShard() turns them back.
  const ascii = text.replace(/[^\x00-\x7f]/g, (ch) => `~u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`);
  writeFileSync(join(out, 'native', `${l}.js`), `// generated by scripts/build.mjs\nexport default ${JSON.stringify(ascii)};\n`);
}
const letters = [...shards.keys()].sort();
writeFileSync(join(out, 'native', 'index.js'), `// generated: lazy loader so each shard is evaluated only when first searched\n/* eslint-disable */\nconst decode = (s) => s.replace(/~u([0-9a-f]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));\nexport function loadShard(letter) {\n  switch (letter) {\n${letters.map((l) => `    case '${l}': return decode(require('./${l}.js').default);`).join('\n')}\n    default: return '';\n  }\n}\n`);
const usedCountries = [...new Set(unique.map((r) => r.cc))].sort();
const meta = {
  version: 2,
  format: 'display|extraKeys;…|stateIdx36|cc|lat|lon|tzIdx36|pop36 — display key = normalised display',
  builtAt: new Date().toISOString().slice(0, 10),
  sources: ['GeoNames cities1000 (CC BY 4.0, geonames.org)', 'country-state-city (ODbL)'],
  places: unique.length,
  countries: Object.fromEntries(usedCountries.map((c) => [c, countryName[c] ?? c])),
  states,
  timeZones: tzs,
  shards: Object.keys(shardSizes).sort(),
};
writeFileSync(join(out, 'meta.json'), JSON.stringify(meta));
console.log(`places ${unique.length} (GeoNames ${gn.length}, extra towns ${added}), shards ${shards.size}, total ${(Object.values(shardSizes).reduce((a, b) => a + b, 0) / 1e6).toFixed(1)} MB`);
