import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { enabledPlans, formatPrice } from '@tarabolo/core';
import { TopBar } from '@/components/TopBar';
import { Body, Button, Card, H2, Label, Pill, Row, Screen, Section, Sub } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { PURCHASES_ENABLED } from '@/lib/release';
import { useApp } from '@/lib/state';
import { C, S } from '@/theme';

export default function Premium() {
  const { config, settings, isPremium, account, subscribe, buyCredits, buyReport, cancelPremium } = useApp();
  const { t, locale } = useT();
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState('');
  const plans = enabledPlans(config);
  const run = async (id: string, fn: () => Promise<void>, msg: string) => {
    if (!PURCHASES_ENABLED) return;
    setBusy(id);
    try { await fn(); setDone(msg); } catch (e) { setDone((e as Error).message); } finally { setBusy(''); }
  };

  return (
    <Screen padBottom={60}>
      <TopBar title={t('premiumStore')} />
      {done ? <Card accent={C.green}><Body style={{ color: C.green }}>✓ {done}</Body></Card> : null}
      {!PURCHASES_ENABLED ? <Card accent={C.gold}><Body>{t('purchasesSoon')}</Body></Card> : null}

      {config.models.subscription ? (
        <>
          <Card accent={C.gold} style={{ backgroundColor: C.cardHi }}>
            <Label>{t('premiumTitle')}</Label>
            {isPremium ? (
              <>
                <H2>{t('youArePremium')}</H2>
                <Sub>{t('renews', { plan: account.premiumPlan ?? '', date: new Date(account.premiumUntil!).toLocaleDateString(locale) })}</Sub>
                <Button title={t('cancelDemo')} kind="ghost" small onPress={cancelPremium} style={{ marginTop: S.md, alignSelf: 'flex-start' }} />
              </>
            ) : (
              <H2>{t('everything')}</H2>
            )}
            <View style={{ marginTop: S.md }}>
              {config.premium.perks.map((p) => <Body key={p} style={{ marginBottom: 4 }}>✓  {p}</Body>)}
            </View>
          </Card>
          {!isPremium ? plans.map((p) => {
            const price = p.prices[settings.region];
            return (
              <Card key={p.id}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <View style={{ flex: 1 }}>
                    <Row><Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>{p.name}</Text>{p.badge ? <Pill text={p.badge} color={C.gold} /> : null}</Row>
                    <Sub>{formatPrice(price)} / {p.interval === 'lifetime' ? t('once') : p.interval === 'year' ? t('perYear') : t('perMonth')}{p.trialDays ? ` · ${t('freeTrial', { n: p.trialDays })}` : ''}</Sub>
                  </View>
                  <Button small kind="gold" title={t('choose')} loading={busy === p.id} onPress={() => run(p.id, () => subscribe(p.id), t('welcomePlan', { plan: p.name }))} />
                </Row>
              </Card>
            );
          }) : null}
        </>
      ) : null}

      {config.models.aiCredits ? (
        <Section title={t('aiPacks')}>
          <Row style={{ gap: S.sm }}>
            {config.creditPacks.map((p) => (
              <Card key={p.id} style={{ flex: 1 }}>
                <Text style={{ color: C.text, fontSize: 22, fontWeight: '800' }}>{p.credits + (p.bonus ?? 0)}</Text>
                <Sub>{t('questions')}{p.bonus ? ` (${t('inclBonus', { n: p.bonus })})` : ''}</Sub>
                <Button small title={formatPrice(p.prices[settings.region])} loading={busy === p.id} style={{ marginTop: S.sm }}
                  onPress={() => run(p.id, () => buyCredits(p.id), t('creditsAdded', { n: p.credits + (p.bonus ?? 0) }))} />
              </Card>
            ))}
          </Row>
          <Sub>{t('youHaveCredits', { n: account.aiCredits })}</Sub>
        </Section>
      ) : null}

      {config.models.reports ? (
        <Section title={t('personalReports')}>
          {config.reports.map((r) => {
            const owned = account.reports.includes(r.id);
            return (
              <Card key={r.id}>
                <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1, paddingRight: S.md }}>
                    <Text style={{ color: C.text, fontSize: 16, fontWeight: '700' }}>{r.name}</Text>
                    <Sub>{r.description}</Sub>
                    <View style={{ marginTop: 6 }}><Pill text={r.tradition === 'both' ? t('vedicPlusWestern') : r.tradition === 'vedic' ? t('vedic') : t('western')} color={C.violet} /></View>
                  </View>
                  <Button small kind={owned ? 'ghost' : 'primary'} title={owned ? t('owned') : formatPrice(r.prices[settings.region])} disabled={owned}
                    loading={busy === r.id} onPress={() => run(r.id, () => buyReport(r.id), t('reportBought', { name: r.name }))} />
                </Row>
              </Card>
            );
          })}
        </Section>
      ) : null}

      <Section title={t('history')}>
        <Card>
          {account.ledger.length === 0 ? <Sub>{t('noPurchases')}</Sub> : account.ledger.slice(0, 15).map((l, i) => (
            <Row key={i} style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
              <Sub style={{ flex: 1 }}>{new Date(l.at).toLocaleDateString(locale)} · {l.label}</Sub>
              <Text style={{ color: l.amount >= 0 ? C.green : C.text, fontWeight: '600' }}>
                {l.amount >= 0 ? '+' : '−'}{formatPrice({ amount: Math.abs(l.amount), currency: l.currency })}
              </Text>
            </Row>
          ))}
        </Card>
      </Section>
      <Sub style={{ textAlign: 'center', fontSize: 14 }}>{t('paymentsNote')}</Sub>
    </Screen>
  );
}
