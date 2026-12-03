import { PlanetId, angleDiff } from './constants';

export type AspectType = 'conjunction' | 'sextile' | 'square' | 'trine' | 'opposition';

export const ASPECTS: { type: AspectType; angle: number; orb: number; glyph: string; nature: 'easy' | 'hard' | 'neutral' }[] = [
  { type: 'conjunction', angle: 0, orb: 8, glyph: '☌', nature: 'neutral' },
  { type: 'sextile', angle: 60, orb: 4, glyph: '⚹', nature: 'easy' },
  { type: 'square', angle: 90, orb: 7, glyph: '□', nature: 'hard' },
  { type: 'trine', angle: 120, orb: 7, glyph: '△', nature: 'easy' },
  { type: 'opposition', angle: 180, orb: 8, glyph: '☍', nature: 'hard' },
];

export interface Aspect {
  a: PlanetId;
  b: PlanetId;
  type: AspectType;
  orb: number;
  exact: number;
  nature: 'easy' | 'hard' | 'neutral';
  glyph: string;
}

export function findAspect(lonA: number, lonB: number, orbScale = 1) {
  const sep = Math.abs(angleDiff(lonA, lonB));
  for (const asp of ASPECTS) {
    const orb = Math.abs(sep - asp.angle);
    if (orb <= asp.orb * orbScale) return { ...asp, orb };
  }
  return null;
}

export function aspectsBetween(
  setA: { id: PlanetId; longitude: number }[],
  setB: { id: PlanetId; longitude: number }[],
  { sameSet = false, orbScale = 1 }: { sameSet?: boolean; orbScale?: number } = {},
): Aspect[] {
  const out: Aspect[] = [];
  setA.forEach((pa, i) => {
    setB.forEach((pb, j) => {
      if (sameSet && j <= i) return;
      if ((pa.id === 'Rahu' && pb.id === 'Ketu') || (pa.id === 'Ketu' && pb.id === 'Rahu')) return;
      const hit = findAspect(pa.longitude, pb.longitude, orbScale);
      if (hit) {
        out.push({ a: pa.id, b: pb.id, type: hit.type, orb: hit.orb, exact: hit.angle, nature: hit.nature, glyph: hit.glyph });
      }
    });
  });
  return out.sort((x, y) => x.orb - y.orb);
}
