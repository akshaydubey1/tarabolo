// Left sidebar for laptops and desktops (1024 px and wider). Shown on every signed-in page,
// so the whole web app keeps one desktop navigation; phones use the bottom tab bar instead.
import { router, usePathname } from 'expo-router';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { EMBLEM_GOLD_URI } from '@/lib/brandData';
import { useT } from '@/lib/i18n';
import type { StrKey } from '@/lib/i18n';
import { SIDEBAR_W } from '@/lib/layout';
import { EXPERTS_ENABLED } from '@/lib/release';
import { C, DAYPART } from '@/theme';

const MAIN = [
  { href: '/', label: 'tabToday', icon: '☀︎' },
  { href: '/chart', label: 'tabChart', icon: '◎' },
  { href: '/match', label: 'tabMatch', icon: '♡' },
  { href: '/ask', label: 'tabAsk', icon: '✦' },
  ...(EXPERTS_ENABLED ? [{ href: '/experts', label: 'tabExperts', icon: '☊' }] : []),
] as const;
const MORE = [
  { href: '/panchang', label: 'panchang', icon: '☾' },
  { href: '/calendars', label: 'calendars', icon: '▦' },
  { href: '/vastu', label: 'vastu', icon: '⌂' },
  { href: '/profiles', label: 'profiles', icon: '☺' },
  { href: '/settings', label: 'settings', icon: '⚙︎' },
] as const;

/** react-native-web adds `hovered` to Pressable state; native never sets it. */
const isHovered = (st: object) => !!(st as { hovered?: boolean }).hovered;
const GREETING = { day: 'A sunlit day', evening: 'Evening sky', night: 'Night sky' } as const;

function Item({ href, label, icon, active }: { href: string; label: string; icon: string; active: boolean }) {
  return (
    <Pressable onPress={() => router.push(href as never)} accessibilityRole="link" accessibilityState={{ selected: active }} accessibilityLabel={label}
      style={(st) => [styles.item, active ? styles.on : isHovered(st) ? styles.hover : null]}>
      <Text style={[styles.icon, active && { color: C.gold }]}>{icon}</Text>
      <Text style={[styles.label, active && { color: C.gold }]}>{label}</Text>
    </Pressable>
  );
}

export function SideNav() {
  const { t } = useT();
  const path = usePathname() || '/';
  const isActive = (href: string) => (href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`));
  return (
    <View style={styles.bar} accessibilityRole="navigation">
      <Pressable onPress={() => router.push('/')} accessibilityRole="link" accessibilityLabel="Tara Bolo" style={styles.brand}>
        <Image source={{ uri: EMBLEM_GOLD_URI }} style={{ width: 36, height: 36 }} resizeMode="contain" />
        <View>
          <Text style={styles.name}>Tara Bolo</Text>
          <Text style={styles.tag}>Sitaron Ki Suno</Text>
        </View>
      </Pressable>
      <View style={{ gap: 2 }}>{MAIN.map((m) => <Item key={m.href} href={m.href} label={t(m.label as StrKey)} icon={m.icon} active={isActive(m.href)} />)}</View>
      <View style={styles.sep} />
      <View style={{ gap: 2 }}>{MORE.map((m) => <Item key={m.href} href={m.href} label={t(m.label as StrKey)} icon={m.icon} active={isActive(m.href)} />)}</View>
      <View style={{ flex: 1 }} />
      <Text style={styles.foot}>{GREETING[DAYPART]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { width: SIDEBAR_W, paddingHorizontal: 14, paddingTop: 22, paddingBottom: 18, borderRightWidth: 1, borderRightColor: C.line, backgroundColor: C.glass },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, marginBottom: 22 },
  name: { color: C.gold, fontSize: 19, fontWeight: '700' },
  tag: { color: C.faint, fontSize: 14 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10 },
  on: { backgroundColor: C.select },
  hover: { backgroundColor: C.hover },
  icon: { fontSize: 18, width: 22, textAlign: 'center', color: C.faint },
  label: { fontSize: 15, color: C.text, fontWeight: '600' },
  sep: { height: 1, backgroundColor: C.line, marginVertical: 14, marginHorizontal: 8 },
  foot: { color: C.faint, fontSize: 15, paddingHorizontal: 12 },
});
