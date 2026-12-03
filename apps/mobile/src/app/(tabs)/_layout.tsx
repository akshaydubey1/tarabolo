import { Redirect, router } from 'expo-router';
import { consentComplete } from '@tarabolo/core';
import { EXPERTS_ENABLED } from '@/lib/release';
import { TabList, TabListProps, TabSlot, TabTrigger, TabTriggerSlotProps, Tabs } from 'expo-router/ui';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/lib/i18n';
import { useApp } from '@/lib/state';
import { C, MAX_W } from '@/theme';
import { SIDEBAR_W, useWide } from '@/lib/layout';
import { EMBLEM_DATA_URI } from '@/lib/brandData';

const TABS = [
  { name: 'index', href: '/', label: 'tabToday', icon: '☀︎' },
  { name: 'chart', href: '/chart', label: 'tabChart', icon: '◎' },
  { name: 'match', href: '/match', label: 'tabMatch', icon: '♡' },
  { name: 'ask', href: '/ask', label: 'tabAsk', icon: '✦' },
  { name: 'experts', href: '/experts', label: 'tabExperts', icon: '☊' },
] as const;

/** react-native-web adds `hovered` to Pressable state; native never sets it. */
const isHovered = (st: object) => !!(st as { hovered?: boolean }).hovered;

function TabButton({ isFocused, icon, label, wide, ref: _ref, ...props }: TabTriggerSlotProps & { icon: string; label: string; wide?: boolean }) {
  if (wide) {
    return (
      <Pressable {...props} accessibilityRole="tab" accessibilityState={{ selected: !!isFocused }} accessibilityLabel={label}
        style={(st) => [styles.side, isFocused ? styles.sideOn : isHovered(st) ? styles.sideHover : null]}>
        <Text style={[styles.sideIcon, isFocused && { color: C.gold }]}>{icon}</Text>
        <Text style={[styles.sideLabel, isFocused && { color: C.gold }]}>{label}</Text>
      </Pressable>
    );
  }
  return (
    <Pressable {...props} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: !!isFocused }} accessibilityLabel={label}>
      <Text style={[styles.icon, isFocused && { color: C.gold }]}>{icon}</Text>
      <Text style={[styles.label, isFocused && { color: C.gold }]}>{label}</Text>
    </Pressable>
  );
}

/** Pages outside the tabs, reachable from the sidebar on wide screens. */
const MORE = [
  { href: '/panchang', label: 'panchang', icon: '☾' },
  { href: '/calendars', label: 'calendars', icon: '▦' },
  { href: '/vastu', label: 'vastu', icon: '⌂' },
  { href: '/profiles', label: 'profiles', icon: '☺' },
  { href: '/settings', label: 'settings', icon: '⚙︎' },
] as const;

function SideBar({ children, style: _style, ...rest }: TabListProps) {
  const { t } = useT();
  return (
    <View {...rest} style={styles.sidebar}>
      <Pressable onPress={() => router.push('/')} accessibilityRole="link" accessibilityLabel="Tara Bolo" style={styles.brand}>
        <Image source={{ uri: EMBLEM_DATA_URI }} style={{ width: 36, height: 36 }} resizeMode="contain" />
        <View>
          <Text style={styles.brandName}>Tara Bolo</Text>
          <Text style={styles.brandTag}>Sitaron Ki Suno</Text>
        </View>
      </Pressable>
      <View style={{ gap: 2 }}>{children}</View>
      <View style={styles.sep} />
      <View style={{ gap: 2 }}>
        {MORE.map((m) => (
          <Pressable key={m.href} onPress={() => router.push(m.href)} accessibilityRole="link"
            style={(st) => [styles.side, isHovered(st) ? styles.sideHover : null]}>
            <Text style={styles.sideIcon}>{m.icon}</Text>
            <Text style={styles.sideLabel}>{t(m.label)}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function TabBar({ children, style: _style, ...rest }: TabListProps) {
  const insets = useSafeAreaInsets();
  return (
    <View {...rest} style={StyleSheet.flatten([styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }])}>
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

export default function TabLayout() {
  const { profiles, auth, consent } = useApp();
  const { t } = useT();
  const wide = useWide();
  if (!auth || !consentComplete(consent)) return <Redirect href="/signin" />;
  if (profiles.length === 0) return <Redirect href="/onboarding" />;
  const tabs = TABS.filter((tab) => tab.name !== 'experts' || EXPERTS_ENABLED);
  if (wide) {
    // Laptop / desktop: navigation in a left sidebar, the page beside it.
    return (
      <Tabs style={{ flex: 1, flexDirection: 'row', backgroundColor: C.bg }}>
        <TabList asChild>
          <SideBar>
            {tabs.map((tab) => (
              <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
                <TabButton icon={tab.icon} label={t(tab.label)} wide />
              </TabTrigger>
            ))}
          </SideBar>
        </TabList>
        <TabSlot style={{ flex: 1 }} />
      </Tabs>
    );
  }
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <TabList asChild>
        <TabBar>
          {tabs.map((tab) => (
            <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
              <TabButton icon={tab.icon} label={t(tab.label)} />
            </TabTrigger>
          ))}
        </TabBar>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(11,10,31,0.96)', borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8 },
  inner: { flexDirection: 'row', width: '100%', maxWidth: MAX_W, alignSelf: 'center' },
  tab: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 2 },
  icon: { fontSize: 20, color: C.faint },
  label: { fontSize: 11, color: C.faint, fontWeight: '600' },
  sidebar: { width: SIDEBAR_W, paddingHorizontal: 14, paddingTop: 22, paddingBottom: 16, borderRightWidth: 1, borderRightColor: C.line, backgroundColor: 'rgba(11,10,31,0.6)' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, marginBottom: 22 },
  brandName: { color: C.gold, fontSize: 19, fontWeight: '700' },
  brandTag: { color: C.faint, fontSize: 11 },
  side: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10 },
  sideOn: { backgroundColor: 'rgba(216,178,106,0.12)' },
  sideHover: { backgroundColor: 'rgba(255,255,255,0.05)' },
  sideIcon: { fontSize: 18, width: 22, textAlign: 'center', color: C.faint },
  sideLabel: { fontSize: 15, color: C.text, fontWeight: '600' },
  sep: { height: 1, backgroundColor: C.line, marginVertical: 14, marginHorizontal: 8 },
});
