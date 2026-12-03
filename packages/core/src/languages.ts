// Languages beyond the three built-in ones (English, Hindi, Hinglish). Their text is translated by AI from
// English, stored as packs on the server (filled in the background when the server is idle) and cached on
// the device. A reviewed (human) pack, when present, always wins over AI text.
export interface ExtraLang { code: string; name: string; native: string; locale: string; region: string; script: string }
export const EXTRA_LANGS: ExtraLang[] = [
  { code: 'bn', name: 'Bengali', native: 'বাংলা', locale: 'bn-IN', region: 'India', script: 'Bengali' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', locale: 'mr-IN', region: 'India', script: 'Devanagari' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', locale: 'te-IN', region: 'India', script: 'Telugu' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', locale: 'ta-IN', region: 'India', script: 'Tamil' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', locale: 'gu-IN', region: 'India', script: 'Gujarati' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', locale: 'kn-IN', region: 'India', script: 'Kannada' },
  { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ', locale: 'or-IN', region: 'India', script: 'Odia' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', locale: 'ml-IN', region: 'India', script: 'Malayalam' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', locale: 'pa-IN', region: 'India', script: 'Gurmukhi' },
  { code: 'sa', name: 'Sanskrit', native: 'संस्कृतम्', locale: 'sa-IN', region: 'India (classical)', script: 'Devanagari' },
  { code: 'es', name: 'Spanish', native: 'Español', locale: 'es-US', region: 'United States, Latin America, Spain', script: 'Latin' },
  { code: 'th', name: 'Thai', native: 'ไทย', locale: 'th-TH', region: 'Thailand', script: 'Thai' },
  { code: 'zh-Hans', name: 'Mandarin Chinese (Simplified)', native: '简体中文', locale: 'zh-CN', region: 'China', script: 'Simplified Chinese' },
  { code: 'yue', name: 'Cantonese (Traditional)', native: '粵語（繁體）', locale: 'zh-HK', region: 'Hong Kong, diaspora', script: 'Traditional Chinese, written Cantonese' },
  { code: 'sw', name: 'Swahili', native: 'Kiswahili', locale: 'sw-KE', region: 'Kenya, East Africa', script: 'Latin' },
  { code: 'fil', name: 'Filipino (Tagalog)', native: 'Filipino', locale: 'fil-PH', region: 'Philippines', script: 'Latin' },
  { code: 'ceb', name: 'Cebuano', native: 'Binisaya', locale: 'ceb-PH', region: 'Philippines', script: 'Latin' },
  { code: 'ilo', name: 'Ilocano', native: 'Ilokano', locale: 'ilo-PH', region: 'Philippines', script: 'Latin' },
  { code: 'zu', name: 'isiZulu', native: 'isiZulu', locale: 'zu-ZA', region: 'South Africa', script: 'Latin' },
  { code: 'xh', name: 'isiXhosa', native: 'isiXhosa', locale: 'xh-ZA', region: 'South Africa', script: 'Latin' },
  { code: 'af', name: 'Afrikaans', native: 'Afrikaans', locale: 'af-ZA', region: 'South Africa', script: 'Latin' },
  { code: 'nso', name: 'Sepedi', native: 'Sepedi', locale: 'nso-ZA', region: 'South Africa', script: 'Latin' },
  { code: 'tn', name: 'Setswana', native: 'Setswana', locale: 'tn-ZA', region: 'South Africa, Botswana', script: 'Latin' },
  { code: 'st', name: 'Sesotho', native: 'Sesotho', locale: 'st-ZA', region: 'South Africa, Lesotho', script: 'Latin' },
];
export const extraLang = (code: string | null | undefined) => EXTRA_LANGS.find((l) => l.code === code) ?? null;

/** Prompt for translating a batch of app strings. Reply must be a JSON array of the same length. */
export function translationPrompt(lang: ExtraLang, texts: string[]): string {
  return `Translate the user-interface strings of Tara Bolo, an astrology app (Vedic + Western, Panchang, Vastu, calendars), from English into ${lang.name} (${lang.native}), written in ${lang.script} script, in a warm, clear, natural register that people in ${lang.region} use on their phones.
Rules:
- Keep placeholders such as {name}, {n}, {d} exactly as they are.
- Keep numbers, dates, emoji, symbols (✦ ✓ • › ↑), currency signs and Markdown (**bold**, "- " bullets, "1." lists) unchanged.
- Astrology terms: use the usual native terms of ${lang.name}-speaking astrology readers; for Indian languages use the traditional Jyotish words (Lagna, Rashi, Nakshatra, Dasha, Tithi…) in that script.
- Keep brand names (Tara Bolo, Claude, Google, Apple) and the tagline "Sitaron Ki Suno, Apni Raah Chuno" unchanged.
- When a string reads like a personal letter or advice from an astrologer, write it as a respected local astrologer in ${lang.region} would write to a client: the usual greeting, respectful forms of address, blessings and idioms of that culture, natural and warm, never word-for-word or machine-like.
- Do not add explanations.
Return ONLY a JSON array of ${texts.length} strings, in the same order.
Strings:
${JSON.stringify(texts)}`;
}

/** Parses a model reply into translations; returns null when it does not line up with the input. */
export function parseTranslation(reply: string, expected: number): string[] | null {
  const m = reply.match(/\[[\s\S]*\]/);
  if (!m) return null;
  try {
    const arr = JSON.parse(m[0]);
    if (!Array.isArray(arr) || arr.length !== expected || !arr.every((x) => typeof x === 'string')) return null;
    return arr;
  } catch { return null; }
}

/** Keeps a translation only if it preserves every {placeholder} of the source. */
export function placeholdersMatch(src: string, out: string): boolean {
  const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join('|');
  return ph(src) === ph(out);
}
