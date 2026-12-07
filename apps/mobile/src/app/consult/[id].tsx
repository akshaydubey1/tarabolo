import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import type { ScrollViewInstance } from 'react-native';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ASTROLOGERS, billSession, formatPrice } from '@tarabolo/core';
import { Body, Button, Card, H2, KV, Row, Sub } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { useApp } from '@/lib/state';
import { C, MAX_W, R, S } from '@/theme';

export default function Consult() {
  const { consult, sendConsultMessage, endConsult, account, config } = useApp();
  const { t } = useT();
  const [now, setNow] = useState(Date.now());
  const [text, setText] = useState('');
  const [bill, setBill] = useState<ReturnType<typeof billSession> | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  if (!consult) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg, padding: S.lg }}>
        <Body>{t('noSession')}</Body>
        <Button title={t('backToExperts')} onPress={() => router.replace('/experts')} style={{ marginTop: S.md }} />
      </SafeAreaView>
    );
  }
  const astro = ASTROLOGERS.find((a) => a.id === consult.astrologerId)!;
  const elapsed = Math.floor(((consult.endedAt ?? now) - consult.startedAt) / 1000);
  const live = billSession({
    ratePerMinute: consult.ratePerMinute, seconds: elapsed, discountPct: consult.discountPct,
    freeMinutes: consult.freeMinutes, commissionPct: config.marketplace.platformCommissionPct,
  });
  const money = (n: number) => formatPrice({ amount: n, currency: account.currency });
  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
  const lowBalance = !consult.endedAt && live.charged > account.wallet;

  const finish = async () => setBill(await endConsult());

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flex: 1, width: '100%', maxWidth: MAX_W, alignSelf: 'center' }}>
          <Row style={{ padding: S.lg, justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: C.line }}>
            <Row>
              <Text style={{ fontSize: 28 }}>{astro.avatar}</Text>
              <View>
                <Text style={{ color: C.text, fontWeight: '700', fontSize: 16 }}>{astro.name}</Text>
                <Sub>{consult.endedAt ? t('sessionEnded') : t('liveChat')} · {money(consult.ratePerMinute)}{t('perMin')}</Sub>
              </View>
            </Row>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: C.gold, fontWeight: '800', fontSize: 18 }}>{mmss}</Text>
              <Sub style={{ fontSize: 14 }}>{live.freeMinutesUsed > 0 && live.charged === 0 ? t('freeMinutes') : money(live.charged)}</Sub>
            </View>
          </Row>

          {bill ? (
            <View style={{ padding: S.lg }}>
              <Card accent={C.gold}>
                <H2>{t('sessionSummary')}</H2>
                <KV k={t('duration')} v={mmss} />
                <KV k={t('freeUsed')} v={String(bill.freeMinutesUsed)} />
                <KV k={t('billable')} v={String(bill.billableMinutes)} />
                <KV k={t('gross')} v={money(bill.gross)} />
                {bill.discount > 0 ? <KV k={t('memberDiscount')} v={`−${money(bill.discount)}`} vColor={C.green} /> : null}
                <KV k={t('charged')} v={money(bill.charged)} vColor={C.gold} />
                <KV k={t('walletBalance')} v={money(account.wallet)} />
                <Sub style={{ marginTop: S.sm, fontSize: 14 }}>{t('split', { a: money(bill.astrologerEarning), name: astro.name, p: money(bill.platformEarning) })}</Sub>
              </Card>
              <Button title={t('done')} kind="gold" onPress={() => router.replace('/experts')} />
            </View>
          ) : (
            <>
              <ScrollView ref={scroll} contentContainerStyle={{ padding: S.lg }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
                {consult.messages.map((m, i) => (
                  <View key={i} style={{ alignSelf: m.from === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%', marginBottom: S.md,
                    backgroundColor: m.from === 'user' ? C.violet : C.card, borderRadius: R.lg, padding: S.md, borderWidth: m.from === 'user' ? 0 : 1, borderColor: C.line }}>
                    <Text style={{ color: C.text, fontSize: 15, lineHeight: 22 }}>{m.text === '__greeting__' ? t('astroGreeting', { name: astro.name }) : m.text}</Text>
                  </View>
                ))}
                <Sub style={{ textAlign: 'center', fontSize: 14 }}>{t('simulated')}</Sub>
              </ScrollView>
              {lowBalance ? <Text style={{ color: C.red, textAlign: 'center', marginBottom: 6 }}>⚠ {t('balanceUsed')}</Text> : null}
              <Row style={{ padding: S.md, gap: S.sm }}>
                <TextInput value={text} onChangeText={setText} placeholder={t('typeQuestion')} placeholderTextColor={C.faint}
                  onSubmitEditing={() => { if (text.trim() && !lowBalance) { sendConsultMessage(text.trim()); setText(''); } }}
                  style={{ flex: 1, backgroundColor: C.bg2, color: C.text, borderRadius: R.pill, paddingHorizontal: 18, paddingVertical: 12, borderWidth: 1, borderColor: C.line }} />
                <Pressable disabled={lowBalance} onPress={() => { if (text.trim()) { sendConsultMessage(text.trim()); setText(''); } }}
                  style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: lowBalance ? C.line : C.fill, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 20, fontWeight: '800', color: C.onGold }}>↑</Text>
                </Pressable>
              </Row>
              <Button title={t('endSession')} kind="danger" onPress={finish} style={{ marginHorizontal: S.lg, marginBottom: S.md }} />
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
