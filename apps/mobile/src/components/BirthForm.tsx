import React, { useState } from 'react';
import { Switch, View } from 'react-native';
import type { Profile } from '@/lib/types';
import { useT } from '@/lib/i18n';
import { uid, useApp } from '@/lib/state';
import { PickedPlace, PlaceSearch } from './PlaceSearch';
import { clearBirthDraft, readBirthDraft } from '@/lib/draft';
import { C, S } from '@/theme';
import { Button, Field, Label, Row, Segmented, Sub } from './ui';

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function BirthForm({
  initial, relation = 'me', submitLabel = 'Save', onSubmit, showRelation = false,
}: {
  initial?: Profile;
  relation?: Profile['relation'];
  submitLabel?: string;
  onSubmit: (p: Profile) => void;
  showRelation?: boolean;
}) {
  const [draft] = useState(() => (initial || relation !== 'me' ? null : readBirthDraft()));
  const [name, setName] = useState(initial?.name ?? draft?.name ?? '');
  const [rel, setRel] = useState<Profile['relation']>(initial?.relation ?? relation);
  const [date, setDate] = useState(initial?.birth.date ?? draft?.date ?? '');
  const [time, setTime] = useState(initial?.birth.time ?? draft?.time ?? '');
  const [timeKnown, setTimeKnown] = useState(initial ? initial.birth.timeKnown !== false : !draft?.timeUnknown);
  const { settings } = useApp();
  const { t } = useT();
  const [place, setPlace] = useState<PickedPlace | null>(
    initial ? { label: initial.birth.placeName ?? 'Custom place', latitude: initial.birth.latitude, longitude: initial.birth.longitude, timeZone: initial.birth.timeZone ?? 'UTC' } : null,
  );
  const [touched, setTouched] = useState(false);

  const dateErr = (() => {
    const m = DATE_RE.exec(date);
    if (!m) return t('errDate');
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    if (d.getUTCMonth() !== +m[2] - 1 || +m[1] < 1800 || d > new Date()) return t('errDateReal');
    return '';
  })();
  const timeErr = timeKnown && !TIME_RE.test(time) ? t('errTime') : '';
  const nameErr = name.trim() ? '' : t('errName');
  const placeErr = place ? '' : t('errPlace');
  const valid = !dateErr && !timeErr && !nameErr && !placeErr;

  const submit = () => {
    setTouched(true);
    if (!valid || !place) return;
    clearBirthDraft();
    onSubmit({
      id: initial?.id ?? uid(),
      name: name.trim(),
      relation: rel,
      birth: {
        date, time: timeKnown ? time : '12:00', timeKnown,
        latitude: place.latitude, longitude: place.longitude, timeZone: place.timeZone,
        placeName: place.label,
      },
    });
  };

  return (
    <View>
      <Field label={t('name')} value={name} onChangeText={setName} placeholder={t('namePh')} error={touched ? nameErr : ''} autoCapitalize="words" />
      {showRelation ? (
        <View style={{ marginBottom: S.md }}>
          <Label>{t('relationship')}</Label>
          <Segmented value={rel} onChange={setRel} options={[
            { value: 'partner', label: t('relPartner') }, { value: 'friend', label: t('relFriend') }, { value: 'family', label: t('relFamily') }, { value: 'me', label: t('relMe') },
          ]} />
        </View>
      ) : null}
      <Field label={t('dob')} value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" maxLength={10} error={touched ? dateErr : ''} />
      <Row style={{ justifyContent: 'space-between', marginBottom: S.sm }}>
        <Sub>{t('knowTime')}</Sub>
        <Switch value={timeKnown} onValueChange={setTimeKnown} trackColor={{ true: C.violet, false: C.line }} thumbColor={C.text} />
      </Row>
      {timeKnown ? (
        <Field label={t('tob')} value={time} onChangeText={setTime} placeholder={t('tobPh')} keyboardType="numbers-and-punctuation" maxLength={5}
          hint={t('tobHint')} error={touched ? timeErr : ''} />
      ) : (
        <Sub style={{ marginBottom: S.md }}>{t('noTimeNote')}</Sub>
      )}
      <PlaceSearch value={place} onPick={setPlace} initialQuery={draft?.place} region={settings.region} error={touched ? placeErr : ''} />
      <Button title={submitLabel} onPress={submit} kind="gold" />
    </View>
  );
}
