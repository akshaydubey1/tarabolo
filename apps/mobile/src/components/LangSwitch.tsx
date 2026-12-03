// One-tap switch between the three primary languages, shown at the top of the main screens.
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Lang } from '@tarabolo/engine';
import { extraLang } from '@tarabolo/core';
import { router } from 'expo-router';
import { useApp } from '@/lib/state';
import { C, R } from '@/theme';

const OPTS: { v: Lang; label: string; a11y: string }[] = [
  { v: 'en', label: 'EN', a11y: 'English' }, { v: 'hi', label: 'हिं', a11y: 'हिंदी' }, { v: 'hinglish', label: 'Hing', a11y: 'Hinglish' },
];

export function LangSwitch() {
  const { settings, updateSettings } = useApp();
  const extra = extraLang(settings.extraLang);
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', borderRadius: R.pill, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, padding: 2 }}>
      {OPTS.map((o) => {
        const on = !settings.extraLang && settings.language === o.v;
        return (
          <Pressable key={o.v} onPress={() => updateSettings({ language: o.v, languageChosen: true, extraLang: null })} accessibilityRole="radio" accessibilityState={{ checked: on }}
            accessibilityLabel={o.a11y} hitSlop={4}
            style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: R.pill, backgroundColor: on ? C.gold : 'transparent' }}>
            <Text style={{ color: on ? '#1A1530' : C.sub, fontWeight: '800', fontSize: 12 }}>{o.label}</Text>
          </Pressable>
        );
      })}
      <Pressable onPress={() => router.push('/settings')} accessibilityRole="button" accessibilityLabel={extra ? extra.name : 'More languages'} hitSlop={4}
        style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: R.pill, backgroundColor: extra ? C.gold : 'transparent' }}>
        <Text style={{ color: extra ? '#1A1530' : C.sub, fontWeight: '800', fontSize: 12 }}>{extra ? extra.native : '+'}</Text>
      </Pressable>
    </View>
  );
}
