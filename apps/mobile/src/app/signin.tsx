// Sign-in with required clauses. Email or phone one-time code (server-verified when an API is connected;
// on-device demo otherwise), Google/Apple when OAuth keys are configured. All required consents must be ticked.
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { LANGS } from '@tarabolo/engine';
import { CONSENTS, ConsentId, LEGAL_VERSION, LegalDocId, consentComplete, consentShort, consentText, legalTitle } from '@tarabolo/core';
import { Body, Button, Card, Field, H2, Label, Row, Screen, Segmented, Sub } from '@/components/ui';
import { Logo } from '@/components/Logo';
import { useT } from '@/lib/i18n';
import { useWide } from '@/lib/layout';
import { RELEASE } from '@/lib/release';
import { remote } from '@/lib/remote';
import { uid, useApp } from '@/lib/state';
import { C, R, S } from '@/theme';

type Channel = 'email' | 'phone';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const normPhone = (p: string) => p.replace(/[\s()-]/g, '');
const PHONE_RE = /^\+[1-9]\d{7,14}$/;

function Check({ on, onPress, label, tag, docs, details, moreLabel, lessLabel }: { on: boolean; onPress: () => void; label: string; tag: string; docs?: { id: LegalDocId; title: string }[]; details?: string; moreLabel?: string; lessLabel?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ flexDirection: 'row', gap: S.md, paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line, alignItems: 'flex-start' }}>
      <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label} hitSlop={10}
        style={{ width: 28, height: 28, marginTop: 0, borderRadius: 6, borderWidth: 2, borderColor: on ? C.gold : C.faint, backgroundColor: on ? C.fill : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {on ? <Text style={{ color: C.onGold, fontWeight: '900', fontSize: 14 }}>✓</Text> : null}
      </Pressable>
      <View style={{ flex: 1 }}>
        <Text onPress={onPress} style={{ color: C.text, fontSize: 16, lineHeight: 24 }}>{label}</Text>
        {details ? (
          <>
            <Text onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }}
              style={{ color: C.gold, fontSize: 15, fontWeight: '700', marginTop: 8, textDecorationLine: 'underline' }}>{open ? lessLabel : moreLabel}</Text>
            {open ? <Text style={{ color: C.sub, fontSize: 15, lineHeight: 23, marginTop: 6 }}>{details}</Text> : null}
          </>
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6, alignItems: 'center' }}>
          <Text style={{ color: C.faint, fontSize: 14 }}>{tag}</Text>
          {docs?.map((d) => (
            <Text key={d.id} onPress={() => router.push({ pathname: '/legal', params: { doc: d.id } })} accessibilityRole="link"
              style={{ color: C.gold, fontSize: 15, fontWeight: '700' }}>{d.title} ›</Text>
          ))}
        </View>
      </View>
    </View>
  );
}

export default function SignIn() {
  const { t, lang } = useT();
  const { settings, updateSettings, auth, consent, signIn, setConsent, profiles } = useApp();
  const reconsent = !!auth && !consentComplete(consent);
  const [channel, setChannel] = useState<Channel>('email');
  const [contact, setContact] = useState('');
  const [items, setItems] = useState<Partial<Record<ConsentId, boolean>>>(consent?.items ?? {});
  const [step, setStep] = useState<'form' | 'code'>('form');
  const [code, setCode] = useState('');
  const [shownCode, setShownCode] = useState<{ code: string; dev: boolean } | null>(null);
  const [localCode, setLocalCode] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const [tried, setTried] = useState(false);
  const wide = useWide();
  // Sign-in methods the server can send codes for (phone stays hidden until an SMS service is connected).
  const [channels, setChannels] = useState<Channel[]>(['email', 'phone']);
  useEffect(() => {
    if (!settings.apiUrl) return;
    remote(settings).get('/api/auth/channels').then((r: { channels?: Channel[] }) => {
      if (r.channels?.length) { setChannels(r.channels); if (!r.channels.includes(channel)) setChannel(r.channels[0]); }
    }).catch(() => {});
  }, [settings.apiUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (wait <= 0) return; const h = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(h); }, [wait]);

  const required = CONSENTS.filter((c) => c.required);
  const allRequired = required.every((c) => items[c.id]);
  const to = channel === 'email' ? contact.trim().toLowerCase() : normPhone(contact);
  const contactOk = channel === 'email' ? EMAIL_RE.test(to) : PHONE_RE.test(to);
  const toggle = (id: ConsentId) => setItems((x) => ({ ...x, [id]: !x[id] }));

  const finish = () => {
    setConsent({ version: LEGAL_VERSION, acceptedAt: new Date().toISOString(), items });
    updateSettings({ languageChosen: true });
    router.replace(profiles.length ? '/' : '/onboarding');
  };

  const sendCode = async () => {
    setTried(true); setErr('');
    if (!allRequired || !contactOk) return;
    setBusy(true);
    try {
      if (settings.apiUrl) {
        const r = await remote(settings).post('/api/auth/otp/start', { channel, to });
        setShownCode(r.devCode ? { code: r.devCode, dev: true } : null);
        setLocalCode(null);
      } else if (RELEASE) {
        throw new Error(t('serviceUnavailable'));
      } else {
        const c = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0');
        setLocalCode(c);
        setShownCode({ code: c, dev: false });
      }
      setStep('code'); setCode(''); setWait(30);
    } catch (e) {
      setErr((e as Error).message);
    } finally { setBusy(false); }
  };

  const verify = async () => {
    setErr('');
    if (!/^\d{6}$/.test(code)) return;
    setBusy(true);
    try {
      if (settings.apiUrl && !localCode) {
        const r = await remote(settings).post('/api/auth/otp/verify', { channel, to, code });
        signIn({ method: channel, identifier: to, userId: r.userId, token: r.token, signedInAt: new Date().toISOString(), demo: false });
        // token is set synchronously by signIn, so consent goes to the server under this account
        await remote(settings).post('/api/auth/consent', { version: LEGAL_VERSION, items }).catch(() => {});
      } else {
        if (code !== localCode) { setErr(t('wrongCode', { n: 4 })); return; }
        signIn({ method: channel, identifier: to, userId: `local-${uid()}`, token: null, signedInAt: new Date().toISOString(), demo: true });
      }
      finish();
    } catch (e) {
      const ex = e as Error & { code?: string };
      setErr(ex.code === 'code_expired' ? t('codeExpired') : ex.code === 'code_wrong' ? t('wrongCode', { n: '…' }) : ex.message);
    } finally { setBusy(false); }
  };

  const consents = (
    <Card>
      <Label>{t('agreeTitle')}</Label>
      {CONSENTS.map((c) => (
        <Check key={c.id} on={!!items[c.id]} onPress={() => toggle(c.id)} label={consentShort(c, lang)} details={c.short ? consentText(c, lang) : undefined} moreLabel={t('whatThisMeans')} lessLabel={t('hideDetails')} tag={c.required ? t('required') : t('optional')}
          docs={c.docs?.map((d) => ({ id: d, title: legalTitle(d, lang) }))} />
      ))}
      {tried && !allRequired ? <Text style={{ color: C.rose, marginTop: S.sm }}>⚠ {t('tickRequired')}</Text> : null}
    </Card>
  );

  return (
    <Screen padBottom={50} width="auth">
      <View style={{ alignItems: 'center', marginTop: wide ? 0 : S.xl, marginBottom: S.lg }}>
        {wide ? null : <Logo />}
        {lang === 'hi' ? <Text style={{ color: C.gold, fontWeight: '700', marginTop: 6 }}>{t('tagline')}</Text> : null}
      </View>
      <Segmented value={settings.language} onChange={(language) => updateSettings({ language, languageChosen: true })} options={LANGS.map((l) => ({ value: l.value, label: l.native }))} />

      {reconsent ? (
        <View style={{ marginTop: S.lg }}>
          <Body style={{ marginBottom: S.md }}>{t('reAccept')}</Body>
          {consents}
          <Button title={t('acceptContinue')} kind="gold" disabled={!allRequired} onPress={finish} style={{ marginTop: S.md }} />
        </View>
      ) : step === 'form' ? (
        <View style={{ marginTop: S.lg }}>
          <H2 style={{ marginBottom: S.md }}>{t('signInTitle')}</H2>
          {!RELEASE ? (<>
            <Button title={` ${t('withGoogle')}`} kind="ghost" onPress={() => setErr(t('oauthNeedsServer'))} />
            <Button title={` ${t('withApple')}`} kind="ghost" onPress={() => setErr(t('oauthNeedsServer'))} style={{ marginTop: S.sm }} />
            <Sub style={{ textAlign: 'center', marginVertical: S.md }}>— {t('orUse')} —</Sub>
          </>) : null}
          {channels.length > 1 ? (<>
            <Segmented value={channel} onChange={(c) => { setChannel(c); setContact(''); }} options={channels.map((c) => ({ value: c, label: t(c) }))} />
            <View style={{ height: S.md }} />
          </>) : null}
          <Field label={channel === 'email' ? t('email') : t('phone')} value={contact} onChangeText={setContact}
            placeholder={channel === 'email' ? t('emailPh') : t('phonePh')} autoCapitalize="none" autoComplete={channel === 'email' ? 'email' : 'tel'}
            keyboardType={channel === 'email' ? 'email-address' : 'phone-pad'}
            error={tried && !contactOk ? (channel === 'email' ? t('badEmail') : t('badPhone')) : ''} />
          {consents}
          <Button testID="send-code" title={t('sendCode')} kind="gold" loading={busy} onPress={sendCode} style={{ marginTop: S.md }} />
          {err ? <Body style={{ color: C.rose, marginTop: S.md }}>⚠ {err}</Body> : null}
        </View>
      ) : (
        <View style={{ marginTop: S.lg }}>
          <Body style={{ marginBottom: S.md }}>{t('enterCode', { to })}</Body>
          {shownCode ? (
            <View style={{ backgroundColor: C.cardHi, borderRadius: R.md, padding: S.md, marginBottom: S.md, borderWidth: 1, borderColor: C.goldDim }}>
              <Text testID="demo-code" style={{ color: C.gold }}>{shownCode.dev ? t('devCode', { code: shownCode.code }) : t('demoCode', { code: shownCode.code })}</Text>
            </View>
          ) : null}
          <Field label="OTP" value={code} onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} placeholder="••••••" keyboardType="number-pad"
            autoComplete="one-time-code" maxLength={6} onSubmitEditing={verify} />
          <Button testID="verify-code" title={t('verify')} kind="gold" loading={busy} disabled={code.length !== 6} onPress={verify} />
          {err ? <Body style={{ color: C.rose, marginTop: S.md }}>⚠ {err}</Body> : null}
          <Row style={{ justifyContent: 'space-between', marginTop: S.md }}>
            <Button small kind="ghost" title={wait > 0 ? t('resendIn', { s: wait }) : t('resend')} disabled={wait > 0} onPress={sendCode} />
            <Button small kind="ghost" title={t('changeContact')} onPress={() => { setStep('form'); setErr(''); }} />
          </Row>
        </View>
      )}
    </Screen>
  );
}
