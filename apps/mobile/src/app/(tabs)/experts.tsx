import { Redirect, router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ASTROLOGERS, formatPrice } from '@tarabolo/core';
import { Body, Button, Card, H1, Label, Pill, Row, Screen, Section, Sub } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { EXPERTS_ENABLED } from '@/lib/release';
import { AppError, useApp } from '@/lib/state';
import { C, S } from '@/theme';

const SKILLS = ['All', 'Vedic', 'Western', 'KP', 'Tarot', 'Numerology', 'Vastu'] as const;

export default function Experts() {
  if (!EXPERTS_ENABLED) return <Redirect href="/" />;
  return <ExpertsInner />;
}

function ExpertsInner() {
  const { account, config, settings, topUp, startConsult, entitlements } = useApp();
  const { t, locale } = useT();
  const [skill, setSkill] = useState<(typeof SKILLS)[number]>('All');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const cur = account.currency;
  const money = (n: number) => formatPrice({ amount: n, currency: cur });

  if (!config.models.wallet) {
    return (
      <Screen>
        <H1>{t('tabExperts')}</H1>
        <Card style={{ marginTop: S.lg }}><Body>{t('consultsOff')}</Body></Card>
      </Screen>
    );
  }

  const list = ASTROLOGERS.filter((a) => skill === 'All' || a.skills.includes(skill as never))
    .sort((a, b) => Number(b.online) - Number(a.online) || b.rating - a.rating);

  const begin = async (id: string) => {
    setError('');
    setBusy(id);
    try {
      const s = await startConsult(id);
      router.push(`/consult/${s.id}`);
    } catch (e) {
      const err = e as AppError;
      setError(err.code === 'low_balance' ? t('errLowBalance', { n: err.message }) : err.code === 'offline' ? t('errOffline', { name: err.message }) : err.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen>
      <H1>{t('talkExpert')}</H1>
      <Sub>{t('expertsSub')}</Sub>

      <Card style={{ marginTop: S.lg }} accent={C.goldDim}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <Label>{t('wallet')}</Label>
            <Text style={{ color: C.text, fontSize: 28, fontWeight: '800' }}>{money(account.wallet)}</Text>
          </View>
          {!account.freeConsultUsed ? <Pill text={t('firstFree', { n: config.free.firstConsultFreeMinutes })} color={C.green} /> : null}
        </Row>
        {entitlements.consultDiscountPct > 0 ? <Sub style={{ marginTop: 4 }}>{t('premiumDiscount', { n: entitlements.consultDiscountPct })}</Sub> : null}
        <Row style={{ marginTop: S.md, gap: S.sm, flexWrap: 'wrap' }}>
          {config.walletPacks.map((p) => {
            const price = p.prices[settings.region];
            return (
              <Button key={p.id} small kind="ghost" title={`+${formatPrice(price)}${p.bonusPct ? ` (+${p.bonusPct}%)` : ''}`}
                onPress={async () => { const c = await topUp(p.id); setToast(t('added', { v: formatPrice({ amount: c, currency: price.currency }) })); setError(''); }} />
            );
          })}
        </Row>
        {toast ? <Sub style={{ color: C.green, marginTop: S.sm }}>✓ {toast}</Sub> : null}
      </Card>

      <Row style={{ flexWrap: 'wrap', gap: S.sm, marginTop: S.sm }}>
        {SKILLS.map((s) => (
          <Pressable key={s} onPress={() => setSkill(s)}
            style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: skill === s ? C.gold : C.line, backgroundColor: skill === s ? C.cardHi : 'transparent' }}>
            <Text style={{ color: skill === s ? C.gold : C.sub, fontWeight: '600', fontSize: 15 }}>{s === 'All' ? t('all') : s === 'Vedic' ? t('vedic') : s === 'Western' ? t('western') : s}</Text>
          </Pressable>
        ))}
      </Row>
      {error ? <Card accent={C.red} style={{ marginTop: S.md }}><Body style={{ color: C.red }}>⚠ {error}</Body></Card> : null}

      <Section title={t('onlineNow', { n: list.filter((a) => a.online).length })}>
        {list.map((a) => {
          const rate = a.rate[cur];
          const discounted = rate * (1 - entitlements.consultDiscountPct / 100);
          return (
            <Card key={a.id}>
              <Row style={{ alignItems: 'flex-start', gap: S.md }}>
                <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: C.bg2, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: a.online ? C.green : C.line }}>
                  <Text style={{ fontSize: 26 }}>{a.avatar}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Text style={{ color: C.text, fontSize: 16, fontWeight: '700', flex: 1 }}>{a.name}{a.verified ? ' ✓' : ''}</Text>
                    <Text style={{ color: C.gold, fontWeight: '700' }}>★ {a.rating}</Text>
                  </Row>
                  <Sub>{a.skills.join(' · ')} · {a.experienceYears} {t('yrs')} · {a.languages.join(', ')}</Sub>
                  <Body style={{ marginTop: 4, fontSize: 14, color: C.sub }}>{a.bio}</Body>
                  <Row style={{ justifyContent: 'space-between', marginTop: S.sm }}>
                    <Text style={{ color: C.text, fontWeight: '700' }}>
                      {money(discounted)}{t('perMin')}{entitlements.consultDiscountPct ? <Text style={{ color: C.faint, textDecorationLine: 'line-through', fontWeight: '400' }}>  {money(rate)}</Text> : null}
                    </Text>
                    <Button small title={a.online ? t('chat') : t('offline')} disabled={!a.online} loading={busy === a.id} onPress={() => begin(a.id)} />
                  </Row>
                  <Sub style={{ fontSize: 14, marginTop: 2 }}>{t('consultations', { n: a.reviews.toLocaleString(locale) })}</Sub>
                </View>
              </Row>
            </Card>
          );
        })}
      </Section>
      <Sub style={{ textAlign: 'center', fontSize: 14 }}>
        {t('marketNote', { fee: config.marketplace.platformCommissionPct, min: config.marketplace.refundIfDroppedWithinSec / 60 })}
      </Sub>
    </Screen>
  );
}
