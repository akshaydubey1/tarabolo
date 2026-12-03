import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Row, Sub } from '@/components/ui';
import { RichText } from '@/components/RichText';
import { AiSource, askAstrologer } from '@/lib/ai';
import { LangSwitch } from '@/components/LangSwitch';
import { useT } from '@/lib/i18n';
import { effectiveVastu } from '@/lib/vastu';
import { useApp } from '@/lib/state';
import type { ChatEntry } from '@/lib/types';
import { C, MAX_W, R, S } from '@/theme';

export default function Ask() {
  const { active, activeChart, settings, aiRemaining, consumeAiQuestion, config, chatFor, setChat, vastu } = useApp();
  const { t, tx } = useT();
  const params = useLocalSearchParams<{ q?: string }>();
  const profileId = active?.id ?? 'none';
  const greeting = (): ChatEntry => ({
    role: 'assistant', at: Date.now(),
    content: t('aiGreeting', {
      name: active?.name.split(' ')[0] ?? '',
      chart: settings.mode === 'vedic' ? t('chartWordKundli') : settings.mode === 'western' ? t('chartWordBirth') : t('chartWordBoth'),
    }),
  });
  const saved = chatFor(profileId);
  const [messages, setMessages] = useState<ChatEntry[]>(saved.length ? saved : [greeting()]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [streaming, setStreaming] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);
  const handledParam = useRef<string | null>(null);

  // Switching profile loads that person's chat.
  useEffect(() => {
    const s = chatFor(profileId);
    setMessages(s.length ? s : [greeting()]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId]);

  const persist = (list: ChatEntry[]) => { setMessages(list); setChat(profileId, list); };

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy || !activeChart || !active) return;
    if (aiRemaining <= 0) { router.push('/premium'); return; }
    const next: ChatEntry[] = [...messages, { role: 'user', content: q, at: Date.now() }];
    persist(next);
    setInput('');
    setBusy(true);
    setStreaming('');
    try {
      const res = await askAstrologer({
        messages: next.map(({ role, content }) => ({ role, content })), chart: activeChart, mode: settings.mode, name: active.name, settings, vastu: effectiveVastu(vastu), about: active.about ?? null,
        onText: (txt) => { setStreaming(txt); scroll.current?.scrollToEnd({ animated: false }); },
      });
      consumeAiQuestion();
      persist([...next, { role: 'assistant', content: res.reply, source: res.source, at: Date.now() }]);
    } catch (e) {
      persist([...next, { role: 'assistant', content: (e as Error).message || t('somethingWrong'), at: Date.now() }]);
    } finally {
      setBusy(false);
      setStreaming('');
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    }
  };

  // Deep link from the Today roadmap: /ask?q=...
  useEffect(() => {
    if (params.q && handledParam.current !== params.q && activeChart) {
      handledParam.current = params.q;
      send(params.q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.q, activeChart]);

  const SOURCE: Record<AiSource, string> = { server: t('srcServer'), claude: t('srcClaude'), offline: t('srcOffline') };
  const guidanceChips = [t('sugFuture'), t('sugNow'), t('sugProceed')];
  const topicChips = [t('sug1'), t('sug2'), t('sug3'), t('sug4'), t('sug5')];
  const chip = (s: string, strong = false) => (
    <Pressable key={s} onPress={() => send(s)} disabled={busy}
      style={{ borderWidth: 1, borderColor: strong ? C.violet : C.line, backgroundColor: strong ? C.cardHi : 'transparent', borderRadius: R.md, padding: S.md }}>
      <Text style={{ color: strong ? C.text : C.sub, fontWeight: strong ? '600' : '400' }}>{s}</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ width: '100%', maxWidth: MAX_W, alignSelf: 'center', flex: 1 }}>
          <Row style={{ paddingHorizontal: S.lg, paddingVertical: S.sm, justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontSize: 22, fontWeight: '700' }}>{t('aiAstrologer')}</Text>
              <Sub>{t('readsChart', { mode: settings.mode === 'both' ? t('vedicPlusWestern') : settings.mode === 'vedic' ? t('vedic') : t('western') })}</Sub>
              <View style={{ alignSelf: 'flex-start', marginTop: 6 }}><LangSwitch /></View>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <Pressable onPress={() => router.push('/premium')}>
                <Text style={{ color: C.gold, fontWeight: '700' }}>{Number.isFinite(aiRemaining) ? t('left', { n: aiRemaining }) : t('unlimited')}</Text>
              </Pressable>
              {messages.length > 1 ? (
                <Pressable onPress={() => persist([greeting()])} accessibilityRole="button">
                  <Text style={{ color: C.violet, fontWeight: '600', fontSize: 13 }}>＋ {t('newChat')}</Text>
                </Pressable>
              ) : null}
            </View>
          </Row>
          <ScrollView ref={scroll} contentContainerStyle={{ padding: S.lg, paddingBottom: 24 }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
            {messages.map((m, i) => (
              <View key={i} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '90%', marginBottom: S.md }}>
                <View style={{ backgroundColor: m.role === 'user' ? C.violet : C.card, borderRadius: R.lg, padding: S.md, borderWidth: m.role === 'user' ? 0 : 1, borderColor: C.line }}>
                  {m.role === 'user' ? <Text style={{ color: C.text, fontSize: 15, lineHeight: 22 }} selectable>{m.content}</Text> : <RichText text={m.source === 'claude' || m.source === 'server' ? m.content : tx(m.content)} />}
                </View>
                {m.source ? <Sub style={{ fontSize: 10, marginTop: 2, marginLeft: 4 }}>{SOURCE[m.source]}</Sub> : null}
              </View>
            ))}
            {busy ? (
              <View style={{ alignSelf: 'flex-start', maxWidth: '90%', backgroundColor: C.card, borderRadius: R.lg, padding: S.md, borderWidth: 1, borderColor: C.line }}>
                {streaming ? <RichText text={streaming} /> : <Text style={{ color: C.sub, fontSize: 15 }}>{t('readingChart')}</Text>}
              </View>
            ) : null}
            {!busy ? (
              <View style={{ marginTop: S.md, gap: S.sm }}>
                <Sub style={{ color: C.gold, fontWeight: '700' }}>{t('guidanceChips')}</Sub>
                {guidanceChips.map((s) => chip(s, true))}
                {messages.length <= 1 ? (
                  <>
                    <Sub style={{ color: C.gold, fontWeight: '700', marginTop: S.sm }}>{t('topicChips')}</Sub>
                    {topicChips.map((s) => chip(s))}
                  </>
                ) : null}
              </View>
            ) : null}
          </ScrollView>
          {aiRemaining <= 0 ? (
            <Pressable onPress={() => router.push('/premium')} style={{ marginHorizontal: S.lg, padding: S.md, borderRadius: R.md, backgroundColor: C.cardHi, borderWidth: 1, borderColor: C.gold }}>
              <Text style={{ color: C.gold, textAlign: 'center', fontWeight: '700' }}>
                {t('quotaUsed', { n: config.free.aiQuestionsPerDay, packs: config.models.aiCredits ? t('orPack') : '' })}
              </Text>
            </Pressable>
          ) : null}
          <Row style={{ padding: S.md, paddingBottom: 90, gap: S.sm }}>
            <TextInput
              value={input} onChangeText={setInput} onSubmitEditing={() => send(input)} placeholder={t('askPh')}
              placeholderTextColor={C.faint} returnKeyType="send" editable={!busy}
              style={{ flex: 1, backgroundColor: C.bg2, color: C.text, borderRadius: R.pill, paddingHorizontal: 18, paddingVertical: 12, borderWidth: 1, borderColor: C.line, fontSize: 15 }}
            />
            <Pressable onPress={() => send(input)} accessibilityLabel="Send" disabled={busy}
              style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: busy ? C.line : C.gold, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#1A1530', fontSize: 20, fontWeight: '800' }}>↑</Text>
            </Pressable>
          </Row>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
