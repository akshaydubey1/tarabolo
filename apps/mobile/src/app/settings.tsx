import { router } from 'expo-router';
import React, { useState } from 'react';
import { Platform, Pressable, Switch, Text, View } from 'react-native';
import { getTextSize, setTextSize, TextSize } from '@/lib/textSize';
import { TopBar } from '@/components/TopBar';
import { Body, Button, Card, Field, Label, Row, Screen, Section, Segmented, Sub } from '@/components/ui';
import { LANGS, Lang } from '@tarabolo/engine';
import { EXTRA_LANGS } from '@tarabolo/core';
import { CATALOG_EN } from '@/lib/strings';
import { loadLanguage, prefetch, progress, translatorState } from '@/lib/translator';
import { consentComplete } from '@tarabolo/core';
import { useT } from '@/lib/i18n';
import { RELEASE } from '@/lib/release';
import { saveFile } from '@/lib/saveFile';
import { useApp } from '@/lib/state';
import type { ModelToggles } from '@/lib/types';
import { C, S } from '@/theme';

const MODEL_INFO: { key: keyof ModelToggles; title: string; text: string }[] = [
  { key: 'subscription', title: 'Freemium subscription', text: 'Monthly / yearly Premium (CHANI, Astrology Zone model).' },
  { key: 'wallet', title: 'Wallet + live experts', text: 'Prepaid wallet, per-minute consults, platform commission (Astrotalk model).' },
  { key: 'aiCredits', title: 'AI question packs', text: 'Free daily questions, then paid packs (Co–Star model).' },
  { key: 'reports', title: 'One-off reports', text: 'Year Ahead, Love, Career, Kundli Milan PDF (Clickastro model).' },
  { key: 'lifetime', title: 'Lifetime plan', text: 'One payment, Premium forever (Moonly model).' },
  { key: 'ads', title: 'Ads on free tier', text: 'Banner / rewarded ads for non-paying users.' },
];

export default function SettingsScreen() {
  const [size, setSize] = useState<TextSize>(getTextSize);
  const { settings, updateSettings, config, setModels, auth, consent, signOut, deleteAccount, exportMyData, syncState, setConsent } = useApp();
  const [dataMsg, setDataMsg] = useState('');
  const { t, extra } = useT();
  const [confirmDel, setConfirmDel] = useState(false);
  const [api, setApi] = useState(settings.apiUrl);

  return (
    <Screen padBottom={60}>
      <TopBar title={t('settings')} />

      <Section title={`${t('language')} · भाषा`}>
        <Card>
          <Segmented value={extra ? ('' as Lang) : settings.language} onChange={(language) => updateSettings({ language, languageChosen: true, extraLang: null })}
            options={LANGS.map((l) => ({ value: l.value, label: l.native }))} />
          {extra ? (
            <View style={{ marginTop: S.md }}>
              <Body testID="tx-progress" style={{ color: C.gold }}>{t('aiTranslatedNow', { lang: extra.native, ...progress(extra.code, CATALOG_EN) })}</Body>
              {translatorState() === 'unavailable' ? <Sub style={{ marginTop: 4 }}>{t('txUnavailable')}</Sub> : null}
              <Row style={{ marginTop: S.sm, flexWrap: 'wrap' }}>
                <Button small kind="ghost" title={t('prepareAll')} onPress={() => prefetch(extra.code, CATALOG_EN)} />
                <Button small kind="ghost" title={t('backToBuiltIn')} onPress={() => updateSettings({ extraLang: null, language: 'en' })} />
              </Row>
            </View>
          ) : null}
          <Label style={{ marginTop: S.lg }}>{t('moreLanguages')}</Label>
          <Sub style={{ marginBottom: S.sm }}>{t('moreLangHint')}</Sub>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {EXTRA_LANGS.map((l) => {
              const on = extra?.code === l.code;
              return (
                <Pressable key={l.code} accessibilityRole="button" accessibilityLabel={l.name} accessibilityState={{ selected: on }}
                  onPress={() => { updateSettings({ extraLang: l.code, language: 'en', languageChosen: true }); void loadLanguage(l.code); }}
                  style={{ paddingHorizontal: 11, paddingVertical: 7, borderRadius: 999, borderWidth: 1.5, borderColor: on ? C.gold : C.line, backgroundColor: on ? C.cardHi : C.card }}>
                  <Text style={{ color: on ? C.gold : C.text, fontSize: 14 }}>{l.native}</Text>
                  <Text style={{ color: C.faint, fontSize: 14 }}>{l.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </Card>
      </Section>

      <Section title={t('account')}>
        <Card>
          {auth ? <Body>{t('signedInAs', { id: auth.identifier })} {auth.demo ? t('demoAccount') : ''}</Body> : null}
          {consent && consentComplete(consent) ? <Sub style={{ marginTop: 4 }}>{t('consentGiven', { d: new Date(consent.acceptedAt).toLocaleDateString(), v: consent.version })}</Sub> : null}
          <Button small kind="ghost" title={t('legalDocs')} onPress={() => router.push('/legal')} style={{ marginTop: S.md, alignSelf: 'flex-start' }} />
          <Button small kind="ghost" title={t('signOut')} onPress={async () => { await signOut(); router.replace('/signin'); }} style={{ marginTop: S.sm, alignSelf: 'flex-start' }} />
        </Card>
      </Section>

      <Section title={t('calendars')}>
        <Button title={`📅 ${t('calendarsTitle')}`} kind="ghost" onPress={() => router.push('/calendars')} />
        <Button title={`🏠 ${t('vastuTitle')}`} kind="ghost" onPress={() => router.push('/vastu')} style={{ marginTop: S.sm }} />
      </Section>

      {Platform.OS === 'web' ? (
        <Section title={t('textSize')}>
          <Card>
            <Segmented value={size} onChange={(v) => { setSize(v); setTextSize(v); }}
              options={[{ value: '1', label: `A · ${t('textSizeNormal')}` }, { value: '2', label: `A+ · ${t('textSizeLarge')}` }, { value: '3', label: `A++ · ${t('textSizeLargest')}` }]} />
          </Card>
        </Section>
      ) : null}

      <Section title={t('astrology')}>
        <Card>
          <Label>{t('tradition')}</Label>
          <Segmented value={settings.mode} onChange={(mode) => updateSettings({ mode })}
            options={[{ value: 'vedic', label: t('vedic') }, { value: 'western', label: t('western') }, { value: 'both', label: t('both') }]} />
          <View style={{ height: S.lg }} />
          <Label>{t('houseSystem')}</Label>
          <Segmented value={settings.houseSystem} onChange={(houseSystem) => updateSettings({ houseSystem })}
            options={[{ value: 'placidus', label: 'Placidus' }, { value: 'whole-sign', label: 'Whole sign' }, { value: 'equal', label: 'Equal' }, { value: 'porphyry', label: 'Porphyry' }]} />
          <View style={{ height: S.lg }} />
          <Label>{t('ayanamsa')}</Label>
          <Segmented value={settings.ayanamsa} onChange={(ayanamsa) => updateSettings({ ayanamsa })}
            options={[{ value: 'lahiri', label: 'Lahiri' }, { value: 'krishnamurti', label: 'KP' }, { value: 'raman', label: 'Raman' }]} />
          <View style={{ height: S.lg }} />
          <Label>{t('kundliStyle')}</Label>
          <Segmented value={settings.chartStyle} onChange={(chartStyle) => updateSettings({ chartStyle })}
            options={[{ value: 'north', label: t('northIndian') }, { value: 'south', label: t('southIndian') }]} />
        </Card>
      </Section>

      <Section title={t('regionCurrency')}>
        <Card>
          <Segmented value={settings.region} onChange={(region) => updateSettings({ region })}
            options={[{ value: 'US', label: 'US $' }, { value: 'IN', label: 'India ₹' }, { value: 'UK', label: 'UK £' }, { value: 'GLOBAL', label: 'Global $' }]} />
          <Sub style={{ marginTop: S.sm }}>{t('regionHint')}</Sub>
        </Card>
      </Section>

      {RELEASE ? null : (<>
      <Section title={t('business')}>
        <Card accent={C.goldDim}>
          <Sub style={{ marginBottom: S.md }}>{t('businessHint')}</Sub>
          {MODEL_INFO.map((m) => (
            <Row key={m.key} style={{ justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <View style={{ flex: 1, paddingRight: S.md }}>
                <Text style={{ color: C.text, fontWeight: '700' }}>{m.title}</Text>
                <Sub>{m.text}</Sub>
              </View>
              <Switch value={config.models[m.key]} onValueChange={(v) => setModels({ [m.key]: v })} trackColor={{ true: C.gold, false: C.line }} thumbColor={C.text} />
            </Row>
          ))}
        </Card>
      </Section>

      <Section title={t('server')}>
        <Card>
          <Body style={{ marginBottom: S.sm }}>{t('serverHint')}</Body>
          <Field label="API URL" value={api} onChangeText={setApi} placeholder="https://api.yourdomain.com" autoCapitalize="none" autoCorrect={false} />
          <Button small title={t('saveServer')} onPress={() => updateSettings({ apiUrl: api.trim() })} style={{ alignSelf: 'flex-start' }} />
          <Sub style={{ marginTop: S.sm }}>{t('current', { v: settings.apiUrl || t('onDevice') })}</Sub>
        </Card>
      </Section>

      </>)}

      <Section title={t('yourData')}>
        <Card>
          <Body>{t('dataHint')}</Body>
          <Sub style={{ marginTop: S.sm, color: syncState === 'error' ? C.rose : syncState === 'synced' ? C.green : C.sub }}>
            {syncState === 'synced' ? `✓ ${t('syncOn')}` : syncState === 'syncing' ? t('syncing') : syncState === 'error' ? t('syncError') : t('syncOff')}
          </Sub>
          <Button testID="export-data" title={`⬇ ${t('downloadMyData')}`} kind="ghost" small style={{ marginTop: S.md, alignSelf: 'flex-start' }}
            onPress={async () => { const json = await exportMyData(); const r = await saveFile(json, 'tara-bolo-my-data.json'); setDataMsg(r === 'saved' ? t('myDataSaved', { f: 'tara-bolo-my-data.json' }) : r === 'declined' ? t('pdfDeclined') : t('pdfUnavailable')); }} />
          {dataMsg ? <Sub style={{ marginTop: 4, color: C.gold }}>{dataMsg}</Sub> : null}
          <Row style={{ justifyContent: 'space-between', alignItems: 'center', marginTop: S.md }}>
            <Body style={{ flex: 1 }}>{t('marketingOptIn')}</Body>
            <Switch value={!!consent?.items.marketing} accessibilityLabel={t('marketingOptIn')}
              onValueChange={(v) => { if (consent) setConsent({ ...consent, acceptedAt: new Date().toISOString(), items: { ...consent.items, marketing: v } }); }} />
          </Row>
          <Button title={confirmDel ? t('confirmDelete') : t('deleteAccount')} kind="danger" small style={{ marginTop: S.md, alignSelf: 'flex-start' }}
            onPress={async () => { if (!confirmDel) { setConfirmDel(true); return; } await deleteAccount(); router.replace('/signin'); }} />
        </Card>
      </Section>
      <Sub style={{ textAlign: 'center', marginTop: S.xl, fontSize: 14 }}>{t('version')}</Sub>
    </Screen>
  );
}
