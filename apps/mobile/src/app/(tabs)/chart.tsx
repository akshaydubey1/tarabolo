import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import {
  DASHA_THEMES, DASHA_THEMES_L, GANA_NAME, HOUSE_MEANING_L, NAKSHATRA_TRAITS, NAKSHATRA_TRAITS_L, PLANET_GLYPH, PLANET_MEANING, PlanetId,
  formatDegree, nakshatraName, planetName, signName, signTraits,
} from '@tarabolo/engine';
import { ChartWheel } from '@/components/ChartWheel';
import { KundliChart } from '@/components/KundliChart';
import { Body, Card, H1, KV, Label, Pill, Row, Screen, Section, Segmented, Sub, Button } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { useApp } from '@/lib/state';
import { C, S } from '@/theme';


export default function ChartScreen() {
  const { active, activeChart: chart, settings, updateSettings, isPremium } = useApp();
  const { width } = useWindowDimensions();
  const { t, lang, locale } = useT();
  const fmtDate = (d: Date) => d.toLocaleDateString(locale, { year: 'numeric', month: 'short' });
  const pn = (p: PlanetId) => planetName(p, lang);
  const themes = lang === 'en' ? DASHA_THEMES : DASHA_THEMES_L[lang];
  const [view, setView] = useState<'vedic' | 'western'>(settings.mode === 'western' ? 'western' : 'vedic');
  const [openDasha, setOpenDasha] = useState<number | null>(null);
  if (!chart || !active) return null;
  const size = Math.min(width - 2 * S.lg, 420);
  const v = settings.mode === 'both' ? view : settings.mode;
  const now = Date.now();

  return (
    <Screen>
      <H1>{t('chartOf', { name: active.name })}</H1>
      <Sub>{active.birth.date} · {chart.timeKnown ? active.birth.time : t('timeUnknown')} · {active.birth.placeName}</Sub>
      {settings.mode === 'both' ? (
        <View style={{ marginTop: S.md }}>
          <Segmented value={view} onChange={setView} options={[{ value: 'vedic', label: t('vedicKundli') }, { value: 'western', label: t('westernWheel') }]} />
        </View>
      ) : null}

      <View style={{ alignItems: 'center', marginVertical: S.lg }}>
        {v === 'western' ? <ChartWheel chart={chart} size={size} unknownLabel={t('birthTimeUnknown')} /> : <KundliChart chart={chart} size={size} style={settings.chartStyle} lang={lang} labels={{ lagna: t('lagna'), chandraLagna: t('chandraLagna'), rashi: t('rashi'), lagnaUnknown: t('lagnaUnknown') }} />}
      </View>
      {v === 'vedic' ? (
        <View>
          <Segmented value={settings.chartStyle} onChange={(chartStyle) => updateSettings({ chartStyle })}
            options={[{ value: 'north', label: t('northIndian') }, { value: 'south', label: t('southIndian') }]} />
        </View>
      ) : null}
      <Button title={`⬇ ${t('kundliPdf')}`} kind="gold" onPress={() => router.push('/report')} style={{ marginTop: S.md }} />

      {v === 'western' ? (
        <>
          <Section title={t('bigThree')}>
            <Card>
              {[
                { k: t('sun'), s: chart.western.sunSign },
                { k: t('moon'), s: chart.western.moonSign },
                ...(chart.western.risingSign !== null ? [{ k: t('rising'), s: chart.western.risingSign }] : []),
              ].map((b) => (
                <View key={b.k} style={{ marginBottom: S.md }}>
                  <Text style={{ color: C.gold, fontWeight: '700' }}>{b.k} · {signName(b.s, lang, 'western')}</Text>
                  <Body>{signTraits(b.s, lang).light} ({signTraits(b.s, lang).keywords})</Body>
                </View>
              ))}
            </Card>
          </Section>
          <Section title={t('planets')}>
            <Card>
              {chart.western.planets.map((p) => (
                <KV key={p.id} k={`${PLANET_GLYPH[p.id]}  ${pn(p.id)}${p.retrograde ? ' ℞' : ''}`}
                  v={`${signName(p.sign, lang, 'western')} ${p.degreeText}${p.house ? ` · H${p.house}` : ''}`} />
              ))}
              {chart.western.ascendant !== null ? <KV k={`ASC  ${t('rising')}`} v={`${signName(chart.western.risingSign!, lang, 'western')} ${formatDegree(chart.western.ascendant)}`} vColor={C.gold} /> : null}
              {chart.western.midheaven !== null ? <KV k="MC" v={`${signName(Math.floor(chart.western.midheaven / 30), lang, 'western')} ${formatDegree(chart.western.midheaven)}`} /> : null}
            </Card>
          </Section>
          <Section title={t('elementBalance')}>
            <Card>
              <Row style={{ gap: S.sm }}>
                {(Object.entries(chart.western.elements) as [string, number][]).map(([el, val]) => (
                  <View key={el} style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={{ color: C.text, fontWeight: '800', fontSize: 20 }}>{val}</Text>
                    <Sub>{t(el.toLowerCase() as 'fire' | 'earth' | 'air' | 'water')}</Sub>
                  </View>
                ))}
              </Row>
            </Card>
          </Section>
          <Section title={t('majorAspects')}>
            <Card>
              {chart.western.aspects.slice(0, 12).map((a, i) => (
                <KV key={i} k={`${PLANET_GLYPH[a.a]} ${a.glyph} ${PLANET_GLYPH[a.b]}  ${pn(a.a)}–${pn(a.b)}`} v={`${a.nature === 'easy' ? '✓' : a.nature === 'hard' ? '⚠' : '•'} ${a.type} ${a.orb.toFixed(1)}° · ${t(a.nature === 'easy' ? 'aspectEasy' : a.nature === 'hard' ? 'aspectHard' : 'aspectMixed')}`}
                  vColor={a.nature === 'easy' ? C.teal : a.nature === 'hard' ? C.rose : C.gold} />
              ))}
            </Card>
          </Section>
          {chart.western.cusps ? (
            <Section title={t('houses')}>
              <Card>
                {chart.western.cusps.map((c, i) => (
                  <KV key={i} k={`${t('houseN', { n: i + 1 })} · ${HOUSE_MEANING_L[lang][i].split(',')[0]}`} v={`${signName(Math.floor(c / 30), lang, 'western')} ${formatDegree(c)}`} />
                ))}
              </Card>
            </Section>
          ) : null}
        </>
      ) : (
        <>
          <Section title={t('janmaNakshatra')}>
            <Card accent={C.goldDim}>
              <Text style={{ color: C.gold, fontSize: 20, fontWeight: '700' }}>{nakshatraName(chart.vedic.nakshatra.index, lang)} · {chart.vedic.nakshatra.pada}</Text>
              <Body style={{ marginTop: 4 }}>{(lang === 'en' ? NAKSHATRA_TRAITS : NAKSHATRA_TRAITS_L[lang])[chart.vedic.nakshatra.index]}.</Body>
              <View style={{ marginTop: S.sm }}>
                <KV k={t('rulingPlanet')} v={pn(chart.vedic.nakshatra.info.lord)} />
                <KV k={t('deity')} v={chart.vedic.nakshatra.info.deity} />
                <KV k={t('symbol')} v={chart.vedic.nakshatra.info.symbol} />
                <KV k={t('ganaYoni')} v={`${GANA_NAME[chart.vedic.nakshatra.info.gana][lang]} · ${chart.vedic.nakshatra.info.yoni}`} />
                <KV k={t('moonSignRashi')} v={signName(chart.vedic.rashi, lang, 'vedic')} />
                <KV k={t('lagna')} v={chart.vedic.lagnaSign !== null ? `${signName(chart.vedic.lagnaSign, lang, 'vedic')} ${formatDegree(chart.vedic.lagna!)}` : t('needsTime')} />
              </View>
            </Card>
          </Section>
          <Section title={t('grahas')}>
            <Card>
              {chart.vedic.planets.map((p) => (
                <KV key={p.id} k={`${pn(p.id)}${lang === 'en' ? '' : ` (${p.id})`}${p.retrograde && p.id !== 'Rahu' && p.id !== 'Ketu' ? ' ℞' : ''}`}
                  v={`${signName(p.sign, lang, 'vedic')} ${p.degreeText}${p.house ? ` · ${t('bhavaShort')}${p.house}` : ''} · ${nakshatraName(p.nakshatra.index, lang)}`} />
              ))}
            </Card>
            <Sub>{t('bhavaNote', { a: chart.ayanamsa.toFixed(3), k: settings.ayanamsa })}</Sub>
          </Section>
          <Section title={t('vimshottari')}>
            {chart.vedic.currentDasha.maha ? (
              <Card accent={C.gold}>
                <Label>{t('nowRunning')}</Label>
                <Text style={{ color: C.text, fontSize: 18, fontWeight: '700' }}>
                  {t('mahaAntar', { maha: pn(chart.vedic.currentDasha.maha.lord), antar: pn(chart.vedic.currentDasha.antar?.lord ?? chart.vedic.currentDasha.maha.lord) })}
                </Text>
                <Sub>{t('until', { a: fmtDate(chart.vedic.currentDasha.antar!.end), b: fmtDate(chart.vedic.currentDasha.maha.end) })}</Sub>
                <Body style={{ marginTop: S.sm }}>{t('theme', { t: themes[chart.vedic.currentDasha.maha.lord] })}</Body>
              </Card>
            ) : null}
            <Card>
              {chart.vedic.dashas.map((d, i) => {
                const current = d.start.getTime() <= now && d.end.getTime() > now;
                const open = openDasha === i;
                return (
                  <View key={i}>
                    <Pressable onPress={() => setOpenDasha(open ? null : i)}>
                      <KV k={`${open ? '▾' : '▸'} ${pn(d.lord)} · ${d.years}`} v={`${fmtDate(d.start)} – ${fmtDate(d.end)}`} vColor={current ? C.gold : undefined} />
                    </Pressable>
                    {open ? (
                      isPremium || current ? (
                        <View style={{ paddingLeft: S.lg, paddingBottom: S.sm }}>
                          {d.sub!.map((s, j) => {
                            const cur = s.start.getTime() <= now && s.end.getTime() > now;
                            return <KV key={j} k={`${pn(d.lord)}–${pn(s.lord)}`} v={`${fmtDate(s.start)} – ${fmtDate(s.end)}`} vColor={cur ? C.gold : undefined} />;
                          })}
                        </View>
                      ) : (
                        <Pressable onPress={() => router.push('/premium')} style={{ padding: S.md }}>
                          <Text style={{ color: C.gold }}>{t('antarLocked')}</Text>
                        </Pressable>
                      )
                    ) : null}
                  </View>
                );
              })}
            </Card>
          </Section>
          <Section title={t('manglikCheck')}>
            <Card>
              <Row style={{ gap: S.sm, marginBottom: 6 }}>
                <Pill text={chart.vedic.manglik.isManglik ? t('manglikYes', { s: chart.vedic.manglik.strength }) : t('notManglik')} color={chart.vedic.manglik.isManglik ? C.rose : C.green} />
              </Row>
              <Body>{chart.vedic.manglik.note.startsWith('Mars sits') ? t('manglikCancel') : chart.vedic.manglik.isManglik
                ? t('manglikFrom', { h: chart.vedic.manglik.fromLagna && [1, 2, 4, 7, 8, 12].includes(chart.vedic.manglik.fromLagna) ? chart.vedic.manglik.fromLagna : chart.vedic.manglik.fromMoon, from: chart.vedic.manglik.fromLagna && [1, 2, 4, 7, 8, 12].includes(chart.vedic.manglik.fromLagna) ? t('fromLagna') : t('fromMoon') })
                : t('manglikNone')}</Body>
              <Sub style={{ marginTop: 6 }}>{t('manglikNote')}</Sub>
            </Card>
          </Section>
          <Section title={t('navamsa')}>
            <Card>
              {chart.vedic.planets.map((p) => <KV key={p.id} k={pn(p.id)} v={signName(p.navamsa, lang, 'vedic')} />)}
            </Card>
          </Section>
        </>
      )}
      <Section title={t('planetsMean')}>
        <Card>
          {(Object.entries(PLANET_MEANING) as [keyof typeof PLANET_GLYPH, string][]).slice(0, 7).map(([k, m]) => (
            <Body key={k} style={{ marginBottom: 4 }}><Text style={{ color: C.gold }}>{PLANET_GLYPH[k]} {pn(k)}</Text>{lang === 'en' ? ` — ${m}` : ` — ${themes[k] ?? m}`}</Body>
          ))}
        </Card>
      </Section>
    </Screen>
  );
}
