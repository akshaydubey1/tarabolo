import React from 'react';
import {
  ActivityIndicator, Image, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextInputProps, TextStyle,
  View, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useT } from '@/lib/i18n';
import { C, F, MAX_W, R, S } from '@/theme';
import { useWide } from '@/lib/layout';
import { EMBLEM_GOLD_URI } from '@/lib/brandData';

/** A page. On wide screens (laptop/desktop) it gets roomier padding and a wider column; `width="wide"`
 *  lets dashboard-style pages use two columns (see Columns). Phones are unchanged. */
export function Screen({ children, scroll = true, padBottom = 110, width = 'normal' }: { children: React.ReactNode; scroll?: boolean; padBottom?: number; width?: 'normal' | 'wide' | 'auth' }) {
  const wide = useWide();
  if (wide && width === 'auth') {
    // Sign-in and first-time setup on a computer: brand panel on the left, the form on the right.
    return (
      <SafeAreaView style={[styles.screen, { flexDirection: 'row' }]} edges={['top']}>
        <AuthPanel />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingVertical: 56, paddingHorizontal: S.xl }} keyboardShouldPersistTaps="handled">
          <View style={{ width: '100%', maxWidth: 460, alignSelf: 'center' }}>{children}</View>
        </ScrollView>
      </SafeAreaView>
    );
  }
  const inner = <View style={[styles.inner, wide && { maxWidth: width === 'wide' ? 1160 : 820, paddingHorizontal: S.xl, paddingTop: S.xl }]}>{children}</View>;
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {scroll ? (
        <ScrollView contentContainerStyle={{ paddingBottom: wide ? Math.min(padBottom, 56) : padBottom }} keyboardShouldPersistTaps="handled">
          {inner}
        </ScrollView>
      ) : inner}
    </SafeAreaView>
  );
}

/** The left half of the desktop sign-in page: emblem, tagline and what the app does. */
function AuthPanel() {
  const { t } = useT();
  const points = [t('authPoint1'), t('authPoint2'), t('authPoint3')];
  return (
    <View style={styles.authPanel}>
      <View style={{ maxWidth: 440 }}>
        <Image source={{ uri: EMBLEM_GOLD_URI }} style={{ width: 84, height: 84, marginBottom: S.xl }} resizeMode="contain" />
        <Text style={styles.authTitle}>सितारों की सुनो,{'\n'}अपनी राह चुनो</Text>
        <Text style={styles.authRoman}>Sitaron ki suno, apni raah chuno</Text>
        <View style={{ marginTop: S.xxl, gap: S.md }}>
          {points.map((p) => (
            <View key={p} style={{ flexDirection: 'row', gap: S.md, alignItems: 'flex-start' }}>
              <Text style={{ color: C.gold, fontSize: 16, lineHeight: 24 }}>✦</Text>
              <Text style={{ color: C.text, fontSize: 16, lineHeight: 24, flex: 1 }}>{p}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/** Two columns on wide screens (main ~60%, side ~40%); one column, main first, on phones. */
export function Columns({ main, side }: { main: React.ReactNode; side: React.ReactNode }) {
  const wide = useWide();
  if (!wide) return <>{main}{side}</>;
  return (
    <View style={{ flexDirection: 'row', gap: S.xl, alignItems: 'flex-start' }}>
      <View style={{ flex: 3, minWidth: 0 }}>{main}</View>
      <View style={{ flex: 2, minWidth: 0 }}>{side}</View>
    </View>
  );
}

type TProps = { children: React.ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number; selectable?: boolean; testID?: string };
/** With an AI-translated language on, plain string children are translated (and cached) automatically. */
function useTx() { return useT().tx; }
function TxText({ base, ...p }: TProps & { base: TextStyle }) {
  const tx = useTx();
  const children = React.Children.map(p.children, (c) => (typeof c === 'string' ? tx(c) : c));
  return <Text {...p} style={[base, p.style]}>{children}</Text>;
}
export const H1 = (p: TProps) => <TxText {...p} base={styles.h1} />;
export const H2 = (p: TProps) => <TxText {...p} base={styles.h2} />;
export const H3 = (p: TProps) => <TxText {...p} base={styles.h3} />;
export const Body = (p: TProps) => <TxText {...p} base={styles.body} />;
export const Sub = (p: TProps) => <TxText {...p} base={styles.sub} />;
export const Label = (p: TProps) => <TxText {...p} base={styles.label} />;

export function Card({ children, style, onPress, accent }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accent?: string }) {
  const body = <View style={[styles.card, accent ? { borderColor: accent } : null, style]}>{children}</View>;
  if (!onPress) return body;
  return <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.85 }}>{body}</Pressable>;
}

export function Button({
  title, onPress, kind = 'primary', disabled, loading, style, small, testID,
}: { testID?: string; title: string; onPress?: () => void; kind?: 'primary' | 'ghost' | 'gold' | 'danger'; disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle>; small?: boolean }) {
  const bg = kind === 'primary' ? C.violet : kind === 'gold' ? C.gold : kind === 'danger' ? C.red : 'transparent';
  const fg = kind === 'gold' ? C.onGold : kind === 'ghost' ? C.text : '#fff';
  title = useTx()(title);
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={disabled || loading ? undefined : onPress}
      style={({ pressed }) => [
        styles.btn,
        small && styles.btnSmall,
        { backgroundColor: bg, borderColor: kind === 'ghost' ? C.line : bg, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        style,
      ]}>
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[styles.btnText, small && { fontSize: 13 }, { color: fg }]}>{title}</Text>}
    </Pressable>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const tx = useTx();
  return (
    <View style={styles.seg}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={[styles.segItem, on && styles.segOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <Text style={[styles.segText, on && { color: C.onGold }]}>{tx(o.label)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Pill({ text, color = C.violet }: { text: string; color?: string }) {
  text = useTx()(text);
  return (
    <View style={[styles.pill, { borderColor: color }]}>
      <Text style={[styles.pillText, { color }]}>{text}</Text>
    </View>
  );
}

export function Row({ children, style, gap = S.sm }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function KV({ k, v, vColor }: { k: string; v: string; vColor?: string }) {
  const tx = useTx();
  k = tx(k); v = tx(v);
  return (
    <View style={styles.kv}>
      <Text style={styles.kvK}>{k}</Text>
      <Text style={[styles.kvV, vColor ? { color: vColor } : null]}>{v}</Text>
    </View>
  );
}

export function ScoreBar({ label, value, max = 5, color = C.gold }: { label: string; value: number; max?: number; color?: string }) {
  return (
    <View style={{ marginVertical: 4 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={styles.sub}>{label}</Text>
        <Text style={[styles.sub, { color: C.text }]}>{Number.isInteger(value) ? value : value.toFixed(1)}/{max}</Text>
      </Row>
      <View style={styles.barBg}>
        <View style={[styles.barFg, { width: `${Math.max(2, Math.min(100, (value / max) * 100))}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

export function Field(props: TextInputProps & { label: string; hint?: string; error?: string }) {
  const { label, hint, error, style, ...rest } = props;
  return (
    <View style={{ marginBottom: S.md }}>
      <Label>{label}</Label>
      <TextInput placeholderTextColor={C.faint} style={[styles.input, error ? { borderColor: C.red } : null, style]} {...rest} />
      {error ? <Text style={[styles.sub, { color: C.red, marginTop: 4 }]}>{error}</Text> : hint ? <Text style={[styles.sub, { marginTop: 4, fontSize: 12 }]}>{hint}</Text> : null}
    </View>
  );
}

export function Section({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: S.xl }}>
      <Row style={{ justifyContent: 'space-between', marginBottom: S.sm }}>
        <H3>{title}</H3>
        {right}
      </Row>
      {children}
    </View>
  );
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: C.line, marginVertical: S.md }} />;
}

const styles = StyleSheet.create({
  authPanel: { flex: 1, maxWidth: 620, backgroundColor: C.bg2, borderRightWidth: 1, borderRightColor: C.line, justifyContent: 'center', paddingHorizontal: 56, paddingVertical: 48 },
  authTitle: { color: C.text, fontFamily: F.serif, fontSize: 44, lineHeight: 56 },
  authRoman: { color: C.gold, fontFamily: F.serif, fontStyle: 'italic', fontSize: 20, marginTop: S.md },
  screen: { flex: 1, backgroundColor: C.bg },
  inner: { width: '100%', maxWidth: MAX_W, alignSelf: 'center', paddingHorizontal: S.lg, paddingTop: S.md },
  h1: { color: C.text, fontSize: 30, fontFamily: F.serif, fontWeight: '600', letterSpacing: 0.2 },
  h2: { color: C.text, fontSize: 22, fontFamily: F.serif, fontWeight: '600' },
  h3: { color: C.text, fontSize: 17, fontWeight: '700', fontFamily: F.sans },
  body: { color: C.text, fontSize: 15, lineHeight: 22, fontFamily: F.sans },
  sub: { color: C.sub, fontSize: 13, lineHeight: 19, fontFamily: F.sans },
  label: { color: C.gold, fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', fontWeight: '700', marginBottom: 6, fontFamily: F.sans },
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: S.lg, borderWidth: 1, borderColor: C.line, marginBottom: S.md },
  btn: { borderRadius: R.pill, paddingVertical: 13, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  btnSmall: { paddingVertical: 8, paddingHorizontal: 14 },
  btnText: { fontWeight: '700', fontSize: 15, fontFamily: F.sans },
  seg: { flexDirection: 'row', backgroundColor: C.bg2, borderRadius: R.pill, padding: 4, borderWidth: 1, borderColor: C.line },
  segItem: { flex: 1, paddingVertical: 8, borderRadius: R.pill, alignItems: 'center' },
  segOn: { backgroundColor: C.gold },
  segText: { color: C.sub, fontWeight: '700', fontSize: 13, fontFamily: F.sans },
  pill: { borderWidth: 1, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' },
  pillText: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  kv: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line, gap: S.md },
  kvK: { color: C.sub, fontSize: 14, flexShrink: 0 },
  kvV: { color: C.text, fontSize: 14, fontWeight: '600', textAlign: 'right', flexShrink: 1 },
  barBg: { height: 6, borderRadius: 3, backgroundColor: C.bg2, marginTop: 4, overflow: 'hidden' },
  barFg: { height: 6, borderRadius: 3 },
  input: { borderWidth: 1, borderColor: C.line, backgroundColor: C.bg2, borderRadius: R.md, color: C.text, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
});
