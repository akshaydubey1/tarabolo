import { Redirect } from 'expo-router';
import { consentComplete } from '@tarabolo/core';
import { EXPERTS_ENABLED } from '@/lib/release';
import { TabList, TabListProps, TabSlot, TabTrigger, TabTriggerSlotProps, Tabs } from 'expo-router/ui';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/lib/i18n';
import { useApp } from '@/lib/state';
import { C, MAX_W } from '@/theme';
import { useWide } from '@/lib/layout';

const TABS = [
  { name: 'index', href: '/', label: 'tabToday', icon: '☀︎' },
  { name: 'chart', href: '/chart', label: 'tabChart', icon: '◎' },
  { name: 'match', href: '/match', label: 'tabMatch', icon: '♡' },
  { name: 'ask', href: '/ask', label: 'tabAsk', icon: '✦' },
  { name: 'experts', href: '/experts', label: 'tabExperts', icon: '☊' },
] as const;

function TabButton({ isFocused, icon, label, ref: _ref, ...props }: TabTriggerSlotProps & { icon: string; label: string }) {
  return (
    <Pressable {...props} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: !!isFocused }} accessibilityLabel={label}>
      <Text style={[styles.icon, isFocused && { color: C.gold }]}>{icon}</Text>
      <Text style={[styles.label, isFocused && { color: C.gold }]}>{label}</Text>
    </Pressable>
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
    // Laptop / desktop: navigation lives in the app-wide sidebar (components/SideNav); the tab list is
    // kept only for routing and is not shown.
    return (
      <Tabs style={{ flex: 1, backgroundColor: C.bg }}>
        <TabSlot style={{ flex: 1 }} />
        <TabList style={{ display: 'none' }}>
          {tabs.map((tab) => <TabTrigger key={tab.name} name={tab.name} href={tab.href} />)}
        </TabList>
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
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.bg2, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 8 },
  inner: { flexDirection: 'row', width: '100%', maxWidth: MAX_W, alignSelf: 'center' },
  tab: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 2 },
  icon: { fontSize: 20, color: C.faint },
  label: { fontSize: 11, color: C.faint, fontWeight: '600' },
});
