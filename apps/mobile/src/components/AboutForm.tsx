// Optional "About you" details that tailor readings. Every field can be left empty.
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Body, Button, Field, Label } from '@/components/ui';
import { useT } from '@/lib/i18n';
import type { AboutDetails } from '@/lib/types';
import { C, R, S } from '@/theme';

function Chips<T extends string>({ value, options, onChange, multi }: { value: T[]; options: { v: T; label: string }[]; onChange: (v: T[]) => void; multi?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: S.md }}>
      {options.map((o) => {
        const on = value.includes(o.v);
        return (
          <Pressable key={o.v} accessibilityRole={multi ? 'checkbox' : 'radio'} accessibilityState={multi ? { checked: on } : { selected: on }}
            onPress={() => onChange(multi ? (on ? value.filter((x) => x !== o.v) : [...value, o.v]) : on ? [] : [o.v])}
            style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: R.pill, borderWidth: 1.5, borderColor: on ? C.gold : C.line, backgroundColor: on ? C.cardHi : C.card }}>
            <Text style={{ color: on ? C.gold : C.text, fontSize: 13 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function AboutForm({ initial, onSave, onSkip, saveLabel }: { initial?: AboutDetails; onSave: (a: AboutDetails) => void; onSkip?: () => void; saveLabel?: string }) {
  const { t } = useT();
  const [a, setA] = useState<AboutDetails>(initial ?? {});
  const one = <K extends keyof AboutDetails>(k: K) => (v: string[]) => setA((x) => ({ ...x, [k]: (v[0] as AboutDetails[K]) ?? undefined }));
  return (
    <View>
      <Body style={{ color: C.sub, marginBottom: S.md }}>{t('aboutWhy')}</Body>
      <Label>{t('gender')}</Label>
      <Chips value={a.gender ? [a.gender] : []} onChange={one('gender')}
        options={[{ v: 'female', label: t('gFemale') }, { v: 'male', label: t('gMale') }, { v: 'other', label: t('gOther') }, { v: 'na', label: t('preferNot') }]} />
      <Label>{t('relationshipStatus')}</Label>
      <Chips value={a.relationship ? [a.relationship] : []} onChange={one('relationship')}
        options={[{ v: 'single', label: t('rSingle') }, { v: 'dating', label: t('rDating') }, { v: 'engaged', label: t('rEngaged') }, { v: 'married', label: t('rMarried') }, { v: 'separated', label: t('rSeparated') }, { v: 'na', label: t('preferNot') }]} />
      <Label>{t('focusAreas')}</Label>
      <Chips multi value={a.focus ?? []} onChange={(v) => setA((x) => ({ ...x, focus: v as AboutDetails['focus'] }))}
        options={[{ v: 'career', label: t('career') }, { v: 'love', label: t('love') }, { v: 'money', label: t('money') }, { v: 'health', label: t('health') }, { v: 'family', label: t('family') },
          { v: 'education', label: t('fEducation') }, { v: 'spiritual', label: t('fSpiritual') }, { v: 'travel', label: t('fTravel') }]} />
      <Field label={t('occupation')} value={a.occupation ?? ''} onChangeText={(v) => setA((x) => ({ ...x, occupation: v.slice(0, 80) }))} placeholder={t('occupationPh')} />
      <Field label={t('currentCity')} value={a.currentCity ?? ''} onChangeText={(v) => setA((x) => ({ ...x, currentCity: v.slice(0, 80) }))} placeholder={t('currentCityPh')} />
      <Button testID="about-save" title={saveLabel ?? t('saveAndContinue')} kind="gold" onPress={() => onSave(a)} />
      {onSkip ? <Button title={t('skip')} kind="ghost" onPress={onSkip} style={{ marginTop: S.sm }} /> : null}
    </View>
  );
}
