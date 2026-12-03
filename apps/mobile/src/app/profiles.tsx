import { router } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { nakshatraName, signName } from '@tarabolo/engine';
import { TopBar } from '@/components/TopBar';
import { Button, Card, Pill, Row, Screen, Sub } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { useApp } from '@/lib/state';
import { C, S } from '@/theme';

export default function Profiles() {
  const { profiles, active, setActive, deleteProfile, chartFor, entitlements } = useApp();
  const { t, lang } = useT();
  const REL = { me: t('relMe'), partner: t('relPartner'), friend: t('relFriend'), family: t('relFamily') };
  return (
    <Screen padBottom={60}>
      <TopBar title={t('profiles')} right={<Sub>{profiles.length}/{entitlements.profiles}</Sub>} />
      {profiles.map((p) => {
        const c = chartFor(p);
        const isActive = p.id === active?.id;
        return (
          <Card key={p.id} accent={isActive ? C.gold : undefined}>
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Row><Text style={{ color: C.text, fontSize: 17, fontWeight: '700' }}>{p.name}</Text><Pill text={REL[p.relation]} color={C.violet} /></Row>
                <Sub>{p.birth.date} · {p.birth.timeKnown === false ? t('timeUnknown') : p.birth.time} · {p.birth.placeName}</Sub>
                <Sub>☉ {signName(c.western.sunSign, lang, 'western')} · {t('rashi')} {signName(c.vedic.rashi, lang)} · {nakshatraName(c.vedic.nakshatra.index, lang)}</Sub>
              </View>
            </Row>
            <Row style={{ marginTop: S.md, gap: S.sm }}>
              {!isActive ? <Button small title={t('viewAs')} onPress={() => { setActive(p.id); router.replace('/'); }} /> : <Pill text={t('active')} color={C.gold} />}
              <Button small kind="ghost" title={t('edit')} onPress={() => router.push({ pathname: '/profile-edit', params: { id: p.id } })} />
              {profiles.length > 1 ? <Button small kind="ghost" title={t('delete')} onPress={() => deleteProfile(p.id)} /> : null}
            </Row>
          </Card>
        );
      })}
      <Button title={t('addAPerson')} kind="gold" onPress={() => router.push('/profile-edit')} />
    </Screen>
  );
}
