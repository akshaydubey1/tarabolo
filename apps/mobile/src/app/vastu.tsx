// Vastu: describe the home by typing room directions, drawing a plan, or uploading a map (read by AI or traced),
// then see the score, doshas with remedies, and what is already right.
import React, { useMemo, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  Cell, DIRS8, Dir8, ROOM_TYPES, RoomType, VZone, Verdict, analyzeVastu, roomName, severityLabel, verdictFor, zoneName,
} from '@tarabolo/engine';
import { TopBar } from '@/components/TopBar';
import { BrushPalette, ROOM_COLOR, VastuGrid, ZonePad } from '@/components/VastuGrid';
import { Body, Button, Card, H2, Label, Pill, Row, Screen, Section, Segmented, Sub } from '@/components/ui';
import { readFloorPlan } from '@/lib/ai';
import { useT } from '@/lib/i18n';
import { pickImage, PickedImage } from '@/lib/pickImage';
import { uid, useApp } from '@/lib/state';
import type { VastuHome } from '@/lib/types';
import { effectiveVastu, newHome } from '@/lib/vastu';
import { C, R, S } from '@/theme';

const VERDICT_COLOR: Record<Verdict, string> = { ideal: C.green, ok: C.teal, neutral: C.faint, avoid: C.amber, severe: C.red };
const VERDICT_MARK: Record<Verdict, string> = { ideal: '✓', ok: '✓', neutral: '•', avoid: '⚠', severe: '✕' };
const SEV_COLOR = { high: C.red, medium: C.amber, low: C.faint } as const;
type Method = 'type' | 'draw' | 'upload';

function Chip({ label, on, onPress, color }: { label: string; on: boolean; onPress: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={{ paddingHorizontal: 11, paddingVertical: 7, borderRadius: R.pill, borderWidth: 1.5, borderColor: on ? C.gold : C.line,
        backgroundColor: on ? C.cardHi : C.card, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {color ? <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: color }} /> : null}
      <Text style={{ color: on ? C.gold : C.text, fontSize: 15, fontWeight: on ? '700' : '400' }}>{label}</Text>
    </Pressable>
  );
}

export default function Vastu() {
  const { t, lang } = useT();
  const { vastu, setVastu, settings } = useApp();
  const home: VastuHome = vastu ?? newHome();
  const save = (patch: Partial<VastuHome>) => setVastu({ ...home, ...patch, updatedAt: Date.now() });

  const [method, setMethod] = useState<Method>(home.source === 'drawn' ? 'draw' : 'type');
  const [adding, setAdding] = useState<RoomType | null>(null);
  const [showAdder, setShowAdder] = useState(false);
  const [brush, setBrush] = useState<Cell>('kitchen');
  const [picked, setPicked] = useState<PickedImage | null>(null);
  const [reading, setReading] = useState(false);
  const [msg, setMsg] = useState('');

  const input = effectiveVastu(home);
  const report = useMemo(() => (input ? analyzeVastu(input, lang) : null), [input && JSON.stringify(input), lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const zn = (z: VZone) => zoneName(z, lang);
  const typedHas = home.typed.rooms.length + home.typed.cuts.length > 0;
  const drawnHas = home.plan.cells.some((c) => c !== 'empty');

  // ---- typed
  const addRoom = (z: VZone) => {
    if (!adding) return;
    save({ source: 'typed', typed: { ...home.typed, rooms: [...home.typed.rooms, { id: uid(), type: adding, zone: z }] } });
    setAdding(null); setShowAdder(false);
  };
  const toggle = (key: 'cuts' | 'extensions', d: Dir8) => {
    if (method === 'draw' && key === 'extensions') {
      const ext = home.extensions.includes(d) ? home.extensions.filter((x) => x !== d) : [...home.extensions, d];
      return save({ source: 'drawn', extensions: ext });
    }
    const list = home.typed[key];
    save({ source: 'typed', typed: { ...home.typed, [key]: list.includes(d) ? list.filter((x) => x !== d) : [...list, d] } });
  };

  // ---- upload
  const choose = async () => {
    setMsg('');
    const img = await pickImage();
    if (!img) return;
    setPicked(img);
    save({ image: img.uri });
  };
  const readAi = async () => {
    let img = picked;
    if (!img && home.image?.startsWith('data:')) {
      // image restored from storage after a reload
      const blob = await fetch(home.image).then((r) => r.blob()).catch(() => null);
      img = { uri: home.image, base64: home.image.split(',')[1], mediaType: 'image/jpeg', blob };
    }
    if (!img) return;
    setReading(true); setMsg('');
    try {
      const r = await readFloorPlan(img, home.imageTop, settings);
      if (!r.input.rooms.length) { setMsg(t('aiNone')); return; }
      save({ source: 'typed', typed: r.input });
      setMsg(t('aiRead', { n: r.input.rooms.length, c: r.confidence }));
    } catch {
      setMsg(t('aiUnavailable'));
    } finally { setReading(false); }
  };
  const trace = () => { save({ source: 'drawn', plan: { ...home.plan, top: home.imageTop } }); setMethod('draw'); };

  const dirChips = (value: Dir8, onPick: (d: Dir8) => void) => (
    <Row style={{ flexWrap: 'wrap' }} gap={S.xs}>
      {DIRS8.map((d) => <Chip key={d} label={zn(d)} on={value === d} onPress={() => onPick(d)} />)}
    </Row>
  );
  const toggleChips = (key: 'cuts' | 'extensions') => {
    const list = method === 'draw' && key === 'extensions' ? home.extensions : home.typed[key];
    return (
      <Row style={{ flexWrap: 'wrap' }} gap={S.xs}>
        {DIRS8.map((d) => <Chip key={d} label={zn(d)} on={list.includes(d)} onPress={() => toggle(key, d)} />)}
      </Row>
    );
  };

  return (
    <Screen padBottom={80}>
      <TopBar title={t('vastuTitle')} />
      <Body style={{ color: C.sub, marginBottom: S.md }}>{t('vastuIntro')}</Body>
      <Segmented value={method} onChange={(m) => { setMethod(m); setMsg(''); }}
        options={[{ value: 'type', label: t('methodType') }, { value: 'draw', label: t('methodDraw') }, { value: 'upload', label: t('methodUpload') }]} />

      {method === 'type' ? (
        <>
          <Section title={t('rooms')}>
            <Card>
              {home.typed.rooms.length === 0 ? <Sub>{t('noRooms')}</Sub> : null}
              <Row style={{ flexWrap: 'wrap' }} gap={S.xs}>
                {home.typed.rooms.map((r) => {
                  const v = verdictFor(r.type, r.zone);
                  return (
                    <Pressable key={r.id} accessibilityLabel={`${t('remove')} ${roomName(r.type, lang)}`}
                      onPress={() => save({ source: 'typed', typed: { ...home.typed, rooms: home.typed.rooms.filter((x) => x.id !== r.id) } })}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 7, borderRadius: R.pill,
                        borderWidth: 1.5, borderColor: VERDICT_COLOR[v], backgroundColor: C.card }}>
                      <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: ROOM_COLOR[r.type] }} />
                      <Text style={{ color: VERDICT_COLOR[v], fontSize: 15, fontWeight: '800' }}>{VERDICT_MARK[v]}</Text>
                      <Text style={{ color: C.text, fontSize: 15 }}>{roomName(r.type, lang)} · {zn(r.zone).split(' (')[0]}</Text>
                      <Text style={{ color: C.faint, fontSize: 15 }}>✕</Text>
                    </Pressable>
                  );
                })}
              </Row>
              {!showAdder ? <Button title={`+ ${t('addRoom')}`} kind="ghost" onPress={() => setShowAdder(true)} style={{ marginTop: S.md }} /> : (
                <View style={{ marginTop: S.md }}>
                  <Label>{t('whichRoom')}</Label>
                  <Row style={{ flexWrap: 'wrap', marginBottom: S.md }} gap={S.xs}>
                    {ROOM_TYPES.map((rt) => <Chip key={rt} label={roomName(rt, lang)} color={ROOM_COLOR[rt]} on={adding === rt} onPress={() => setAdding(rt)} />)}
                  </Row>
                  {adding ? (
                    <>
                      <Label>{t('whereRoom')}</Label>
                      <ZonePad lang={lang} onPick={addRoom}
                        verdictColor={Object.fromEntries((['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'C'] as VZone[]).map((z) => [z, VERDICT_COLOR[verdictFor(adding, z)]]))}
                        verdictMark={Object.fromEntries((['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'C'] as VZone[]).map((z) => [z, VERDICT_MARK[verdictFor(adding, z)]]))} />
                    </>
                  ) : null}
                  <Button title={t('cancel')} kind="ghost" small onPress={() => { setShowAdder(false); setAdding(null); }} style={{ marginTop: S.sm }} />
                </View>
              )}
            </Card>
          </Section>
          <Section title={t('cuts')}>
            <Card><Sub style={{ marginBottom: S.sm }}>{t('cutsHint')}</Sub>{toggleChips('cuts')}</Card>
          </Section>
          <Section title={t('extensions')}><Card>{toggleChips('extensions')}</Card></Section>
        </>
      ) : null}

      {method === 'draw' ? (
        <Section title={t('methodDraw')}>
          <Card>
            <Sub style={{ marginBottom: S.sm }}>{t('drawHint')}</Sub>
            <Label>{t('topOfDrawing')}</Label>
            {dirChips(home.plan.top, (d) => save({ source: 'drawn', plan: { ...home.plan, top: d } }))}
            <View style={{ height: S.md }} />
            <VastuGrid plan={home.plan} brush={brush} image={home.image} lang={lang}
              onChange={(cells) => setVastu({ ...home, source: 'drawn', plan: { ...home.plan, cells }, updatedAt: Date.now() })} />
            <Label style={{ marginTop: S.md }}>{t('paintWith')}</Label>
            <BrushPalette value={brush} onChange={setBrush} types={ROOM_TYPES} lang={lang} eraser={t('eraser')} outside={t('outside')} />
            <Button title={t('clearPlan')} kind="ghost" small onPress={() => save({ plan: { ...home.plan, cells: home.plan.cells.map(() => 'empty') } })} style={{ marginTop: S.sm }} />
            <Label style={{ marginTop: S.md }}>{t('extensions')}</Label>
            {toggleChips('extensions')}
          </Card>
        </Section>
      ) : null}

      {method === 'upload' ? (
        <Section title={t('methodUpload')}>
          <Card>
            <Sub style={{ marginBottom: S.md }}>{t('uploadHint')}</Sub>
            {home.image ? <Image source={{ uri: home.image }} resizeMode="contain" style={{ width: '100%', height: 260, borderRadius: R.sm, backgroundColor: '#fff', marginBottom: S.md }} /> : null}
            <Button title={home.image ? t('changeImage') : t('chooseImage')} kind={home.image ? 'ghost' : 'gold'} onPress={choose} />
            {home.image ? (
              <>
                <Label style={{ marginTop: S.md }}>{t('topOfImage')}</Label>
                {dirChips(home.imageTop, (d) => save({ imageTop: d }))}
                <Button title={reading ? t('readingMap') : t('readWithAi')} loading={reading} onPress={readAi} style={{ marginTop: S.md }} />
                <Button title={t('traceOnGrid')} kind="ghost" onPress={trace} style={{ marginTop: S.sm }} />
              </>
            ) : null}
            {msg ? <Body style={{ marginTop: S.md, color: C.gold }}>{msg}</Body> : null}
          </Card>
        </Section>
      ) : null}

      {typedHas && drawnHas ? (
        <View style={{ marginTop: S.lg }}>
          <Sub style={{ marginBottom: 6 }}>{t('analysing', { src: home.source === 'drawn' ? t('methodDraw') : t('methodType') })}</Sub>
          <Segmented value={home.source} onChange={(src) => save({ source: src })} options={[{ value: 'typed', label: t('methodType') }, { value: 'drawn', label: t('methodDraw') }]} />
        </View>
      ) : null}

      {!report ? (
        <Card style={{ marginTop: S.lg }}><Sub>{t('addHomeFirst')}</Sub></Card>
      ) : (
        <>
          <Section title={t('vastuScore')}>
            <Card accent={report.score >= 70 ? C.green : report.score >= 50 ? C.amber : C.red}>
              <Row style={{ alignItems: 'center' }} gap={S.lg}>
                <Text testID="vastu-score" style={{ color: C.gold, fontSize: 44, fontWeight: '800' }}>{report.score}</Text>
                <View style={{ flex: 1 }}>
                  <H2>{report.gradeLabel}</H2>
                  <View style={{ height: 8, borderRadius: 4, backgroundColor: C.line, marginTop: 8 }}>
                    <View style={{ width: `${report.score}%`, height: 8, borderRadius: 4, backgroundColor: report.score >= 70 ? C.green : report.score >= 50 ? C.amber : C.red }} />
                  </View>
                </View>
              </Row>
            </Card>
          </Section>

          <Section title={t('homeByDirection')}>
            <ZonePad lang={lang}
              contents={Object.fromEntries(Object.entries(report.zones).map(([z, v]) => [z, v.rooms.map((r) => roomName(r, lang))]))}
              verdictColor={Object.fromEntries(Object.entries(report.zones).filter(([, v]) => v.worst).map(([z, v]) => [z, VERDICT_COLOR[v.worst!]]))}
              verdictMark={Object.fromEntries(Object.entries(report.zones).filter(([, v]) => v.worst).map(([z, v]) => [z, VERDICT_MARK[v.worst!]]))} />
          </Section>

          <Section title={t('doshasRemedies')}>
            {report.doshas.length === 0 ? <Card><Body>{t('noDosh')}</Body></Card> : null}
            {report.doshas.map((d) => (
              <Card key={d.id} accent={SEV_COLOR[d.severity]}>
                <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Text style={{ color: C.text, fontWeight: '700', fontSize: 16, flex: 1 }}>{d.title}</Text>
                  <Pill text={severityLabel(d.severity, lang)} color={SEV_COLOR[d.severity]} />
                </Row>
                <Body style={{ color: C.sub, marginTop: 6 }}>{d.why}</Body>
                <Label style={{ marginTop: S.md }}>{t('remedies')}</Label>
                {d.fixes.map((f, i) => (
                  <Row key={i} style={{ alignItems: 'flex-start', marginTop: 4 }} gap={8}>
                    <Text style={{ color: C.gold }}>•</Text><Body style={{ flex: 1 }}>{f}</Body>
                  </Row>
                ))}
              </Card>
            ))}
          </Section>

          {report.strengths.length ? (
            <Section title={t('alreadyRight')}>
              <Card>{report.strengths.map((s, i) => <Body key={i} style={{ marginVertical: 2 }}>✓ {s}</Body>)}</Card>
            </Section>
          ) : null}

          {report.notes.map((n, i) => <Sub key={i} style={{ marginTop: S.sm }}>{n}</Sub>)}
          <Button title={t('downloadVastuPdf')} kind="ghost" style={{ marginTop: S.lg }} onPress={() => router.push({ pathname: '/report', params: { kind: 'vastu' } })} />
          <Button title={t('askVastu')} kind="gold" style={{ marginTop: S.sm }}
            onPress={() => router.push({ pathname: '/ask', params: { q: t('vastuQ') } })} />
        </>
      )}
      <Button title={t('startOver')} kind="ghost" small style={{ marginTop: S.md }} onPress={() => { setVastu(null); setPicked(null); setMsg(''); }} />
    </Screen>
  );
}
