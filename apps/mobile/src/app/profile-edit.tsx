import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { AboutForm } from '@/components/AboutForm';
import { BirthForm } from '@/components/BirthForm';
import { TopBar } from '@/components/TopBar';
import { Body, Button, Card, Screen, Section } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { AppError, useApp } from '@/lib/state';
import type { Profile } from '@/lib/types';
import { C } from '@/theme';

export default function ProfileEdit() {
  const { id, relation } = useLocalSearchParams<{ id?: string; relation?: Profile['relation'] }>();
  const { profiles, saveProfile, setPartner } = useApp();
  const existing = profiles.find((p) => p.id === id);
  const { t } = useT();
  const [error, setError] = useState('');
  return (
    <Screen padBottom={60}>
      <TopBar title={existing ? t('editPerson', { name: existing.name }) : t('addPersonTitle')} />
      {error ? (
        <Card accent={C.red}>
          <Body style={{ color: C.red }}>⚠ {error}</Body>
          <Button small kind="gold" title={t('seePremium')} onPress={() => router.push('/premium')} style={{ marginTop: 8, alignSelf: 'flex-start' }} />
        </Card>
      ) : null}
      <BirthForm
        initial={existing}
        relation={relation ?? 'friend'}
        showRelation
        submitLabel={existing ? t('saveChanges') : t('addProfile')}
        onSubmit={(p) => {
          try {
            saveProfile(existing ? { ...existing, ...p, about: existing.about } : p);
            if (p.relation === 'partner') setPartner(p.id);
            router.back();
          } catch (e) {
            const err = e as AppError;
            setError(err.code === 'profile_limit' ? t('profileLimit', { n: err.message }) : err.message);
          }
        }}
      />
      {existing ? (
        <Section title={t('aboutYou')}>
          <Card>
            <AboutForm initial={existing.about} saveLabel={t('saveChanges')} onSave={(about) => { saveProfile({ ...existing, about }); router.back(); }} />
          </Card>
        </Section>
      ) : null}
    </Screen>
  );
}
