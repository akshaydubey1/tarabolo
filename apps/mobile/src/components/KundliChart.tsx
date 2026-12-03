// Vedic Rashi chart in North Indian (diamond, houses fixed) or South Indian (signs fixed) style.
import React from 'react';
import Svg, { G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { Lang, NatalChart, signName } from '@tarabolo/engine';
import { C } from '@/theme';

const ABBR: Record<string, string> = {
  Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke',
};
const ABBR_HI: Record<string, string> = {
  Sun: 'सू', Moon: 'चं', Mars: 'मं', Mercury: 'बु', Jupiter: 'गु', Venus: 'शु', Saturn: 'श', Rahu: 'रा', Ketu: 'के',
};
type Labels = { lagna: string; chandraLagna: string; rashi: string; lagnaUnknown: string };
const DEFAULT_LABELS: Labels = { lagna: 'Lagna', chandraLagna: 'Chandra Lagna', rashi: 'Rashi', lagnaUnknown: 'Lagna unknown' };
const LUMINARY = new Set(['Su', 'Mo', 'सू', 'चं']);

function planetsBySign(chart: NatalChart, lang: Lang) {
  const map = new Map<number, string[]>();
  for (const p of chart.vedic.planets) {
    const label = (lang === 'hi' ? ABBR_HI : ABBR)[p.id] + (p.retrograde && p.id !== 'Rahu' && p.id !== 'Ketu' ? (lang === 'hi' ? '(व)' : '(R)') : '');
    map.set(p.sign, [...(map.get(p.sign) ?? []), label]);
  }
  return map;
}

export function KundliChart({ chart, size = 320, style = 'north', lang = 'en', labels = DEFAULT_LABELS }: { chart: NatalChart; size?: number; style?: 'north' | 'south'; lang?: Lang; labels?: Labels }) {
  return style === 'south' ? <South chart={chart} size={size} lang={lang} labels={labels} /> : <North chart={chart} size={size} lang={lang} labels={labels} />;
}

function North({ chart, size, lang, labels }: { chart: NatalChart; size: number; lang: Lang; labels: Labels }) {
  const s = size;
  // Without a birth time, use the Moon sign as house 1 (Chandra Lagna).
  const lagnaSign = chart.vedic.lagnaSign ?? chart.vedic.rashi;
  const bySign = planetsBySign(chart, lang);
  const centers: [number, number][] = [
    [s / 2, s / 4], [s / 4, s / 9], [s / 9, s / 4], [s / 4, s / 2], [s / 9, (3 * s) / 4], [s / 4, (8 * s) / 9],
    [s / 2, (3 * s) / 4], [(3 * s) / 4, (8 * s) / 9], [(8 * s) / 9, (3 * s) / 4], [(3 * s) / 4, s / 2], [(8 * s) / 9, s / 4], [(3 * s) / 4, s / 9],
  ];
  return (
    <Svg width={s} height={s} viewBox={`-2 -2 ${s + 4} ${s + 4}`}>
      <Rect x={0} y={0} width={s} height={s} fill={C.bg2} stroke={C.gold} strokeWidth={1.5} />
      <Line x1={0} y1={0} x2={s} y2={s} stroke={C.goldDim} />
      <Line x1={s} y1={0} x2={0} y2={s} stroke={C.goldDim} />
      <Polygon points={`${s / 2},0 ${s},${s / 2} ${s / 2},${s} 0,${s / 2}`} fill="none" stroke={C.goldDim} />
      {centers.map(([x, y], i) => {
        const sign = (lagnaSign + i) % 12;
        const planets = bySign.get(sign) ?? [];
        const small = i !== 0 && i !== 3 && i !== 6 && i !== 9;
        return (
          <G key={i}>
            <SvgText x={x} y={y - (small ? 10 : 18)} fontSize={10} fill={C.faint} textAnchor="middle">{sign + 1}</SvgText>
            {planets.map((p, j) => (
              <SvgText key={p} x={x + (small ? 0 : ((j % 2) - 0.5) * 22)} y={y + (small ? j * 12 : Math.floor(j / 2) * 14) + 2}
                fontSize={small ? 10 : 12} fill={LUMINARY.has(p.replace(/\(.*\)/, '')) ? C.gold : C.text} textAnchor="middle" fontWeight="600">
                {p}
              </SvgText>
            ))}
            {i === 0 ? <SvgText x={x} y={y + 30} fontSize={9} fill={C.gold} textAnchor="middle">{chart.vedic.lagnaSign === null ? labels.chandraLagna : labels.lagna}</SvgText> : null}
          </G>
        );
      })}
    </Svg>
  );
}

const SOUTH_CELLS: [number, number][] = [
  [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0],
]; // index = sign (Aries=0)

function South({ chart, size, lang, labels }: { chart: NatalChart; size: number; lang: Lang; labels: Labels }) {
  const cell = size / 4;
  const bySign = planetsBySign(chart, lang);
  const lagna = chart.vedic.lagnaSign;
  return (
    <Svg width={size} height={size} viewBox={`-2 -2 ${size + 4} ${size + 4}`}>
      <Rect x={0} y={0} width={size} height={size} fill={C.bg2} stroke={C.gold} strokeWidth={1.5} />
      <Rect x={cell} y={cell} width={cell * 2} height={cell * 2} fill={C.bg} stroke={C.goldDim} />
      {SOUTH_CELLS.map(([cx, cy], sign) => {
        const x = cx * cell;
        const y = cy * cell;
        const planets = bySign.get(sign) ?? [];
        return (
          <G key={sign}>
            <Rect x={x} y={y} width={cell} height={cell} fill="none" stroke={C.goldDim} />
            <SvgText x={x + 5} y={y + 13} fontSize={9} fill={C.faint}>{signName(sign, lang, 'vedic')}</SvgText>
            {lagna === sign ? <Line x1={x} y1={y + 18} x2={x + 18} y2={y} stroke={C.gold} strokeWidth={1.5} /> : null}
            {planets.map((p, j) => (
              <SvgText key={p} x={x + cell / 2} y={y + 32 + j * 13} fontSize={12} fill={LUMINARY.has(p.replace(/\(.*\)/, '')) ? C.gold : C.text} textAnchor="middle" fontWeight="600">{p}</SvgText>
            ))}
          </G>
        );
      })}
      <SvgText x={size / 2} y={size / 2 - 4} fontSize={14} fill={C.gold} textAnchor="middle" fontWeight="600">{labels.rashi}</SvgText>
      <SvgText x={size / 2} y={size / 2 + 14} fontSize={10} fill={C.faint} textAnchor="middle">{lagna !== null ? `${labels.lagna} ${signName(lagna, lang, 'vedic')}` : labels.lagnaUnknown}</SvgText>
    </Svg>
  );
}
