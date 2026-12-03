import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { C, S } from '@/theme';
import { H2 } from './ui';

export function TopBar({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, marginBottom: S.lg }}>
      <Pressable accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={12}
        style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line }}>
        <Text style={{ color: C.text, fontSize: 18 }}>‹</Text>
      </Pressable>
      <H2 style={{ flex: 1 }}>{title}</H2>
      {right}
    </View>
  );
}
