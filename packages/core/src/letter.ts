// The roadmap as a personal letter in the reader's language: greeting, the chapter they are in, what the coming
// years hold, what to do now, and advice in prose, closing with the blessing that language would use.
// Built from the computed forecast (buildGuidance). Signed "Tara Bolo": it never claims to be from a named person.
import type { AstroMode, Lang, NatalChart } from '@tarabolo/engine';
import { buildGuidance } from './guidance';
import type { Region } from './monetization';

export interface RoadmapLetter { salutation: string; paragraphs: string[]; closing: string; blessing: string; signature: string; note: string }

type L3 = Record<Lang, string>;
const W: Record<string, L3> = {
  dear: { en: 'Dear {name},', hi: 'प्रिय {name} जी,', hinglish: '{name} ji, namaste,' },
  dearIn: { en: 'Dear {name} ji,', hi: 'प्रिय {name} जी,', hinglish: '{name} ji, namaste,' },
  open: {
    en: 'Your chart has been read with care, and here is how the coming seasons look, and how to walk through them well.',
    hi: 'आपकी कुंडली को ध्यान से पढ़ा गया है। आने वाला समय कैसा दिखता है और उसमें सही ढंग से कैसे चलना है, वह यहाँ लिखा है।',
    hinglish: 'Aapki kundli dhyaan se padhi gayi hai. Aane wala samay kaisa dikhta hai aur usmein sahi tarah kaise chalna hai, woh yahan likha hai.',
  },
  ahead: { en: 'In the years ahead,', hi: 'आने वाले वर्षों में,', hinglish: 'Aane wale saalon mein,' },
  now: { en: 'For now,', hi: 'अभी के लिए,', hinglish: 'Abhi ke liye,' },
  advice: { en: 'My advice to you is simple.', hi: 'मेरी आपको सीधी-सी सलाह है।', hinglish: 'Meri aapko seedhi si salah hai.' },
  first: { en: 'First,', hi: 'सबसे पहले,', hinglish: 'Sabse pehle,' },
  then: { en: 'Then,', hi: 'फिर,', hinglish: 'Phir,' },
  also: { en: 'Also,', hi: 'साथ ही,', hinglish: 'Saath hi,' },
  finally: { en: 'And finally,', hi: 'और अंत में,', hinglish: 'Aur aakhir mein,' },
  closing: {
    en: 'Walk steadily and without worry. The planets show the season; the steps are yours to take.',
    hi: 'धैर्य रखें और बिना चिंता के कदम-दर-कदम चलें। ग्रह समय की दिशा दिखाते हैं; रास्ता आप ही बनाते हैं।',
    hinglish: 'Dheeraj rakho aur bina chinta ke kadam-dar-kadam chalo. Grah samay ki disha dikhate hain; raasta aap hi banate ho.',
  },
  blessing: { en: 'With warm wishes,', hi: 'शुभाशीर्वाद सहित,', hinglish: 'Dher saare aashirwad ke saath,' },
  blessingIn: { en: 'With blessings,', hi: 'शुभाशीर्वाद सहित,', hinglish: 'Dher saare aashirwad ke saath,' },
  note: { en: 'Prepared from your Kundli by Tara Bolo', hi: 'आपकी कुंडली से तारा बोलो द्वारा तैयार', hinglish: 'Aapki kundli se Tara Bolo dwara taiyaar' },
};
const pick = (k: string, lang: Lang) => W[k][lang];
const PROPER = /^(Sun|Moon|Mars|Mercury|Jupiter|Venus|Saturn|Rahu|Ketu|Sade|Mahadasha|Antardasha|Diwali|Mercury's|Jupiter's|Saturn's|[A-Z]{2,})\b/;
const lowerFirst = (s: string, lang: Lang) => (lang === 'en' && !PROPER.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const sentence = (s: string) => (/[.!?।]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);

export function roadmapLetter(chart: NatalChart, mode: AstroMode, name: string, today: Date, lang: Lang, region: Region = 'IN'): RoadmapLetter {
  const g = buildGuidance(chart, mode, today, lang);
  const first = name.trim().split(/\s+/)[0] || name;
  const indian = region === 'IN' || lang !== 'en';
  const paragraphs: string[] = [pick('open', lang)];
  if (g.ahead.length) paragraphs.push(g.ahead.slice(0, 2).map(sentence).join(' '));
  if (g.ahead.length > 2) paragraphs.push(`${pick('ahead', lang)} ${g.ahead.slice(2).map((s, i) => (i === 0 ? lowerFirst(sentence(s), lang) : sentence(s))).join(' ')}`);
  if (g.now.length) paragraphs.push(g.now.map(sentence).join(' '));
  if (g.steps.length) {
    const lead = ['first', 'then', 'also', 'finally'];
    const steps = g.steps.map((s, i) => `${pick(i === g.steps.length - 1 && i > 0 ? 'finally' : lead[Math.min(i, 2)], lang)} ${lowerFirst(sentence(s), lang)}`);
    paragraphs.push(`${pick('advice', lang)} ${steps.join(' ')}`);
  }
  return {
    salutation: pick(indian ? 'dearIn' : 'dear', lang).replace('{name}', first),
    paragraphs,
    closing: pick('closing', lang),
    blessing: pick(indian ? 'blessingIn' : 'blessing', lang),
    signature: lang === 'hi' ? 'तारा बोलो' : 'Tara Bolo',
    note: pick('note', lang),
  };
}
