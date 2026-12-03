// The roadmap as a handwritten-style letter on paper, in the reader's language.
import React, { useMemo, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import type { AstroMode, NatalChart } from '@tarabolo/engine';
import { roadmapLetter, Region } from '@tarabolo/core';
import { HAND, HAND_BOLD } from '@/lib/fonts';
import { useT } from '@/lib/i18n';
import { R, S } from '@/theme';

const INK = '#2C2452';
const PAPER = '#FBF5E8';

export function RoadmapLetter({ chart, mode, name, region, onAsk }: { chart: NatalChart; mode: AstroMode; name: string; region: Region; onAsk: () => void }) {
  const { t, lang, tx, extra } = useT();
  const [open, setOpen] = useState(false);
  const letter = useMemo(() => roadmapLetter(chart, mode, name, new Date(), lang, region), [chart, mode, name, lang, region]);
  // Kalam covers Latin and Devanagari; other scripts use the system font so nothing renders as boxes.
  const handOk = !extra || extra.script === 'Latin' || extra.script === 'Devanagari';
  const hand = handOk ? { fontFamily: HAND } : null;
  const handBold = handOk ? { fontFamily: HAND_BOLD, fontWeight: Platform.OS === 'web' ? ('700' as const) : undefined } : { fontWeight: '700' as const };
  const p = (s: string) => tx(s);
  const shown = open ? letter.paragraphs : letter.paragraphs.slice(0, 2);
  const body = { color: INK, fontSize: handOk ? 17 : 15, lineHeight: handOk ? 27 : 24, ...hand };
  return (
    <View testID="roadmap-letter" style={{
      backgroundColor: PAPER, borderRadius: R.md, padding: S.lg, paddingTop: S.xl,
      shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3,
      borderLeftWidth: 3, borderLeftColor: '#E7B8B0',
    }}>
      <Text style={{ color: INK, fontSize: handOk ? 20 : 17, marginBottom: S.md, ...handBold }}>{p(letter.salutation)}</Text>
      {shown.map((para, i) => <Text key={i} style={[body, { marginBottom: S.md }]}>{p(para)}</Text>)}
      {open ? (
        <>
          <Text style={[body, { marginBottom: S.lg }]}>{p(letter.closing)}</Text>
          <Text style={body}>{p(letter.blessing)}</Text>
          <Text style={{ color: INK, fontSize: handOk ? 22 : 17, marginTop: 2, ...handBold }}>{letter.signature} ✦</Text>
          <Text style={{ color: '#8A7FA8', fontSize: 11, marginTop: S.sm }}>{p(letter.note)}</Text>
        </>
      ) : null}
      <View style={{ flexDirection: 'row', gap: S.sm, marginTop: S.sm, flexWrap: 'wrap' }}>
        <Pressable onPress={() => setOpen((v) => !v)} accessibilityRole="button" style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: R.pill, borderWidth: 1, borderColor: '#CDBFA3' }}>
          <Text style={{ color: INK, fontWeight: '700' }}>{open ? t('foldLetter') : t('readFullLetter')}</Text>
        </Pressable>
        <Pressable onPress={onAsk} accessibilityRole="button" style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: R.pill, backgroundColor: INK }}>
          <Text style={{ color: PAPER, fontWeight: '700' }}>{t('tabAsk')}</Text>
        </Pressable>
      </View>
    </View>
  );
}
