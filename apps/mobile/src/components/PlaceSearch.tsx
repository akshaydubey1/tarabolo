import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { timeZoneAt } from '@tarabolo/engine';
import type { Region } from '@tarabolo/core';
import { useT } from '@/lib/i18n';
import { usePlaceSearch } from '@/lib/usePlaceSearch';
import { C, R, S } from '@/theme';
import { Button, Field, Row, Sub } from './ui';

export interface PickedPlace {
  label: string;
  latitude: number;
  longitude: number;
  timeZone: string;
}

export function PlaceSearch({
  label, value, onPick, region, error, placeholder, initialQuery,
}: {
  initialQuery?: string;
  label?: string;
  value: PickedPlace | null;
  onPick: (p: PickedPlace | null) => void;
  region: Region;
  error?: string;
  placeholder?: string;
}) {
  const { t, locale } = useT();
  const [query, setQuery] = useState(value?.label ?? initialQuery ?? '');
  const [manual, setManual] = useState(false);
  const [mName, setMName] = useState('');
  const [mLat, setMLat] = useState('');
  const [mLon, setMLon] = useState('');
  const picking = !value || query !== value.label;
  const { results, loading, error: searchError, total } = usePlaceSearch(picking ? query : '', region);

  const lat = Number(mLat);
  const lon = Number(mLon);
  const manualValid = mLat.trim() !== '' && mLon.trim() !== '' && Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
  const manualTz = manualValid ? timeZoneAt(lat, lon) : '';

  return (
    <View>
      <Field
        label={label ?? t('placeOfBirth')}
        value={query}
        onChangeText={(t) => { setQuery(t); if (value && t !== value.label) onPick(null); }}
        placeholder={placeholder ?? t('placePh')}
        autoCorrect={false}
        autoCapitalize="words"
        error={error}
        hint={total ? t('placeHint', { n: total.toLocaleString(locale) }) : undefined}
      />
      {picking && query.trim().length >= 2 ? (
        <View style={{ backgroundColor: C.bg2, borderRadius: R.md, borderWidth: 1, borderColor: C.line, marginTop: -S.sm, marginBottom: S.md, overflow: 'hidden' }}>
          {results.map((p) => (
            <Pressable key={`${p.label}|${p.latitude}|${p.longitude}`} accessibilityRole="button"
              onPress={() => { onPick({ label: p.label, latitude: p.latitude, longitude: p.longitude, timeZone: p.timeZone }); setQuery(p.label); setManual(false); }}
              style={({ pressed }) => ({ padding: 12, borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: pressed ? C.cardHi : 'transparent' })}>
              <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }}>{p.name}</Text>
              <Text style={{ color: C.sub, fontSize: 15, marginTop: 2 }}>
                {[p.state && p.state !== p.name ? p.state : '', p.country].filter(Boolean).join(', ')}
                {p.population >= 1000 ? ` · ${t('pop')} ${p.population >= 1e6 ? `${(p.population / 1e6).toFixed(1)}M` : `${Math.round(p.population / 1000)}k`}` : ''}
              </Text>
            </Pressable>
          ))}
          {loading ? (
            <Row style={{ padding: 12 }}><ActivityIndicator color={C.gold} size="small" /><Sub>{t('searching')}</Sub></Row>
          ) : results.length === 0 ? (
            <Sub style={{ padding: 12 }}>{t('noMatch')}</Sub>
          ) : null}
          {searchError ? <Sub style={{ padding: 12, color: C.gold }}>{t('offlineList')}</Sub> : null}
          <Pressable onPress={() => setManual((m) => !m)} style={{ padding: 12 }}>
            <Text style={{ color: C.violet, fontWeight: '700' }}>{manual ? t('hideCoords') : t('cantFind')}</Text>
          </Pressable>
        </View>
      ) : null}

      {manual ? (
        <View style={{ backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.line, padding: S.md, marginBottom: S.md }}>
          <Sub style={{ marginBottom: S.sm }}>{t('coordsHelp')}</Sub>
          <Field label={t('placeName')} value={mName} onChangeText={setMName} placeholder="e.g. Chandur Bazar" />
          <Row style={{ gap: S.sm, alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Field label={t('latitude')} value={mLat} onChangeText={(t) => {
                const parts = t.split(',');
                if (parts.length === 2) { setMLat(parts[0].trim()); setMLon(parts[1].trim()); } else setMLat(t);
              }} placeholder="21.06" keyboardType="numbers-and-punctuation" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label={t('longitude')} value={mLon} onChangeText={setMLon} placeholder="77.73" keyboardType="numbers-and-punctuation" />
            </View>
          </Row>
          {manualValid ? <Sub style={{ marginBottom: S.sm }}>{t('tzFromCoords', { tz: manualTz })}</Sub> : null}
          <Button small kind="gold" title={t('useThisPlace')} disabled={!manualValid}
            onPress={() => {
              const lbl = mName.trim() || `${lat.toFixed(3)}°, ${lon.toFixed(3)}°`;
              onPick({ label: lbl, latitude: lat, longitude: lon, timeZone: manualTz });
              setQuery(lbl);
              setManual(false);
            }} style={{ alignSelf: 'flex-start' }} />
        </View>
      ) : null}

      {value && !picking ? (
        <Sub style={{ marginTop: -S.sm, marginBottom: S.md }}>📍 {value.latitude.toFixed(3)}°, {value.longitude.toFixed(3)}° · {value.timeZone}</Sub>
      ) : null}
    </View>
  );
}
