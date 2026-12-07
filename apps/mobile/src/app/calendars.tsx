// World calendars: pick several, see today in each (with festivals), what is coming up, and set a daily notification.
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { CALENDARS, CalendarId, calendarDay, upcomingObservances } from '@tarabolo/engine';
import { PlaceSearch } from '@/components/PlaceSearch';
import { TopBar } from '@/components/TopBar';
import { Body, Button, Card, Field, Label, Row, Screen, Section, Sub } from '@/components/ui';
import { calendarPlaceFor } from '@/lib/calendarPlace';
import { useT } from '@/lib/i18n';
import { NotifyStatus, scheduleCalendarNotifications } from '@/lib/notify';
import { useApp } from '@/lib/state';
import { C, R, S } from '@/theme';

export default function Calendars() {
  const { t, lang, locale } = useT();
  const { settings, updateSettings, active } = useApp();
  const place = calendarPlaceFor(settings, active);
  const [status, setStatus] = useState<NotifyStatus | null>(null);
  const [time, setTime] = useState(settings.calNotifyTime);
  const ids = settings.calendars;

  const today = useMemo(() => ids.map((id) => calendarDay(id, new Date(), place, lang)), [ids.join(), place.latitude, place.longitude, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const [upcoming, setUpcoming] = useState<ReturnType<typeof upcomingObservances> | null>(null);
  useEffect(() => {
    setUpcoming(null);
    const h = setTimeout(() => setUpcoming(upcomingObservances(ids, new Date(Date.now() + 86400000), 45, place, lang)), 30);
    return () => clearTimeout(h);
  }, [ids.join(), place.latitude, place.longitude, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (id: CalendarId) => updateSettings({ calendars: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id] });
  const applyNotify = async (enabled: boolean, at = time) => {
    updateSettings({ calNotify: enabled, calNotifyTime: at });
    const s = await scheduleCalendarNotifications({ enabled, ids, time: at, place, lang, ask: true });
    setStatus(s);
  };

  const group = (g: 'india' | 'world') => CALENDARS.filter((c) => c.group === g).map((c) => {
    const on = ids.includes(c.id);
    return (
      <Pressable key={c.id} onPress={() => toggle(c.id)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={c.name[0]}
        style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: 9, borderBottomWidth: 1, borderColor: C.line }}>
        <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: on ? C.gold : C.faint, backgroundColor: on ? C.fill : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          {on ? <Text style={{ color: C.onGold, fontWeight: '900', fontSize: 15 }}>✓</Text> : null}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: C.text, fontSize: 15 }}>{c.name[lang === 'hi' ? 1 : 0]}</Text>
          <Sub style={{ fontSize: 15 }}>{c.region[lang === 'hi' ? 1 : 0]}</Sub>
        </View>
      </Pressable>
    );
  });

  return (
    <Screen padBottom={60}>
      <TopBar title={t('calendarsTitle')} />
      <Body style={{ color: C.sub, marginBottom: S.md }}>{t('calendarsIntro')}</Body>

      <Section title={t('todayInCalendars')}>
        {today.length === 0 ? <Card><Sub>{t('chooseCalendars')}</Sub></Card> : null}
        {today.map((c) => (
          <Card key={c.id} accent={c.festivals.length ? C.gold : undefined}>
            <Sub style={{ fontSize: 15 }}>{c.name}</Sub>
            <Text testID={`cal-${c.id}`} style={{ color: C.text, fontSize: 17, fontWeight: '700', marginTop: 2 }}>{c.date}</Text>
            {c.detail ? <Sub>{c.detail}</Sub> : null}
            {c.festivals.map((f) => <Text key={f} style={{ color: C.gold, marginTop: 4, fontWeight: '600' }}>✦ {f}</Text>)}
          </Card>
        ))}
      </Section>

      <Section title={t('upcoming')}>
        <Card>
          {!upcoming ? <Sub>…</Sub> : upcoming.length === 0 ? <Sub>{t('noUpcoming')}</Sub> : upcoming.map((d) => (
            <Row key={d.date.toISOString()} style={{ alignItems: 'flex-start', paddingVertical: 6, borderBottomWidth: 1, borderColor: C.line }} gap={S.md}>
              <Text style={{ color: C.gold, width: 92, fontWeight: '700' }}>{d.date.toLocaleDateString(locale, { day: 'numeric', month: 'short', weekday: 'short', timeZone: place.timeZone })}</Text>
              <View style={{ flex: 1 }}>{d.items.map((i) => <Body key={i.name}>{i.name}</Body>)}</View>
            </Row>
          ))}
        </Card>
      </Section>

      <Section title={t('dailyNotify')}>
        <Card>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Body>{t('dailyNotify')}</Body>
            <Switch value={settings.calNotify} onValueChange={(v) => applyNotify(v)} accessibilityLabel={t('dailyNotify')} />
          </Row>
          <Field label={t('notifyAt')} value={time} onChangeText={setTime} placeholder="07:00" maxLength={5}
            onBlur={() => /^\d{2}:\d{2}$/.test(time) && settings.calNotify && applyNotify(true, time)} />
          {status === 'scheduled' ? <Body style={{ color: C.green }}>✓ {t('notifyScheduled', { t: time })}</Body> : null}
          {status === 'denied' ? <Body style={{ color: C.rose }}>⚠ {t('notifyDenied')}</Body> : null}
          {status === 'unsupported' ? <Body style={{ color: C.sub }}>{t('notifyUnsupported')}</Body> : null}
        </Card>
      </Section>

      <Section title={t('chooseCalendars')}>
        <Card>
          <Label>{t('indiaCalendars')}</Label>
          {group('india')}
          <Label style={{ marginTop: S.lg }}>{t('worldCalendars')}</Label>
          {group('world')}
        </Card>
      </Section>

      <Section title={t('calPlace')}>
        <PlaceSearch label={t('location')} value={{ label: place.label, latitude: place.latitude, longitude: place.longitude, timeZone: place.timeZone ?? 'UTC' }}
          onPick={(x) => x && updateSettings({ calendarPlace: x })} region={settings.region} placeholder={t('changeCity')} />
        <Sub>{t('calPlaceHint')}</Sub>
        {settings.calendarPlace ? <Button small kind="ghost" title={active?.birth.placeName ?? ''} onPress={() => updateSettings({ calendarPlace: null })} style={{ marginTop: S.sm, alignSelf: 'flex-start' }} /> : null}
      </Section>
      <Sub style={{ marginTop: S.lg, borderRadius: R.sm }}>{t('calNote')}</Sub>
    </Screen>
  );
}
