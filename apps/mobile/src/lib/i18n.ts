// UI text. English, Hindi and Hinglish are hand-written (lib/strings.ts) and work offline.
// The other languages (Settings → More languages) are translated from English by AI and cached (lib/translator.ts).
import { LOCALE, Lang } from '@tarabolo/engine';
import { extraLang } from '@tarabolo/core';
import { useApp } from './state';
import { S } from './strings';
import { lookup, markTranslated, useTranslatorVersion } from './translator';

export type StrKey = keyof typeof S;
const IDX: Record<Lang, 0 | 1 | 2> = { en: 0, hi: 1, hinglish: 2 };
const fill = (s: string, vars?: Record<string, string | number>) => (vars ? s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')) : s);

export function translate(lang: Lang, key: StrKey, vars?: Record<string, string | number>): string {
  return fill(S[key][IDX[lang]], vars);
}

export function useT() {
  const { settings } = useApp();
  useTranslatorVersion(); // re-render when new translations arrive
  const extra = extraLang(settings.extraLang);
  // Engine text (readings, remedies…) is produced in English when an AI-translated language is on.
  const lang: Lang = extra ? 'en' : settings.language;
  const tx = (text: string): string => (extra && text ? lookup(extra.code, text) ?? text : text);
  return {
    lang,
    uiLang: extra?.code ?? settings.language,
    extra,
    locale: extra?.locale ?? LOCALE[lang],
    t: (key: StrKey, vars?: Record<string, string | number>) => {
      if (!extra) return fill(S[key][IDX[lang]], vars);
      const src = S[key][0], tr = tx(src);
      const out = fill(tr, vars);
      if (tr !== src) markTranslated(extra.code, out); // already in the target language: never re-translate
      else if (vars) markTranslated(extra.code, out); // English with values: wait for the template instead
      return out;
    },
    tx,
  };
}
