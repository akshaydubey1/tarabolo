// Western natal wheel: zodiac ring, house cusps, planets and aspect lines. Pure SVG (works on iOS, Android, web).
import React from 'react';
import Svg, { Circle, G, Line, Text as SvgText } from 'react-native-svg';
import { NatalChart, PLANET_GLYPH, SIGNS, norm360 } from '@tarabolo/engine';
import { C } from '@/theme';

const ELEMENT_COLOR = { Fire: '#F28F6B', Earth: '#9BC67A', Air: '#8EC5FF', Water: '#8B7CF6' } as const;

export function ChartWheel({ chart, size = 340, unknownLabel = 'Birth time unknown' }: { chart: NatalChart; size?: number; unknownLabel?: string }) {
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size / 2 - 4;
  const rSign = rOuter - 30;
  const rPlanet = rSign - 22;
  const rInner = rSign - 60;
  // Ascendant on the left (9 o'clock). Zodiac runs counter-clockwise.
  const asc = chart.western.ascendant ?? 0;
  const toXY = (lon: number, r: number) => {
    const a = ((180 + (lon - asc)) * Math.PI) / 180;
    return { x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) };
  };

  // Spread planets that sit too close together.
  const sorted = [...chart.western.planets].sort((a, b) => a.longitude - b.longitude);
  const placed: { id: string; lon: number; shown: number; retro: boolean }[] = [];
  for (const p of sorted) {
    let shown = p.longitude;
    const prev = placed[placed.length - 1];
    if (prev && norm360(shown - prev.shown) < 8) shown = prev.shown + 8;
    placed.push({ id: p.id, lon: p.longitude, shown, retro: p.retrograde });
  }

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle cx={cx} cy={cy} r={rOuter} fill={C.bg2} stroke={C.line} strokeWidth={1.5} />
      <Circle cx={cx} cy={cy} r={rSign} fill="none" stroke={C.line} />
      <Circle cx={cx} cy={cy} r={rInner} fill={C.bg} stroke={C.line} />

      {SIGNS.map((s, i) => {
        const start = i * 30;
        const a = toXY(start, rOuter);
        const b = toXY(start, rSign);
        const mid = toXY(start + 15, (rOuter + rSign) / 2);
        return (
          <G key={s.name}>
            <Line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={C.line} />
            <SvgText x={mid.x} y={mid.y + 6} fontSize={17} fill={ELEMENT_COLOR[s.element]} textAnchor="middle">{s.glyph + '\uFE0E'}</SvgText>
          </G>
        );
      })}

      {chart.western.cusps?.map((cusp, i) => {
        const a = toXY(cusp, rSign);
        const b = toXY(cusp, rInner);
        const isAngle = i === 0 || i === 3 || i === 6 || i === 9;
        const num = toXY(cusp + norm360((chart.western.cusps![(i + 1) % 12]) - cusp) / 2, rInner - 12);
        return (
          <G key={`h${i}`}>
            <Line x1={a.x} y1={a.y} x2={isAngle ? cx + (b.x - cx) * 0 : b.x} y2={isAngle ? cy + (b.y - cy) * 0 : b.y}
              stroke={isAngle ? C.gold : C.line} strokeWidth={isAngle ? 1.4 : 0.8} opacity={isAngle ? 0.9 : 1} />
            <SvgText x={num.x} y={num.y + 4} fontSize={9} fill={C.faint} textAnchor="middle">{i + 1}</SvgText>
          </G>
        );
      })}

      {chart.western.aspects
        .filter((a) => a.type !== 'conjunction' && a.orb < 5)
        .map((asp, i) => {
          const pa = chart.western.planets.find((p) => p.id === asp.a)!;
          const pb = chart.western.planets.find((p) => p.id === asp.b)!;
          const A = toXY(pa.longitude, rInner - 24);
          const B = toXY(pb.longitude, rInner - 24);
          const col = asp.nature === 'easy' ? C.teal : C.rose;
          return <Line key={`a${i}`} x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={col} strokeWidth={asp.nature === 'easy' ? 1 : 1.2} strokeDasharray={asp.nature === 'easy' ? undefined : '4 3'} opacity={0.75} />;
        })}

      {placed.map((p) => {
        const pos = toXY(p.shown, rPlanet);
        const tick1 = toXY(p.lon, rSign);
        const tick2 = toXY(p.lon, rSign - 6);
        return (
          <G key={p.id}>
            <Line x1={tick1.x} y1={tick1.y} x2={tick2.x} y2={tick2.y} stroke={C.gold} strokeWidth={1.5} />
            <SvgText x={pos.x} y={pos.y + 6} fontSize={16} fill={p.id === 'Sun' || p.id === 'Moon' ? C.gold : C.text} textAnchor="middle">
              {PLANET_GLYPH[p.id as keyof typeof PLANET_GLYPH]}
            </SvgText>
            {p.retro ? <SvgText x={pos.x + 9} y={pos.y + 11} fontSize={7} fill={C.rose}>R</SvgText> : null}
          </G>
        );
      })}

      {chart.western.ascendant !== null ? (
        <SvgText x={4} y={cy - 6} fontSize={10} fill={C.gold} fontWeight="bold">ASC</SvgText>
      ) : (
        <SvgText x={cx} y={cy + 4} fontSize={11} fill={C.faint} textAnchor="middle">{unknownLabel}</SvgText>
      )}
    </Svg>
  );
}
