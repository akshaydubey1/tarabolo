// Kundli PDF: build the A4 report, show a preview of each page (web), then save or share it.
import React, { useEffect, useMemo, useState } from 'react';
import { Image, Platform, Switch, View } from 'react-native';
import { TopBar } from '@/components/TopBar';
import { Body, Button, Card, Label, Row, Screen, Sub } from '@/components/ui';
import { useT } from '@/lib/i18n';
import { exportReport, SaveOutcome } from '@/lib/pdf';
import { buildKundliReport, buildMatchPdf, buildVastuReport } from '@/lib/report';
import { matchReport } from '@tarabolo/core';
import { useLocalSearchParams } from 'expo-router';
import { useApp } from '@/lib/state';
import { effectiveVastu } from '@/lib/vastu';
import { C, S } from '@/theme';

export default function Report() {
  const { t, lang } = useT();
  const { active, activeChart, settings, vastu, profiles, chartFor } = useApp();
  const params = useLocalSearchParams<{ kind?: string; partner?: string }>();
  const kind = params.kind === 'vastu' || params.kind === 'match' ? params.kind : 'kundli';
  const partner = profiles.find((p) => p.id === params.partner) ?? null;
  const vInput = effectiveVastu(vastu);
  const [withVastu, setWithVastu] = useState(!!vInput);
  const [busy, setBusy] = useState(true);
  const [previews, setPreviews] = useState<string[]>([]);
  const [saver, setSaver] = useState<null | (() => Promise<SaveOutcome>)>(null);
  const [msg, setMsg] = useState('');
  const [width, setWidth] = useState(360);

  const report = useMemo(() => {
    if (kind === 'vastu') return vInput ? buildVastuReport(vInput, { lang }) : null;
    if (kind === 'match') {
      if (!activeChart || !active || !partner) return null;
      return buildMatchPdf(matchReport(activeChart, chartFor(partner), active.name, partner.name, settings.mode, lang), active.name, partner.name, { lang });
    }
    return activeChart && active ? buildKundliReport(activeChart, { name: active.name, mode: settings.mode, lang, vastu: withVastu ? vInput : null }) : null;
  }, [kind, activeChart, active, partner, settings.mode, lang, withVastu, vInput && JSON.stringify(vInput)]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!report) return;
    let alive = true;
    setBusy(true); setMsg('');
    exportReport(report).then((r) => { if (alive) { setPreviews(r.previews); setSaver(() => r.save); } })
      .catch(() => { if (alive) setMsg(t('somethingWrong')); })
      .finally(() => alive && setBusy(false));
    return () => { alive = false; };
  }, [report]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    if (!saver || !report) return;
    const out = await saver();
    setMsg(out === 'saved' ? t('pdfSaved', { f: report.filename }) : out === 'declined' ? t('pdfDeclined') : t('pdfUnavailable'));
  };

  return (
    <Screen padBottom={60}>
      <TopBar title={kind === 'vastu' ? t('vastuPdf') : kind === 'match' ? t('matchPdf') : t('reportTitle')} />
      <Body style={{ color: C.sub, marginBottom: S.md }}>{kind === 'kundli' ? t('reportIntro') : t('pdfBranded')}</Body>
      {kind === 'kundli' && vInput ? (
        <Card>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Body>{t('includeVastu')}</Body>
            <Switch value={withVastu} onValueChange={setWithVastu} />
          </Row>
        </Card>
      ) : null}
      <Button testID="pdf-save" title={busy ? t('preparingPdf') : Platform.OS === 'web' ? t('downloadPdf') : t('shareP')} kind="gold" loading={busy} onPress={save} style={{ marginTop: S.md }} />
      {msg ? <Body style={{ color: C.gold, marginTop: S.md }}>{msg}</Body> : null}
      {previews.length ? (
        <View onLayout={(e) => setWidth(Math.min(e.nativeEvent.layout.width, 640))} style={{ marginTop: S.lg }}>
          <Label>{t('previewPages', { n: previews.length })}</Label>
          {previews.map((p, i) => (
            <Image key={i} source={{ uri: p }} accessibilityLabel={`page ${i + 1}`}
              style={{ width, height: (width * 1123) / 794, borderRadius: 6, marginTop: S.md, backgroundColor: '#fff' }} />
          ))}
        </View>
      ) : !busy && Platform.OS !== 'web' ? <Sub style={{ marginTop: S.md }}>{t('reportIntro')}</Sub> : null}
    </Screen>
  );
}
