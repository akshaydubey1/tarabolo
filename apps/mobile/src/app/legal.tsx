// Terms, Privacy, Refund policy and Disclaimer. Hindi/Hinglish users see a summary first; the English text is binding.
import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { LEGAL_DOCS, LEGAL_VERSION, LegalDocId, legalSummary, legalTitle } from '@tarabolo/core';
import { TopBar } from '@/components/TopBar';
import { Body, Card, H3, Screen, Segmented, Sub } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { router } from 'expo-router';
import { S } from '@/theme';

const IDS: LegalDocId[] = ['terms', 'privacy', 'refunds', 'disclaimer'];

export default function Legal() {
  const { t, lang } = useT();
  const params = useLocalSearchParams<{ doc?: string }>();
  const id: LegalDocId = IDS.includes(params.doc as LegalDocId) ? (params.doc as LegalDocId) : 'terms';
  const doc = LEGAL_DOCS[id];
  const summary = legalSummary(id, lang);
  return (
    <Screen padBottom={60}>
      <TopBar title={legalTitle(id, lang)} />
      <Segmented value={id} onChange={(d) => router.setParams({ doc: d })}
        options={IDS.map((d) => ({ value: d, label: legalTitle(d, lang).split(' ')[0] }))} />
      {summary ? <Card style={{ marginTop: S.md }}><Body>{summary}</Body><Sub style={{ marginTop: S.sm }}>{t('englishPrevails')}</Sub></Card> : null}
      <View style={{ marginTop: S.md }}>
        {doc.sections.map((sec) => (
          <View key={sec.h} style={{ marginBottom: S.lg }}>
            <H3 style={{ marginBottom: 4 }}>{sec.h}</H3>
            {sec.p.map((p, i) => <Body key={i} style={{ marginBottom: 6 }}>{p}</Body>)}
          </View>
        ))}
      </View>
      <Sub>Version {LEGAL_VERSION}</Sub>
    </Screen>
  );
}
