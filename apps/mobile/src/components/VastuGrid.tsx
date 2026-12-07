// Paintable floor-plan grid for Vastu. Tap or drag to paint cells with the selected room type.
// Faint labels show which Vastu zone each part of the drawing falls in, given the direction at the top.
import React, { useMemo, useRef, useState } from 'react';
import { Image, LayoutChangeEvent, Pressable, ScrollView, Text, View } from 'react-native';
import { Cell, Dir8, DrawnPlan, Lang, RoomType, VZone, ZONE_SHORT, roomName, zoneOfPoint } from '@tarabolo/engine';
import { C, R, S } from '@/theme';

export const ROOM_COLOR: Record<RoomType, string> = {
  entrance: '#E8C27A', living: '#5ED3C4', kitchen: '#F28C38', masterBedroom: '#8B7CF6', bedroom: '#A99CFF', pooja: '#FFE08A',
  toilet: '#9AA5B1', bathroom: '#7FB8E6', dining: '#7BD389', study: '#4FA3A5', staircase: '#C084FC', store: '#A47551',
  garage: '#6B7280', balcony: '#B5E48C', utility: '#94D2BD', ohTank: '#3A86FF', ugTank: '#2563EB', septic: '#7C5E3C',
};
export const cellColor = (c: Cell) => (c === 'empty' ? 'transparent' : c === 'outside' ? '#3B1E2A' : ROOM_COLOR[c]);
const ROOM_ABBR: Record<RoomType, string> = {
  entrance: '⌂', living: 'L', kitchen: 'K', masterBedroom: 'MB', bedroom: 'B', pooja: 'ॐ', toilet: 'WC', bathroom: 'Ba',
  dining: 'D', study: 'St', staircase: 'Sr', store: 'S', garage: 'G', balcony: 'Bl', utility: 'U', ohTank: 'OT', ugTank: 'UT', septic: 'Sp',
};

export function VastuGrid({ plan, onChange, brush, image, lang }: {
  plan: DrawnPlan; onChange: (cells: Cell[]) => void; brush: Cell; image?: string | null; lang: Lang;
}) {
  const [size, setSize] = useState(300);
  const cells = useRef(plan.cells);
  cells.current = plan.cells;
  const last = useRef(-1);
  const cs = size / plan.cols;

  const paintAt = (x: number, y: number) => {
    const cx = Math.floor(x / cs), cy = Math.floor(y / cs);
    if (cx < 0 || cy < 0 || cx >= plan.cols || cy >= plan.rows) return;
    const i = cy * plan.cols + cx;
    if (i === last.current || cells.current[i] === brush) { last.current = i; return; }
    last.current = i;
    const next = cells.current.slice();
    next[i] = brush;
    cells.current = next;
    onChange(next);
  };

  // zone label for each third of the drawing
  const labels = useMemo(() => {
    const out: { x: number; y: number; z: VZone }[] = [];
    for (let ry = 0; ry < 3; ry++) for (let rx = 0; rx < 3; rx++) {
      const x = ((rx + 0.5) * plan.cols) / 3, y = ((ry + 0.5) * plan.rows) / 3;
      out.push({ x, y, z: zoneOfPoint(x, y, plan.cols, plan.rows, plan.top) });
    }
    return out;
  }, [plan.cols, plan.rows, plan.top]);

  return (
    <View onLayout={(e: LayoutChangeEvent) => setSize(Math.min(e.nativeEvent.layout.width, 520))} style={{ width: '100%', alignItems: 'center' }}>
      <View
        accessibilityLabel="floor plan grid"
        testID="vastu-grid"
        style={{ width: size, height: size, borderRadius: R.sm, borderWidth: 2, borderColor: C.goldDim, overflow: 'hidden', backgroundColor: '#0F0E2A' }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(e) => { last.current = -1; paintAt(e.nativeEvent.locationX, e.nativeEvent.locationY); }}
        onResponderMove={(e) => paintAt(e.nativeEvent.locationX, e.nativeEvent.locationY)}
        onResponderTerminationRequest={() => false}
        onResponderRelease={() => { last.current = -1; }}
      >
        {image ? <Image source={{ uri: image }} resizeMode="stretch" style={{ position: 'absolute', width: size, height: size, opacity: 0.45 }} pointerEvents="none" /> : null}
        {labels.map((l) => (
          <Text key={`${l.x}-${l.y}`} pointerEvents="none" style={{
            position: 'absolute', left: (l.x / plan.cols) * size - 30, top: (l.y / plan.rows) * size - 12, width: 60, textAlign: 'center',
            color: 'rgba(232,194,122,0.28)', fontSize: 20, fontWeight: '800',
          }}>{ZONE_SHORT[l.z][lang === 'hi' ? 1 : 0]}</Text>
        ))}
        {plan.cells.map((c, i) => {
          const x = i % plan.cols, y = Math.floor(i / plan.cols);
          return (
            <View key={i} pointerEvents="none" style={{
              position: 'absolute', left: x * cs, top: y * cs, width: cs, height: cs,
              backgroundColor: cellColor(c), opacity: c === 'empty' ? 1 : 0.85,
              borderRightWidth: 0.5, borderBottomWidth: 0.5, borderColor: C.line,
              alignItems: 'center', justifyContent: 'center',
            }}>
              {c !== 'empty' && c !== 'outside' && cs > 18 ? <Text style={{ fontSize: Math.min(11, cs / 2.4), color: '#1A1530', fontWeight: '700' }}>{ROOM_ABBR[c]}</Text> : null}
              {c === 'outside' ? <Text style={{ fontSize: 14, color: C.red }}>✕</Text> : null}
            </View>
          );
        })}
      </View>
      <Text style={{ color: C.faint, fontSize: 14, marginTop: 4 }}>{`↑ ${plan.top}`}</Text>
    </View>
  );
}

/** Horizontal palette of brushes. */
export function BrushPalette({ value, onChange, types, lang, eraser, outside }: {
  value: Cell; onChange: (c: Cell) => void; types: RoomType[]; lang: Lang; eraser: string; outside: string;
}) {
  const items: { v: Cell; label: string; color: string }[] = [
    ...types.map((t) => ({ v: t as Cell, label: roomName(t, lang), color: ROOM_COLOR[t] })),
    { v: 'outside', label: outside, color: '#7A3B52' },
    { v: 'empty', label: eraser, color: C.line },
  ];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.xs, paddingVertical: S.xs }}>
      {items.map((it) => {
        const on = it.v === value;
        return (
          <Pressable key={it.v} onPress={() => onChange(it.v)} accessibilityRole="button" accessibilityState={{ selected: on }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 7, borderRadius: R.pill,
              borderWidth: 1.5, borderColor: on ? C.gold : C.line, backgroundColor: on ? C.cardHi : C.card }}>
            <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: it.color }} />
            <Text style={{ color: C.text, fontSize: 15 }}>{it.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** 3×3 compass (north up). Used to pick a zone and to show which rooms sit where. */
export function ZonePad({ value, onPick, contents, verdictColor, verdictMark, lang }: {
  value?: VZone | null; onPick?: (z: VZone) => void; contents?: Partial<Record<VZone, string[]>>;
  verdictColor?: Partial<Record<VZone, string>>; verdictMark?: Partial<Record<VZone, string>>; lang: Lang;
}) {
  const order: VZone[] = ['NW', 'N', 'NE', 'W', 'C', 'E', 'SW', 'S', 'SE'];
  const label = (z: VZone) => ZONE_SHORT[z][lang === 'hi' ? 1 : 0];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: '100%', maxWidth: 420, alignSelf: 'center', borderWidth: 1, borderColor: C.line, borderRadius: R.md, overflow: 'hidden' }}>
      {order.map((z) => {
        const on = value === z;
        const col = verdictColor?.[z];
        return (
          <Pressable key={z} disabled={!onPick} onPress={() => onPick?.(z)} accessibilityRole={onPick ? 'button' : undefined} accessibilityLabel={z}
            style={{ width: '33.333%', minHeight: contents ? 86 : 54, padding: 6, alignItems: 'center', justifyContent: 'center',
              borderWidth: 0.5, borderColor: C.line, backgroundColor: on ? C.goldDim : col ? `${col}22` : z === 'C' ? '#1C1B44' : C.card }}>
            <Text style={{ color: on ? C.onGold : col ?? C.gold, fontWeight: '800', fontSize: 15 }}>{verdictMark?.[z] ? `${verdictMark[z]} ` : ''}{label(z)}</Text>
            {contents?.[z]?.map((n, i) => <Text key={i} numberOfLines={1} style={{ color: C.text, fontSize: 14, textAlign: 'center' }}>{n}</Text>)}
          </Pressable>
        );
      })}
    </View>
  );
}

export const DIR_OPTIONS: Dir8[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
