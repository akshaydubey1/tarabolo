import { Redirect, router } from 'expo-router';
import { consentComplete } from '@tarabolo/core';
import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { AstroMode, LANGS, Lang } from '@tarabolo/engine';
import { AboutForm } from '@/components/AboutForm';
import { BirthForm } from '@/components/BirthForm';
import type { Profile } from '@/lib/types';
import { Body, Button, Card, H1, Label, Screen, Segmented, Sub } from '@/components/ui';
import { Logo } from '@/components/Logo';
import { useT } from '@/lib/i18n';
import { useWide } from '@/lib/layout';
import { useApp } from '@/lib/state';
import { C, S } from '@/theme';

export default function Onboarding() {
  const wide = useWide();
  const { saveProfile, setActive, updateSettings, settings, auth, consent, profiles } = useApp();
  const { t, lang } = useT();
  const [step, setStep] = useState<0 | 1 | 2 | 3>(settings.languageChosen ? 1 : 0);
  const [newProfile, setNewProfile] = useState<Profile | null>(null);
  const [mode, setMode] = useState<AstroMode>(settings.mode);

  const MODES: { value: AstroMode; title: string; text: string }[] = [
    { value: 'vedic', title: t('modeVedicTitle'), text: t('modeVedicText') },
    { value: 'western', title: t('modeWesternTitle'), text: t('modeWesternText') },
    { value: 'both', title: t('modeBothTitle'), text: t('modeBothText') },
  ];

  const pickLang = (language: Lang) => updateSettings({ language, languageChosen: true });
  if (!auth || !consentComplete(consent)) return <Redirect href="/signin" />;
  // Signed in on a new device and the backup brought profiles in: go straight to the app.
  if (profiles.length > 0 && step < 3 && !newProfile) return <Redirect href="/" />;

  return (
    <Screen padBottom={40} width="auth">
      <View style={{ alignItems: 'center', marginTop: S.xl, marginBottom: S.xl }}>
        {wide ? null : <Logo />}
        {lang === 'hi' ? <Text style={{ textAlign: 'center', marginTop: 8, color: C.gold, fontSize: 17, fontWeight: '700' }}>{t('tagline')}</Text> : null}
        <Sub style={{ textAlign: 'center', marginTop: 4 }}>{t('taglineSub')}</Sub>
      </View>

      {step === 0 ? (
        <View>
          <Label>Language · भाषा</Label>
          {LANGS.map((l) => (
            <Card key={l.value} onPress={() => pickLang(l.value)} accent={settings.language === l.value ? C.gold : undefined}>
              <Text style={{ color: settings.language === l.value ? C.gold : C.text, fontSize: 18, fontWeight: '700' }}>{l.native}</Text>
              <Sub style={{ marginTop: 4 }}>
                {l.value === 'en' ? 'Everything in English' : l.value === 'hi' ? 'सब कुछ हिंदी में' : 'Hindi + English mix, Roman script mein'}
              </Sub>
            </Card>
          ))}
          <Button title={t('continue')} kind="gold" onPress={() => { updateSettings({ languageChosen: true }); setStep(1); }} style={{ marginTop: S.sm }} />
        </View>
      ) : null}

      {step === 1 ? (
        <View>
          <Label>{t('step1')}</Label>
          {MODES.map((m) => (
            <Card key={m.value} onPress={() => setMode(m.value)} accent={mode === m.value ? C.gold : undefined}>
              <Text style={{ color: mode === m.value ? C.gold : C.text, fontSize: 17, fontWeight: '700' }}>{m.title}</Text>
              <Sub style={{ marginTop: 4 }}>{m.text}</Sub>
            </Card>
          ))}
          <Button title={t('continue')} kind="gold" onPress={() => { updateSettings({ mode }); setStep(2); }} style={{ marginTop: S.sm }} />
          <Button title={t('back')} kind="ghost" onPress={() => setStep(0)} style={{ marginTop: S.md }} />
        </View>
      ) : null}

      {step === 2 ? (
        <View>
          <Label>{t('step2')}</Label>
          <Body style={{ marginBottom: S.lg, color: C.sub }}>{t('computedOnDevice')}</Body>
          <BirthForm
            submitLabel={t('revealChart')}
            onSubmit={(p) => { saveProfile(p); setActive(p.id); setNewProfile(p); setStep(3); }}
          />
          <Button title={t('back')} kind="ghost" onPress={() => setStep(1)} style={{ marginTop: S.md }} />
        </View>
      ) : null}

      {step === 3 && newProfile ? (
        <View>
          <Label>{t('aboutYou')}</Label>
          <AboutForm onSave={(about) => { saveProfile({ ...newProfile, about }); router.replace('/'); }} onSkip={() => router.replace('/')} />
        </View>
      ) : null}

      <View style={{ marginTop: S.xl }}>
        <Segmented value={settings.region} onChange={(region) => updateSettings({ region })}
          options={[{ value: 'US', label: 'US $' }, { value: 'IN', label: 'India ₹' }, { value: 'UK', label: 'UK £' }]} />
        <Sub style={{ textAlign: 'center', marginTop: 6, fontSize: 11 }}>{t('regionNote')}</Sub>
      </View>
    </Screen>
  );
}
