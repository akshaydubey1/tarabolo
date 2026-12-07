import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { gunaMilan, personFromChart, planetName, synastry } from '@tarabolo/engine';
import { matchReport } from '@tarabolo/core';
import { Body, Button, Card, H1, H2, KV, Label, Pill, Row, Screen, ScoreBar, Section, Sub } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { EXPERTS_ENABLED } from '@/lib/release';
import { uid, useApp } from '@/lib/state';
import { C, S } from '@/theme';

export default function Match() {
  const { active, profiles, partnerId, setPartner, chartFor, settings, saveProfile } = useApp();
  const { t, lang } = useT();
  const others = profiles.filter((p) => p.id !== active?.id);
  const partner = others.find((p) => p.id === partnerId) ?? others[0] ?? null;
  const result = useMemo(() => {
    if (!active || !partner) return null;
    const a = chartFor(active);
    const b = chartFor(partner);
    return { a, b, guna: gunaMilan(personFromChart(a), personFromChart(b)), syn: synastry(a, b) };
  }, [active, partner, chartFor]);
  const mode = settings.mode;
  const report = useMemo(() => (result && active && partner ? matchReport(result.a, result.b, active.name, partner.name, mode, lang) : null), [result, active, partner, mode, lang]);

  return (
    <Screen>
      <H1>{t('compatibility')}</H1>
      <Sub>{t('compatSub')}</Sub>

      <Section title={t('compareWith')}>
        <Row style={{ flexWrap: 'wrap', gap: S.sm }}>
          {others.map((p) => (
            <Pressable key={p.id} onPress={() => setPartner(p.id)}
              style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: partner?.id === p.id ? C.gold : C.line, backgroundColor: partner?.id === p.id ? C.cardHi : C.card }}>
              <Text style={{ color: partner?.id === p.id ? C.gold : C.text, fontWeight: '600' }}>{p.name}</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => router.push({ pathname: '/profile-edit', params: { relation: 'partner' } })}
            style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderStyle: 'dashed', borderColor: C.violet }}>
            <Text style={{ color: C.violet, fontWeight: '700' }}>{t('addPerson')}</Text>
          </Pressable>
        </Row>
      </Section>

      {!result || !partner || !active || !report ? (
        <Card style={{ marginTop: S.lg }}>
          <Body>{t('addPersonPitch')}</Body>
          <Button title={t('samplePartner')} kind="ghost" small style={{ marginTop: S.md, alignSelf: 'flex-start' }}
            onPress={() => {
              const p = { id: uid(), name: 'Priya (sample)', relation: 'partner' as const, birth: { date: '1993-02-11', time: '07:20', timeKnown: true, latitude: 28.6139, longitude: 77.209, timeZone: 'Asia/Kolkata', placeName: 'Delhi, India' } };
              saveProfile(p);
              setPartner(p.id);
            }} />
        </Card>
      ) : (
        <>
          <Section title={t('ashtakoota')}>
            <Card accent={C.gold}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <View style={{ flex: 1, paddingRight: S.md }}>
                  <Label>{active.name} × {partner.name}</Label>
                  <H2>{report.headline}</H2>
                </View>
                <Text style={{ color: C.gold, fontSize: 40, fontWeight: '800' }}>{report.total}<Text style={{ fontSize: 18, color: C.sub }}>/36</Text></Text>
              </Row>
              <Body style={{ marginTop: S.sm }}>{report.summary}</Body>
            </Card>
          </Section>

          <Section title={t('sideBySide')}>
            <Card>
              <Row style={{ paddingBottom: 6, borderBottomWidth: 1, borderColor: C.line }}>
                <Text style={{ flex: 1.1 }} />
                <Text style={{ flex: 1, color: C.gold, fontWeight: '700' }}>{active.name.split(' ')[0]}</Text>
                <Text style={{ flex: 1, color: C.rose, fontWeight: '700' }}>{partner.name.split(' ')[0]}</Text>
              </Row>
              {report.comparison.map((r) => (
                <Row key={r.label} style={{ paddingVertical: 7, borderBottomWidth: 1, borderColor: C.line }}>
                  <Sub style={{ flex: 1.1 }}>{r.label}</Sub>
                  <Text style={{ flex: 1, color: C.text }}>{r.a}</Text>
                  <Text style={{ flex: 1, color: C.text }}>{r.b}</Text>
                </Row>
              ))}
            </Card>
          </Section>

          <Section title={t('kootaByKoota')}>
            {report.kootas.map((k) => (
              <Card key={k.name} accent={k.level === 'care' ? C.amber : k.level === 'strong' ? C.green : undefined}>
                <ScoreBar label={`${k.level === 'strong' ? '✓ ' : k.level === 'care' ? '⚠ ' : ''}${k.label} · ${k.meaning}`} value={k.score} max={k.max} color={k.level === 'strong' ? C.green : k.level === 'care' ? C.amber : C.gold} />
                <Body style={{ marginTop: 4 }}>{k.text}</Body>
                {k.help.map((h, i) => <Body key={i} style={{ marginTop: 4, color: C.teal }}>→ {h}</Body>)}
              </Card>
            ))}
            <Card>
              <Label>{t('manglik')}</Label>
              <Body>{report.manglik.text}</Body>
              {report.manglik.help.map((h, i) => <Body key={i} style={{ marginTop: 4, color: C.teal }}>→ {h}</Body>)}
            </Card>
          </Section>

          {report.synastry ? (
            <Section title={t('westernSynastry')}>
              <Card accent={C.violet}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <H2>{t('chemistry')}</H2>
                  <Text style={{ color: C.violet, fontSize: 36, fontWeight: '800' }}>{result.syn.score}%</Text>
                </Row>
                {result.syn.categories.map((c) => <ScoreBar key={c.name} label={t(({ Love: 'love', Communication: 'communication', Stability: 'stability', Passion: 'passion' } as const)[c.name as 'Love'])} value={c.score} max={100} color={C.violet} />)}
              </Card>
              <Card>
                <Label>{t('strongestLinks')}</Label>
                {result.syn.aspects.slice(0, 6).map((a, i) => (
                  <KV key={i} k={`${active.name.split(' ')[0]}: ${planetName(a.a, lang)} ${a.glyph} ${partner.name.split(' ')[0]}: ${planetName(a.b, lang)}`} v={`${a.nature === 'easy' ? '✓' : a.nature === 'hard' ? '⚠' : '•'} ${a.type} ${a.orb.toFixed(1)}° · ${t(a.nature === 'easy' ? 'aspectEasy' : a.nature === 'hard' ? 'aspectHard' : 'aspectMixed')}`}
                    vColor={a.nature === 'easy' ? C.teal : a.nature === 'hard' ? C.rose : C.gold} />
                ))}
              </Card>
            </Section>
          ) : null}

          <Section title={t('whatIsStrong')}>
            <Card>{report.strengths.map((x, i) => <Body key={i} style={{ marginBottom: 6 }}>✓ {x}</Body>)}</Card>
          </Section>
          {report.keepInMind.length ? (
            <Section title={t('keepInMind')}>
              <Card>{report.keepInMind.map((x, i) => <Body key={i} style={{ marginBottom: 6 }}>• {x}</Body>)}</Card>
            </Section>
          ) : null}
          {report.canHelp.length ? (
            <Section title={t('whatCanHelp')}>
              <Card>{report.canHelp.map((x, i) => <Body key={i} style={{ marginBottom: 6, color: C.teal }}>→ {x}</Body>)}</Card>
            </Section>
          ) : null}
          <Section title={t('whatWouldBeBest')}>
            <Card accent={C.gold}>
              {report.best.map((x, i) => <Body key={i} style={{ marginBottom: 6 }}>{i + 1}. {x}</Body>)}
              <Sub style={{ marginTop: S.sm }}>{report.note}</Sub>
              <Button title={t('downloadMatchPdf')} kind="ghost" small style={{ marginTop: S.md, alignSelf: 'flex-start' }}
                onPress={() => router.push({ pathname: '/report', params: { kind: 'match', partner: partner.id } })} />
              <Button title={t('askAboutMatch')} kind="gold" small style={{ marginTop: S.md, alignSelf: 'flex-start' }}
                onPress={() => router.push({ pathname: '/ask', params: { q: t('matchQ', { name: partner.name.split(' ')[0] }) } })} />
            </Card>
          </Section>

          <Card style={{ marginTop: S.lg }}>
            <Body>{t('reportPitch')}</Body>
            <Row style={{ marginTop: S.md, gap: S.sm }}>
              <Button title={t('getReport')} kind="gold" small onPress={() => router.push('/premium')} />
              {EXPERTS_ENABLED ? <Button title={t('askExpert')} kind="ghost" small onPress={() => router.push('/experts')} /> : null}
            </Row>
          </Card>
        </>
      )}
    </Screen>
  );
}
