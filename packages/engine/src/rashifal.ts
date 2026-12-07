// Daily horoscope (rashifal) for a Moon sign, for visitors who have not given birth details yet.
// Based on gochar: where today's planets stand counted from the rashi, using the classical
// favourable houses for each planet. Personal readings (horoscope.ts) remain far more specific.
import { computeSky } from './chart';
import { HOUSE_MEANING_L, LUCKY_COLORS_L, Lang, signName } from './i18n';
import { AVOID_LIST, DO_LIST, HEADLINES } from './reading-text';

type P = 'Moon' | 'Sun' | 'Mars' | 'Mercury' | 'Venus' | 'Jupiter' | 'Saturn';
/** Classical favourable transit houses counted from the Moon sign. */
const GOOD: Record<P, number[]> = {
  Moon: [1, 3, 6, 7, 10, 11], Sun: [3, 6, 10, 11], Mars: [3, 6, 11], Mercury: [2, 4, 6, 8, 10, 11],
  Venus: [1, 2, 3, 4, 5, 8, 9, 11, 12], Jupiter: [2, 5, 7, 9, 11], Saturn: [3, 6, 11],
};

export interface RashiReading {
  rashi: number;
  date: string;
  headline: string;
  text: string;
  /** 1–5 */
  scores: { love: number; career: number; health: number; money: number };
  /** Plain words for each score, so meaning never depends on colour */
  words: { love: string; career: string; health: string; money: string };
  doThis: string;
  avoidThis: string;
  luckyColor: string;
  luckyNumber: number;
  moonHouse: number;
  sadeSati: boolean;
}

const WORDS: Record<Lang, [string, string, string, string]> = {
  en: ['Go gently', 'Steady', 'Good', 'Strong'],
  hi: ['सावधानी रखें', 'स्थिर', 'अच्छा', 'मज़बूत'],
  hinglish: ['Dhyaan rakhein', 'Steady', 'Achha', 'Mazboot'],
};
const word = (score: number, lang: Lang) => WORDS[lang][score <= 2 ? 0 : score <= 3 ? 1 : score <= 4 ? 2 : 3];

const T = {
  moon: {
    en: (h: number, arena: string, good: boolean) => `The Moon moves through your ${ord(h)} house today, bringing ${arena} to the front. ${good ? 'It is a supportive placement, so small efforts go a long way.' : 'Keep plans simple and give yourself a little extra time.'}`,
    hi: (h: number, arena: string, good: boolean) => `आज चंद्रमा आपके ${h}वें भाव में है, इसलिए ${arena} पर ध्यान रहेगा। ${good ? 'यह अनुकूल स्थिति है, छोटे प्रयास भी अच्छा फल देंगे।' : 'योजनाएँ सरल रखें और खुद को थोड़ा अतिरिक्त समय दें।'}`,
    hinglish: (h: number, arena: string, good: boolean) => `Aaj Chandrama aapke ${h}ve bhaav mein hai, isliye ${arena} par dhyaan rahega. ${good ? 'Yeh achhi sthiti hai, chhote prayaas bhi achha phal denge.' : 'Plans simple rakhein aur khud ko thoda extra time dein.'}`,
  },
  jupiter: {
    en: (good: boolean) => good ? 'Jupiter is on your side this season, which favours learning, guidance and growth.' : 'Jupiter asks for patience this season; steady work counts for more than shortcuts.',
    hi: (good: boolean) => good ? 'इस समय गुरु आपके पक्ष में हैं, जो सीखने, मार्गदर्शन और प्रगति के लिए अच्छा है।' : 'इस समय गुरु धैर्य माँगते हैं; जल्दबाज़ी से ज़्यादा लगातार मेहनत काम आएगी।',
    hinglish: (good: boolean) => good ? 'Is samay Guru aapke paksh mein hain, jo seekhne, guidance aur growth ke liye achha hai.' : 'Is samay Guru dhairya maangte hain; shortcut se zyada lagataar mehnat kaam aayegi.',
  },
  saturn: {
    en: 'Saturn is passing close to your Moon sign (Sade Sati), so pace yourself and keep commitments realistic.',
    hi: 'शनि आपकी चंद्र राशि के पास से गुज़र रहे हैं (साढ़े साती), इसलिए गति संतुलित रखें और वादे व्यावहारिक रखें।',
    hinglish: 'Shani aapki Chandra rashi ke paas se guzar rahe hain (Sade Sati), isliye speed balanced rakhein aur promises practical rakhein.',
  },
};
function ord(n: number) { return `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`; }

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const clamp = (x: number) => Math.max(1, Math.min(5, Math.round(x * 2) / 2));

/** Today's reading for a Vedic Moon sign (rashi 0 = Mesha … 11 = Meena), in IST date terms. */
export function rashiReading(rashi: number, at: Date = new Date(), lang: Lang = 'en'): RashiReading {
  const sky = computeSky(at, 'lahiri');
  const houseFrom = (id: P) => ((sky.find((p) => p.id === id)!.siderealSign - rashi + 12) % 12) + 1;
  const h = Object.fromEntries((Object.keys(GOOD) as P[]).map((id) => [id, houseFrom(id)])) as Record<P, number>;
  const good = (id: P) => GOOD[id].includes(h[id]);
  const pts = (id: P, w = 1) => (good(id) ? w : -w * 0.8);
  const sadeSati = [12, 1, 2].includes(h.Saturn);

  const love = clamp(3 + pts('Venus', 0.9) + pts('Moon', 0.6) + (h.Moon === 5 || h.Moon === 7 ? 0.4 : 0));
  const career = clamp(3 + pts('Sun', 0.7) + pts('Saturn', 0.6) + pts('Jupiter', 0.5) + (h.Moon === 10 ? 0.4 : 0));
  const health = clamp(3 + pts('Moon', 0.6) + pts('Mars', 0.6) - (sadeSati ? 0.4 : 0) - (h.Moon === 8 ? 0.4 : 0));
  const money = clamp(3 + pts('Jupiter', 0.7) + pts('Venus', 0.4) + pts('Mercury', 0.5) + (h.Moon === 11 || h.Moon === 2 ? 0.4 : 0));
  const tone: 'easy' | 'hard' = love + career + health + money >= 13 ? 'easy' : 'hard';

  const date = new Date(at.getTime() + 330 * 60000).toISOString().slice(0, 10);
  const rand = seeded([...`${date}|${rashi}`].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 2166136261));
  const pick = <X,>(xs: X[]) => xs[Math.floor(rand() * xs.length)];

  const parts = [T.moon[lang](h.Moon, HOUSE_MEANING_L[lang][h.Moon - 1], good('Moon')), T.jupiter[lang](good('Jupiter'))];
  if (sadeSati) parts.push(T.saturn[lang]);
  const scores = { love, career, health, money };
  return {
    rashi, date,
    headline: pick(HEADLINES[lang][tone]),
    text: parts.join(' '),
    scores,
    words: { love: word(love, lang), career: word(career, lang), health: word(health, lang), money: word(money, lang) },
    doThis: pick(DO_LIST[lang][tone]),
    avoidThis: pick(AVOID_LIST[lang][tone]),
    luckyColor: pick(LUCKY_COLORS_L[lang]),
    luckyNumber: 1 + Math.floor(rand() * 9),
    moonHouse: h.Moon,
    sadeSati,
  };
}

/** Rashi name in the chosen language, with the English sign name for reference. */
export const rashiLabel = (i: number, lang: Lang) => ({ vedic: signName(i, lang, 'vedic'), western: signName(i, 'en', 'western') });
