// The hero: a live North Indian Kundli of the sky over New Delhi right now, computed in the browser
// with the same engine as the app (Lahiri ayanamsa, whole-sign houses from the rising sign).
import { computeChart, computePanchang, nakshatraName, signName, tithiName, pakshaName } from '@tarabolo/engine';

const PLACE = { name: 'New Delhi', latitude: 28.6139, longitude: 77.209, timeZone: 'Asia/Kolkata' };
const ABBR: Record<string, [string, string]> = {
  Sun: ['Su', 'सू'], Moon: ['Mo', 'चं'], Mars: ['Ma', 'मं'], Mercury: ['Me', 'बु'], Jupiter: ['Ju', 'गु'],
  Venus: ['Ve', 'शु'], Saturn: ['Sa', 'श'], Rahu: ['Ra', 'रा'], Ketu: ['Ke', 'के'],
};
const NS = 'http://www.w3.org/2000/svg';

function istNow(): { date: string; time: string } {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: PLACE.timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
    .formatToParts(new Date());
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  return { date: `${g('year')}-${g('month')}-${g('day')}`, time: `${g('hour')}:${g('minute')}` };
}

function el(name: string, attrs: Record<string, string | number>, text?: string) {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (text !== undefined) e.textContent = text;
  return e;
}

function draw() {
  const host = document.getElementById('sky');
  const cap = document.getElementById('sky-caption');
  if (!host || !cap) return;
  const hi = document.documentElement.lang === 'hi';
  const now = istNow();
  const chart = computeChart({ date: now.date, time: now.time, latitude: PLACE.latitude, longitude: PLACE.longitude, timeZone: PLACE.timeZone, placeName: PLACE.name });
  const v = chart.vedic;
  const lagna = v.lagnaSign ?? v.rashi;
  const S = 360;
  const svg = el('svg', { viewBox: `-4 -4 ${S + 8} ${S + 8}`, role: 'img', 'aria-label': hi ? 'अभी नई दिल्ली के आकाश की कुंडली' : 'Kundli of the sky over New Delhi right now' });
  const g = el('g', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2, class: 'sky-lines' });
  g.append(el('rect', { x: 0, y: 0, width: S, height: S }), el('line', { x1: 0, y1: 0, x2: S, y2: S }), el('line', { x1: S, y1: 0, x2: 0, y2: S }),
    el('polygon', { points: `${S / 2},0 ${S},${S / 2} ${S / 2},${S} 0,${S / 2}` }));
  svg.append(g);
  const centers: [number, number][] = [
    [S / 2, S / 4], [S / 4, S / 9], [S / 9, S / 4], [S / 4, S / 2], [S / 9, (3 * S) / 4], [S / 4, (8 * S) / 9],
    [S / 2, (3 * S) / 4], [(3 * S) / 4, (8 * S) / 9], [(8 * S) / 9, (3 * S) / 4], [(3 * S) / 4, S / 2], [(8 * S) / 9, S / 4], [(3 * S) / 4, S / 9],
  ];
  const bySign = new Map<number, string[]>();
  for (const p of v.planets) bySign.set(p.sign, [...(bySign.get(p.sign) ?? []), ABBR[p.id][hi ? 1 : 0]]);
  centers.forEach(([x, y], i) => {
    const sign = (lagna + i) % 12;
    const small = i % 3 !== 0;
    svg.append(el('text', { x, y: y - (small ? 16 : 30), class: 'sky-num', 'text-anchor': 'middle' }, String(sign + 1)));
    const ps = bySign.get(sign) ?? [];
    const cols = ps.length > (small ? 2 : 1) ? 2 : 1;
    const rows = Math.ceil(ps.length / cols);
    const lh = small ? 15 : 19;
    ps.forEach((p, j) => {
      const px = x + (cols === 2 ? ((j % 2) - 0.5) * (small ? 26 : 32) : 0);
      const py = y + (Math.floor(j / cols) - (rows - 1) / 2) * lh + 5 + (small ? 4 : 0);
      svg.append(el('text', { x: px, y: py, class: p === 'Mo' || p === 'चं' ? 'sky-moon' : 'sky-pl', 'text-anchor': 'middle' }, p));
    });
  });
  svg.append(el('text', { x: S / 2, y: S / 4 - 48, class: 'sky-asc', 'text-anchor': 'middle' }, hi ? 'लग्न' : 'Lagna'));
  host.replaceChildren(svg);
  const lang = hi ? 'hi' : 'en';
  const pc = computePanchang(new Date(), PLACE.latitude, PLACE.longitude, 330);
  const time = new Intl.DateTimeFormat(hi ? 'hi-IN' : 'en-IN', { timeZone: PLACE.timeZone, hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'long' }).format(new Date());
  cap.textContent = hi
    ? `नई दिल्ली का आकाश, ${time}: ${signName(lagna, lang)} लग्न, चंद्रमा ${signName(v.rashi, lang)} में (${nakshatraName(v.nakshatra.index, lang)}), ${pakshaName(pc.tithi.paksha, lang)} ${tithiName(pc.tithi.index, lang)}।`
    : `The sky over New Delhi, ${time}: ${signName(lagna, lang)} rising, Moon in ${signName(v.rashi, lang)} (${nakshatraName(v.nakshatra.index, lang)}), ${pakshaName(pc.tithi.paksha, lang)} ${tithiName(pc.tithi.index, lang)}.`;
}
draw();
setInterval(draw, 5 * 60_000);
document.addEventListener('tarabolo:lang', draw);
