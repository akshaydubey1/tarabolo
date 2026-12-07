import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
  computePanchang, dailyReading, formatInOffset, nakshatraName, pakshaName, signName, tithiName, varaName, weekdayOf,
  zoneOffsetMinutes,
} from '@tarabolo/engine';
import { analyzeVastu, calendarDay } from '@tarabolo/engine';
import { calendarPlaceFor } from '@/lib/calendarPlace';
import { scheduleCalendarNotifications } from '@/lib/notify';
import { GUIDANCE_HEADINGS, buildGuidance } from '@tarabolo/core';
import {
  Body, Button, Card, H1, H2, KV, Label, Pill, Row, Screen, ScoreBar, Section, Segmented, Sub, Columns } from '@/components/ui';
import { LangSwitch } from '@/components/LangSwitch';
import { RoadmapLetter } from '@/components/RoadmapLetter';
import { useT } from '@/lib/i18n';
import { useApp } from '@/lib/state';
import { effectiveVastu } from '@/lib/vastu';
import { C, S } from '@/theme';

export default function Today() {
  const { active, activeChart: chart, settings, updateSettings, isPremium, config, vastu } = useApp();
  const { t, lang, locale } = useT();
  const calPlace = calendarPlaceFor(settings, active);
  const calToday = useMemo(() => settings.calendars.map((id) => calendarDay(id, new Date(), calPlace, lang)),
    [settings.calendars.join(), calPlace.latitude, calPlace.longitude, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (settings.calNotify) scheduleCalendarNotifications({ enabled: true, ids: settings.calendars, time: settings.calNotifyTime, place: calPlace, lang, ask: false });
  }, [settings.calNotify, settings.calendars.join(), settings.calNotifyTime, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const vastuScore = useMemo(() => { const v = effectiveVastu(vastu); return v ? analyzeVastu(v).score : null; }, [vastu]);
  const mode = settings.mode;
  const now = useMemo(() => new Date(), []);
  const reading = useMemo(() => (chart ? dailyReading(chart, mode, now, lang) : null), [chart, mode, now, lang]);
  const guidance = useMemo(() => (chart ? buildGuidance(chart, mode, now, lang) : null), [chart, mode, now, lang]);
  const tz = active?.birth.timeZone ?? 'UTC';
  const offset = useMemo(() => { try { return zoneOffsetMinutes(tz, now); } catch { return 0; } }, [tz, now]);
  const panchang = useMemo(
    () => (active ? computePanchang(now, active.birth.latitude, active.birth.longitude, offset) : null),
    [active, now, offset],
  );
  if (!chart || !reading || !active || !guidance) return null;
  const tm = (d: Date | null) => (d ? formatInOffset(d, offset) : '—');
  const h = new Date().getHours();
  const greet = h < 12 ? t('goodMorning') : h < 17 ? t('goodAfternoon') : t('goodEvening');
  const vs = (i: number) => signName(i, lang, 'vedic');
  const ws = (i: number) => signName(i, lang, 'western');

  const big3 = mode === 'vedic'
    ? [
      { k: t('rashi'), v: vs(chart.vedic.rashi), g: '☽' },
      { k: t('nakshatra'), v: nakshatraName(chart.vedic.nakshatra.index, lang), g: '✶' },
      { k: t('lagna'), v: chart.vedic.lagnaSign !== null ? vs(chart.vedic.lagnaSign) : '—', g: '↑' },
    ]
    : [
      { k: t('sun'), v: ws(chart.western.sunSign), g: '☉' },
      { k: t('moon'), v: ws(chart.western.moonSign), g: '☽' },
      { k: t('rising'), v: chart.western.risingSign !== null ? ws(chart.western.risingSign) : '—', g: '↑' },
    ];
  const heads = GUIDANCE_HEADINGS[lang];

  return (
    <Screen width="wide">
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Sub>{now.toLocaleDateString(locale, { weekday: 'long', month: 'long', day: 'numeric' })}</Sub>
          <H1>{greet}, {active.name.split(' ')[0]}</H1>
          <View style={{ alignSelf: 'flex-start', marginTop: 6 }}><LangSwitch /></View>
        </View>
        <Row>
          <Pressable onPress={() => router.push('/profiles')} accessibilityLabel={t('profiles')} hitSlop={8}
            style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.violet, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{active.name[0]?.toUpperCase()}</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/settings')} accessibilityLabel={t('settings')} hitSlop={8}
            style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line }}>
            <Text style={{ color: C.text, fontSize: 18 }}>⚙︎</Text>
          </Pressable>
        </Row>
      </Row>

      <View style={{ marginTop: S.lg }}>
        <Segmented value={mode} onChange={(m) => updateSettings({ mode: m })}
          options={[{ value: 'vedic', label: t('vedic') }, { value: 'western', label: t('western') }, { value: 'both', label: t('both') }]} />
      </View>

      <Row style={{ marginTop: S.lg, gap: S.sm }}>
        {big3.map((b) => (
          <View key={b.k} style={{ flex: 1, backgroundColor: C.card, borderRadius: 16, padding: S.md, borderWidth: 1, borderColor: C.line, alignItems: 'center' }}>
            <Text style={{ fontSize: 20, color: C.gold }}>{b.g}</Text>
            <Text style={{ color: C.text, fontWeight: '700', marginTop: 4, textAlign: 'center' }} numberOfLines={2}>{b.v}</Text>
            <Sub style={{ fontSize: 14 }}>{b.k}</Sub>
          </View>
        ))}
      </Row>
      {mode === 'both' ? (
        <Sub style={{ marginTop: 6, textAlign: 'center', fontSize: 15 }}>
          {t('vedicLine', {
            rashi: vs(chart.vedic.rashi), nak: nakshatraName(chart.vedic.nakshatra.index, lang),
            lagna: chart.vedic.lagnaSign !== null ? ` · ${vs(chart.vedic.lagnaSign)} ${t('lagna')}` : '',
          })}
        </Sub>
      ) : null}

      <Columns main={<>
      <Card style={{ marginTop: S.lg, backgroundColor: C.cardHi }} accent={C.goldDim}>
        <Label>{t('yourDay', { emoji: reading.moon.emoji, sign: reading.moon.sign })}</Label>
        <H2 style={{ marginBottom: S.sm }}>{reading.headline}</H2>
        <Body>{reading.summary}</Body>
        <Row style={{ marginTop: S.md, gap: S.md, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, minWidth: 140 }}>
            <Text style={{ color: C.green, fontWeight: '700', fontSize: 15 }}>{t('doLabel')}</Text>
            <Body>{reading.doThis}</Body>
          </View>
          <View style={{ flex: 1, minWidth: 140 }}>
            <Text style={{ color: C.red, fontWeight: '700', fontSize: 15 }}>{t('avoidLabel')}</Text>
            <Body>{reading.avoidThis}</Body>
          </View>
        </Row>
        <Row style={{ marginTop: S.md, gap: S.sm, flexWrap: 'wrap' }}>
          <Pill text={t('luckyColour', { v: reading.luckyColor })} color={C.gold} />
          <Pill text={t('luckyNumber', { v: reading.luckyNumber })} color={C.gold} />
        </Row>
      </Card>

      <Card>
        <ScoreBar label={t('love')} value={reading.scores.love} color={C.rose} />
        <ScoreBar label={t('career')} value={reading.scores.career} color={C.gold} />
        <ScoreBar label={t('energy')} value={reading.scores.energy} color={C.teal} />
        <ScoreBar label={t('mood')} value={reading.scores.mood} color={C.violet} />
      </Card>

      <Section title={heads.title}>
        <RoadmapLetter chart={chart} mode={mode} name={active.name} region={settings.region}
          onAsk={() => router.push({ pathname: '/ask', params: { q: t('sugFuture') } })} />
      </Section>
      </>} side={<>

      {reading.vedic ? (
        <Section title={t('jyotishToday')}>
          <Card>
            <KV k={t('taraBala')} v={`${reading.vedic.taraGood ? '✓' : '⚠'} ${reading.vedic.taraBala} · ${reading.vedic.taraGood ? t('favourable') : t('goGently')}`} vColor={reading.vedic.taraGood ? C.green : C.rose} />
            <KV k={t('chandraFromRashi')} v={`${reading.vedic.chandraGood ? '✓' : '•'} ${t('houseN', { n: reading.vedic.chandraHouse })} · ${reading.vedic.chandraGood ? t('supportive') : t('mixed')}`} vColor={reading.vedic.chandraGood ? C.green : C.rose} />
            <KV k={t('runningDasha')} v={reading.vedic.dasha} />
            {reading.vedic.sadeSati ? <KV k={t('saturn')} v={reading.vedic.sadeSati} vColor={C.gold} /> : null}
          </Card>
        </Section>
      ) : null}

      {panchang ? (
        <Section title={t('panchang')} right={<Pressable onPress={() => router.push('/panchang')}><Text style={{ color: C.gold, fontWeight: '700' }}>{t('fullView')}</Text></Pressable>}>
          <Card onPress={() => router.push('/panchang')}>
            <Sub style={{ marginBottom: 6 }}>{t('forPlace', { place: active.birth.placeName?.split(',')[0] ?? '', vara: varaName(weekdayOf(panchang.vara.english), lang) })}</Sub>
            <KV k={t('tithi')} v={`${pakshaName(panchang.tithi.paksha, lang)} · ${tithiName(panchang.tithi.index, lang)}`} />
            <KV k={t('nakshatra')} v={`${nakshatraName(panchang.nakshatra.index - 1, lang)} (${panchang.nakshatra.pada})`} />
            <KV k={t('sunriseSunset')} v={`${tm(panchang.sunrise)} · ${tm(panchang.sunset)}`} />
            <KV k={t('rahuKaal')} v={panchang.rahuKaal ? `⚠ ${tm(panchang.rahuKaal.start)}–${tm(panchang.rahuKaal.end)} · ${t('avoidTime')}` : '—'} vColor={C.rose} />
          </Card>
        </Section>
      ) : null}

      <Section title={t('todayInCalendars')} right={<Pressable onPress={() => router.push('/calendars')}><Text style={{ color: C.gold, fontWeight: '700' }}>{t('editCalendars')}</Text></Pressable>}>
        <Card onPress={() => router.push('/calendars')}>
          {calToday.length === 0 ? <Sub>{t('chooseCalendars')}</Sub> : null}
          {calToday.map((c) => (
            <View key={c.id} style={{ paddingVertical: 4 }}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }} gap={S.sm}>
                <Sub style={{ flex: 1 }} numberOfLines={1}>{c.name.split(' (')[0]}</Sub>
                <Text style={{ color: C.text, fontWeight: '600', flex: 1.4, textAlign: 'right' }}>{c.date}</Text>
              </Row>
              {c.festivals.map((f) => <Text key={f} style={{ color: C.gold, fontWeight: '600', textAlign: 'right' }}>✦ {f}</Text>)}
            </View>
          ))}
        </Card>
      </Section>

      <Section title={t('vastu')}>
        <Card onPress={() => router.push('/vastu')} accent={C.goldDim}>
          <Row style={{ alignItems: 'center' }} gap={S.md}>
            <Text style={{ fontSize: 28 }}>🏠</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontWeight: '700', fontSize: 16 }}>{t('vastuTitle')}</Text>
              <Sub>{vastuScore != null ? `${t('vastuScore')}: ${vastuScore}/100` : t('vastuCardSub')}</Sub>
            </View>
            <Text style={{ color: C.gold, fontSize: 20 }}>›</Text>
          </Row>
        </Card>
      </Section>

      {mode !== 'vedic' && reading.transits.length > 0 ? (
        <Section title={t('transitsToChart')}>
          <Card>
            {reading.transits.map((tr, i) => (
              <Row key={i} style={{ alignItems: 'flex-start', paddingVertical: 6 }}>
                <Text style={{ color: tr.nature === 'easy' ? C.teal : tr.nature === 'hard' ? C.rose : C.gold, fontSize: 17, fontWeight: '800', width: 20 }} accessibilityLabel={t(tr.nature === 'easy' ? 'aspectEasy' : tr.nature === 'hard' ? 'aspectHard' : 'aspectMixed')}>{tr.nature === 'easy' ? '✓' : tr.nature === 'hard' ? '⚠' : '•'}</Text>
                <Body style={{ flex: 1 }}>{tr.text}</Body>
              </Row>
            ))}
          </Card>
        </Section>
      ) : null}

      {!isPremium && config.models.subscription ? (
        <Card accent={C.gold} style={{ marginTop: S.xl }} onPress={() => router.push('/premium')}>
          <Label>{t('premiumTitle')}</Label>
          <Body>{t('premiumPitch')}</Body>
          <Button title={t('seePlans')} kind="gold" small style={{ marginTop: S.md, alignSelf: 'flex-start' }} onPress={() => router.push('/premium')} />
        </Card>
      ) : null}

      <Section title={t('explore')}>
        <Row style={{ flexWrap: 'wrap', gap: S.sm }}>
          {[
            { k: t('learnAstrology'), h: '/learn' as const },
            { k: t('reportsStore'), h: '/premium' as const },
            { k: t('familyProfiles'), h: '/profiles' as const },
            { k: t('moonCalendar'), h: '/panchang' as const },
          ].map((x) => (
            <Pressable key={x.k} onPress={() => router.push(x.h)} style={{ paddingVertical: 10, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: C.line, backgroundColor: C.card }}>
              <Text style={{ color: C.text, fontWeight: '600' }}>{x.k}</Text>
            </Pressable>
          ))}
        </Row>
      </Section>
      </>} />
      <Sub style={{ marginTop: S.xl, textAlign: 'center', fontSize: 14 }}>
        {t('footer', { a: chart.ayanamsa.toFixed(2), k: settings.ayanamsa, h: settings.houseSystem })}
      </Sub>
    </Screen>
  );
}
