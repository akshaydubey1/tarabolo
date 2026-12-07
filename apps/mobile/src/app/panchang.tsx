import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  computePanchang, formatInOffset, karanaName, moonCalendar, nakshatraName, pakshaName, planetName, signName, tithiName, varaName, weekdayOf, yogaName, zoneOffsetMinutes,
} from '@tarabolo/engine';
import { PickedPlace, PlaceSearch } from '@/components/PlaceSearch';
import { TopBar } from '@/components/TopBar';
import { Card, KV, Label, Row, Screen, Section, Sub } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { useApp } from '@/lib/state';
import { C, S } from '@/theme';

export default function PanchangScreen() {
  const { active, settings } = useApp();
  const { t, lang, locale } = useT();
  const [dayOffset, setDayOffset] = useState(0);
  const [place, setPlace] = useState<PickedPlace | null>(null);
  const picked = place ?? (active ? { label: active.birth.placeName ?? 'Birth place', latitude: active.birth.latitude, longitude: active.birth.longitude, timeZone: active.birth.timeZone ?? 'UTC' } : null);
  const loc = picked ? { ...picked, name: picked.label.split(',')[0] } : null;
  const at = useMemo(() => new Date(Date.now() + dayOffset * 86400000), [dayOffset]);
  const offset = useMemo(() => { try { return loc ? zoneOffsetMinutes(loc.timeZone, at) : 0; } catch { return 0; } }, [loc, at]);
  const p = useMemo(() => (loc ? computePanchang(at, loc.latitude, loc.longitude, offset) : null), [loc, at, offset]);
  const local = new Date(at.getTime() + offset * 60000);
  const cal = useMemo(() => moonCalendar(local.getUTCFullYear(), local.getUTCMonth(), offset), [local.getUTCFullYear(), local.getUTCMonth(), offset]);
  if (!p || !loc) return null;
  const tm = (d: Date | null) => (d ? formatInOffset(d, offset) : '—');
  const till = (d: Date | null) => (d ? ` · ${t('till', { t: tm(d) })}` : '');
  const wd = weekdayOf(p.vara.english);
  const firstWeekday = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1)).getUTCDay();

  return (
    <Screen padBottom={60}>
      <TopBar title={t('panchang')} />
      <PlaceSearch label={t('location')} value={picked} onPick={(x) => x && setPlace(x)} region={settings.region} placeholder={t('changeCity')} />
      <Row style={{ justifyContent: 'space-between', marginVertical: S.md }}>
        <Pressable onPress={() => setDayOffset((d) => d - 1)}><Text style={{ color: C.gold, fontWeight: '700' }}>{t('prev')}</Text></Pressable>
        <Text style={{ color: C.text, fontWeight: '700' }}>{p.date} · {varaName(wd, lang)}</Text>
        <Pressable onPress={() => setDayOffset((d) => d + 1)}><Text style={{ color: C.gold, fontWeight: '700' }}>{t('next')}</Text></Pressable>
      </Row>

      <Card accent={C.goldDim}>
        <Label>{t('panchaAnga')}</Label>
        <KV k={t('vara')} v={`${varaName(wd, lang)} (${planetName(p.vara.lord as 'Sun', lang)})`} />
        <KV k={t('tithi')} v={`${pakshaName(p.tithi.paksha, lang)} ${tithiName(p.tithi.index, lang)}${till(p.tithi.endsAt)}`} />
        <KV k={t('nakshatra')} v={`${nakshatraName(p.nakshatra.index - 1, lang)} ${p.nakshatra.pada}${till(p.nakshatra.endsAt)}`} />
        <KV k={t('yoga')} v={`${yogaName(p.yoga.index, p.yoga.name, lang)}${till(p.yoga.endsAt)}`} />
        <KV k={t('karana')} v={karanaName(p.karana.name, lang)} />
      </Card>
      <Card>
        <KV k={t('sunrise')} v={tm(p.sunrise)} />
        <KV k={t('sunset')} v={tm(p.sunset)} />
        <KV k={t('moonrise')} v={tm(p.moonrise)} />
        <KV k={t('moonSign')} v={signName(p.moonSign.index, lang, 'vedic')} />
        <KV k={t('sunSign')} v={signName(p.sunSign.index, lang, 'vedic')} />
      </Card>
      <Card>
        <Label>{t('timings')}</Label>
        <KV k={t('abhijit')} v={p.abhijit ? `✓ ${tm(p.abhijit.start)}–${tm(p.abhijit.end)} · ${t('goodTime')}` : '—'} vColor={C.green} />
        <KV k={t('rahuKaal')} v={p.rahuKaal ? `⚠ ${tm(p.rahuKaal.start)}–${tm(p.rahuKaal.end)} · ${t('avoidTime')}` : '—'} vColor={C.rose} />
        <KV k={t('yamaganda')} v={p.yamaganda ? `⚠ ${tm(p.yamaganda.start)}–${tm(p.yamaganda.end)}` : '—'} vColor={C.rose} />
        <KV k={t('gulika')} v={p.gulika ? `⚠ ${tm(p.gulika.start)}–${tm(p.gulika.end)}` : '—'} vColor={C.rose} />
      </Card>

      <Section title={t('moonCalendarOf', { m: local.toLocaleDateString(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }) })}>
        <Card>
          <Row style={{ gap: 0 }}>
            {t('weekdaysShort').split(',').map((d, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', color: C.faint, fontSize: 15 }}>{d}</Text>)}
          </Row>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
            {Array.from({ length: firstWeekday }).map((_, i) => <View key={`e${i}`} style={{ width: `${100 / 7}%` }} />)}
            {cal.map((d) => (
              <View key={d.day} style={{ width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 6, borderRadius: 8, backgroundColor: d.day === local.getUTCDate() ? C.cardHi : 'transparent' }}>
                <Text style={{ fontSize: 18 }}>{d.emoji}</Text>
                <Text style={{ color: C.sub, fontSize: 14 }}>{d.day}</Text>
              </View>
            ))}
          </View>
          <Sub style={{ marginTop: S.sm }}>{p.moon.emoji} {t('lit', { p: (p.moon.illumination * 100).toFixed(0) })}</Sub>
        </Card>
      </Section>
      <Sub style={{ fontSize: 14 }}>{t('timesLocal', { place: loc.name, tz: loc.timeZone })}</Sub>
    </Screen>
  );
}
