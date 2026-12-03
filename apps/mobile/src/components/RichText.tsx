// Renders AI answers: headings (## or **bold** lines or known section titles), bullets and numbered steps.
import React from 'react';
import { Text, View } from 'react-native';
import { GUIDANCE_HEADINGS } from '@tarabolo/core';
import { C } from '@/theme';

const KNOWN = new Set(Object.values(GUIDANCE_HEADINGS).flatMap((h) => [h.ahead, h.now, h.steps]).map((x) => x.toLowerCase()));

function inline(line: string, key: string) {
  // **bold** spans
  const parts = line.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <Text key={key} style={{ color: C.text, fontSize: 15, lineHeight: 22 }} selectable>
      {parts.map((p, i) => (p.startsWith('**') && p.endsWith('**')
        ? <Text key={i} style={{ fontWeight: '700' }}>{p.slice(2, -2)}</Text>
        : <Text key={i}>{p}</Text>))}
    </Text>
  );
}

export function RichText({ text }: { text: string }) {
  const lines = text.replace(/\r/g, '').split('\n');
  return (
    <View style={{ gap: 4 }}>
      {lines.map((raw, i) => {
        const line = raw.trim();
        if (!line) return <View key={i} style={{ height: 4 }} />;
        const heading = line.replace(/^#+\s*/, '').replace(/^\*\*(.+)\*\*:?$/, '$1').replace(/:$/, '');
        if (/^#+\s/.test(line) || /^\*\*[^*]+\*\*:?$/.test(line) || KNOWN.has(heading.toLowerCase())) {
          return <Text key={i} style={{ color: C.gold, fontWeight: '800', fontSize: 14, letterSpacing: 0.3, marginTop: i ? 6 : 0 }}>{heading}</Text>;
        }
        const bullet = /^[•\-*]\s+/.exec(line);
        const num = /^(\d+)[.)]\s+/.exec(line);
        if (bullet || num) {
          return (
            <View key={i} style={{ flexDirection: 'row', gap: 6, paddingRight: 4 }}>
              <Text style={{ color: C.gold, fontSize: 15, lineHeight: 22, minWidth: 16 }}>{num ? `${num[1]}.` : '•'}</Text>
              <View style={{ flex: 1 }}>{inline(line.slice((bullet ?? num)![0].length), `t${i}`)}</View>
            </View>
          );
        }
        return inline(line, `p${i}`);
      })}
    </View>
  );
}
