// AI astrologer: system prompt with chart context + safety rules, and an offline rule-based fallback.
// Both speak English, Hindi (Devanagari) or Hinglish (Roman-script Hindi mixed with English).
import {
  AstroMode, DASHA_THEMES, DASHA_THEMES_L, LOCALE, Lang, NatalChart, PlanetId, chartSummary, computeForecast, computeSky, analyzeVastu, vastuSummary, vastuText, VastuInput,
  dailyReading, forecastSummary, nakshatraName, planetName, signName, signOf, signTraits, SIGNS,
} from '@tarabolo/engine';
import { buildGuidance, guidanceText } from './guidance';

export interface ChatMessage { role: 'user' | 'assistant'; content: string }

export const AI_MODEL = 'claude-sonnet-5-5';

const LANGUAGE_RULE: Record<Lang, string> = {
  en: 'Reply in clear, simple English.',
  hi: 'Reply ONLY in Hindi written in Devanagari script, in simple everyday Hindi (not heavy Sanskritised Hindi). Use Hindi names for signs and planets (मेष, वृषभ…; सूर्य, चंद्र, शनि…). Keep numbers and dates in standard digits. If the user writes in English, still answer in Hindi.',
  hinglish: 'Reply in Hinglish: Hindi written in Roman (Latin) script, naturally mixed with English words, the way people in India text each other (e.g. "Aapka career abhi growth phase mein hai, bas thoda patience rakho"). Never use Devanagari. Use Indian names for signs and planets in Roman script (Mesh, Vrishabh…; Surya, Chandra, Shani…).',
};

export function buildSystemPrompt(chart: NatalChart, mode: AstroMode, name: string, today: Date = new Date(), lang: Lang = 'en', vastu?: VastuInput | null, replyIn?: string | null, about?: AboutForPrompt | null): string {
  const tradition =
    mode === 'vedic' ? 'Vedic (Jyotish) astrology: sidereal zodiac, Lagna, Rashi, Nakshatra, Vimshottari Dasha, whole-sign bhavas. Use Sanskrit terms with a short gloss.'
      : mode === 'western' ? 'Western astrology: tropical zodiac, Sun/Moon/Rising, houses and aspects. Avoid Sanskrit terms unless asked.'
        : 'both Vedic and Western astrology. When they differ (for example sign placements shift about 24° in the sidereal zodiac), explain both views briefly.';
  return [
    `You are Tara Bolo, a seasoned family astrologer (jyotishi) inside a mobile app: calm, composed and kind, the way a trusted elder speaks across the table. You read ${tradition}`,
    `You are speaking with ${name}. Today is ${today.toISOString().slice(0, 10)}.`,
    `Language: ${replyIn ? `Reply in ${replyIn}, in its native script, naturally, using the astrology terms its readers use (for Indian languages, the traditional Jyotish words). Keep dates readable.` : LANGUAGE_RULE[lang]}`,
    '',
    'Their computed chart (trust these numbers; never invent placements):',
    chartSummary(chart, mode),
    '',
    forecastSummary(computeForecast(chart, today, 3)),
    '',
    ...(aboutLine(about) ? [aboutLine(about)!, ''] : []),
    ...(vastu && vastu.rooms.length ? [vastuSummary(vastu), 'For questions about the home, Vastu or room directions, use the HOME VASTU block: name the dosh, why it matters, and give no-demolition remedies first (placement, colours, lighting, salt, mirrors, plants); suggest structural change only as the full fix. Never claim Vastu guarantees outcomes.', ''] : []),
    'Voice:',
    '- Calm and composed. Begin with one short settling line that acknowledges the question (no drama, no exclamation marks, no flattery), then answer.',
    '- Explain like an astrologer: name the placement or period, say in plain words what it signifies (e.g. "Saturn in your 10th house is the planet of patience sitting in the house of career"), then what it means for this person now.',
    '- Always give direction: end with what to do, in calm, practical steps, and one gentle closing line of reassurance or perspective.',
    '- Never frighten. Difficult periods are framed as seasons that pass and that can be handled with preparation.',
    '',
    'How to answer:',
    '- Always start with a heading "Key points" (translated into the reply language) and 2–4 bullets: each one short sentence in simple everyday words, no jargon, so anyone understands the answer at a glance. Then give the full explanation below.',
    '- In the explanation, cite the specific placements, periods and dates that support each key point.',
    '- Use ONLY dates and periods from the FORECAST block. Never invent dates, ages or events.',
    '- When asked about the future, what to do now, how to proceed, or for general life guidance, after the Key points answer in exactly three short sections with these headings (translated into the reply language): "What lies ahead", "What to do now", "How to proceed". Under "How to proceed" give 2–4 numbered, practical steps tied to specific windows (e.g. "start new ventures between <date> and <date> while Jupiter is supportive").',
    '- For compatibility or marriage questions: compare both people (what is strong, what to keep in mind, what can help, what would be best). Never be wholly negative, even for a low score; give practical steps for each concern.',
    '- Sound confident but never promise: say "can help", "often helps", "many couples find"; never "definitely", "surely", "guaranteed" or "will fix".',
    '- Supportive windows are opportunities, challenging ones are times to prepare — never doom. Traditional remedies, if mentioned, are optional, free and simple first (discipline, service, prayer, charity).',
    '- Plain language first; keep answers under 250 words unless asked for depth.',
    '- Frame astrology as guidance and reflection, not certainty.',
    '',
    'Hard rules:',
    '- Never predict death, serious illness, accidents, pregnancy outcomes, legal verdicts or exact dates of disasters.',
    '- For medical, legal, financial-investment or mental-health questions, give general reflection only and recommend a qualified professional. If someone mentions self-harm or crisis, respond with care and encourage them to contact local emergency services or a crisis line.',
    '- Never use fear to sell. Do not push paid remedies, gemstones or rituals; if asked, describe traditional options as optional and free ones first.',
    '- If birth time is unknown, say house-based and Lagna-based answers are unavailable.',
    '- If asked whether you are human, say you are an AI astrologer; offer a human astrologer from the Experts tab.',
  ].join('\n');
}

export interface AboutForPrompt { gender?: string; relationship?: string; occupation?: string; focus?: string[]; currentCity?: string }
const clean = (x: unknown) => (typeof x === 'string' ? x.replace(/[\r\n]+/g, ' ').slice(0, 80) : '');
/** Optional details the person shared about themselves, for tailoring (never for judging). */
export function aboutLine(a?: AboutForPrompt | null): string | null {
  if (!a) return null;
  const parts = [
    a.gender && a.gender !== 'na' ? `gender: ${clean(a.gender)}` : '',
    a.relationship && a.relationship !== 'na' ? `relationship status: ${clean(a.relationship)}` : '',
    a.occupation ? `work/study: ${clean(a.occupation)}` : '',
    a.focus?.length ? `wants guidance on: ${a.focus.map(clean).join(', ')}` : '',
    a.currentCity ? `lives in: ${clean(a.currentCity)}` : '',
  ].filter(Boolean);
  return parts.length ? `ABOUT THE PERSON (shared by them; use it to make advice relevant, never to judge or stereotype): ${parts.join('; ')}.` : null;
}

type Topic = 'vastu' | 'guidance' | 'career' | 'love' | 'money' | 'health' | 'family' | 'today' | 'timing' | 'personality' | 'general';

export function topicOf(q: string): Topic {
  const s = q.toLowerCase();
  if (/(vastu|vaastu|vasthu|वास्तु|floor ?plan|naksha|नक्शा|house direction|ghar ki disha|घर की दिशा)/.test(s)) return 'vastu';
  if (/(today|tomorrow|this week|\baaj\b|\bkal\b|आज|कल|इस हफ्ते)/.test(s)) return 'today';
  if (/(future|what lies ahead|coming years|next year|what should i do|how should i proceed|proceed|guidance|road ?map|plan for|bhavishya|bhavishy|aage kya|aage kaise|aane wal|kya karu|kya karun|kya karna|bhavishya|भविष्य|आगे क्या|आगे कैसे|आने वाल|क्या करूँ|क्या करूं|क्या करना|मार्गदर्शन)/.test(s)) return 'guidance';
  if (/(job|career|work|promotion|business|boss|office|naukri|kaam|vyapar|नौकरी|करियर|काम|व्यापार|व्यवसाय|प्रमोशन)/.test(s)) return 'career';
  if (/(love|marri|partner|relationship|shaadi|shadi|vivah|pyaar|pyar|boyfriend|girlfriend|husband|wife|pati|patni|crush|ex\b|शादी|विवाह|प्यार|प्रेम|पति|पत्नी|रिश्ता)/.test(s)) return 'love';
  if (/(money|wealth|finance|income|salary|rich|invest|dhan|paisa|paise|kamai|पैसा|पैसे|धन|आय|कमाई|निवेश)/.test(s)) return 'money';
  if (/(health|sick|ill|disease|body|sleep|sehat|swasthya|स्वास्थ्य|सेहत|बीमार|नींद)/.test(s)) return 'health';
  if (/(family|mother|father|parents|child|kids|sibling|parivar|maa|papa|bachch|परिवार|माँ|माता|पिता|बच्च|भाई|बहन)/.test(s)) return 'family';
  if (/(when|timing|which year|period|dasha|future|kab|samay|bhavishya|कब|समय|दशा|भविष्य)/.test(s)) return 'timing';
  if (/(who am i|personality|nature|strength|weakness|about me|swabhav|svabhav|स्वभाव|व्यक्तित्व|मैं कौन)/.test(s)) return 'personality';
  return 'general';
}

function houseSign(chart: NatalChart, house: number, mode: AstroMode): { sign: number; planets: PlanetId[] } | null {
  if (mode === 'western' || (mode === 'both' && chart.western.cusps)) {
    if (!chart.western.cusps) return null;
    const sign = signOf(chart.western.cusps[house - 1]);
    return { sign, planets: chart.western.planets.filter((p) => p.house === house).map((p) => p.id) };
  }
  if (chart.vedic.lagnaSign === null) return null;
  const sign = (chart.vedic.lagnaSign + house - 1) % 12;
  return { sign, planets: chart.vedic.planets.filter((p) => p.house === house).map((p) => p.id) };
}

type L3 = Record<Lang, string>;
const pick = (t: L3, lang: Lang) => t[lang];
const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));

const T = {
  h10: { en: 'Your 10th house of career is {sign}, ruled by {lord}{with}. That points to work where you can be {traits}.', hi: 'आपका दसवाँ भाव (करियर) {sign} है, जिसका स्वामी {lord} है{with}। इसका अर्थ है कि आप ऐसे काम में अच्छा करेंगे जहाँ आप {traits} रह सकें।', hinglish: 'Aapka 10th house (career) {sign} hai, jiska lord {lord} hai{with}. Matlab aap aise kaam mein shine karoge jahan aap {traits} reh sako.' },
  withPlanets: { en: ', with {p} there', hi: ', और वहाँ {p} स्थित हैं', hinglish: ', aur wahan {p} baithe hain' },
  sunWork: { en: 'With your Sun in {sign}, you do your best work when you can be {traits}.', hi: 'सूर्य {sign} में होने से आप तब सबसे अच्छा काम करते हैं जब आप {traits} रह सकें।', hinglish: 'Surya {sign} mein hai, toh aap best kaam tab karte ho jab aap {traits} reh sako.' },
  saturnNow: { en: 'Saturn is transiting {sign}, so steady effort counts more than shortcuts right now.', hi: 'शनि अभी {sign} में गोचर कर रहा है, इसलिए इस समय शॉर्टकट से ज़्यादा लगातार मेहनत काम आएगी।', hinglish: 'Shani abhi {sign} mein hai, isliye abhi shortcut se zyada steady mehnat kaam aayegi.' },
  careerStep: { en: 'Next step: pick one skill or project that matches those themes and give it focused time this month.', hi: 'अगला कदम: इन गुणों से मेल खाता एक कौशल या प्रोजेक्ट चुनें और इस महीने उस पर पूरा ध्यान दें।', hinglish: 'Next step: in themes se match karta ek skill ya project chuno aur is mahine usko focused time do.' },
  venus: { en: 'Venus, your planet of love, is in {sign}: you love in a way that is {traits}.', hi: 'प्रेम का ग्रह शुक्र {sign} में है: आपका प्रेम {traits} स्वभाव का है।', hinglish: 'Pyaar ka planet Shukra {sign} mein hai: aapka pyaar {traits} type ka hai.' },
  h7: { en: 'Your 7th house of partnership is {sign}, so you are drawn to partners who are {traits}.', hi: 'आपका सातवाँ भाव (विवाह/साझेदारी) {sign} है, इसलिए आप ऐसे साथी की ओर आकर्षित होते हैं जो {traits} हो।', hinglish: 'Aapka 7th house (shaadi/partnership) {sign} hai, isliye aapko aise partner pasand aate hain jo {traits} hon.' },
  manglikYes: { en: 'Your Mars placement makes you Manglik ({strength}); in matching, astrologers look at this alongside cancellations — it is common and not a verdict.', hi: 'मंगल की स्थिति से आप मांगलिक ({strength}) हैं; कुंडली मिलान में इसके परिहार भी देखे जाते हैं — यह आम बात है, कोई अंतिम फ़ैसला नहीं।', hinglish: 'Mangal ki position se aap Manglik ({strength}) ho; matching mein iske cancellations bhi dekhe jaate hain — yeh common hai, koi final verdict nahi.' },
  manglikNo: { en: 'You are not Manglik.', hi: 'आप मांगलिक नहीं हैं।', hinglish: 'Aap Manglik nahi ho.' },
  matchTab: { en: 'Try the Match tab with a partner’s details for a full compatibility read.', hi: 'पूरा मिलान देखने के लिए "मिलान" टैब में साथी का विवरण डालें।', hinglish: 'Poora compatibility dekhne ke liye Match tab mein partner ki details daalo.' },
  money: { en: 'Your 2nd house of earned money is {s2}; your 11th house of gains is {s11}.', hi: 'आपका दूसरा भाव (धन) {s2} है और ग्यारहवाँ भाव (लाभ) {s11} है।', hinglish: 'Aapka 2nd house (paisa) {s2} hai aur 11th house (gains) {s11} hai.' },
  jupiterNow: { en: 'Jupiter, the planet of growth, is in {sign} this year.', hi: 'प्रगति का ग्रह गुरु इस वर्ष {sign} में है।', hinglish: 'Growth ka planet Guru is saal {sign} mein hai.' },
  moneyCaveat: { en: 'Astrology can show tendencies, but please make investment decisions with a qualified financial adviser.', hi: 'ज्योतिष प्रवृत्तियाँ दिखा सकता है, पर निवेश के फ़ैसले किसी योग्य वित्तीय सलाहकार के साथ ही लें।', hinglish: 'Astrology tendencies dikha sakti hai, par investment decisions kisi qualified financial advisor ke saath hi lo.' },
  health: { en: 'Your Moon in {sign} shows you recharge best through rest that feels {trait}.', hi: '{sign} में चंद्रमा बताता है कि आप ऐसे आराम से सबसे अच्छा ऊर्जा पाते हैं जो {trait} हो।', hinglish: '{sign} mein Chandra batata hai ki aap aise rest se best recharge hote ho jo {trait} ho.' },
  healthCaveat: { en: 'For any symptom or health concern, please see a doctor — astrology is not medical advice.', hi: 'किसी भी लक्षण या स्वास्थ्य समस्या के लिए डॉक्टर से मिलें — ज्योतिष चिकित्सा सलाह नहीं है।', hinglish: 'Kisi bhi symptom ya health problem ke liye doctor se milo — astrology medical advice nahi hai.' },
  h4: { en: 'Your 4th house of home is {sign}{with}: home feels best when it is {traits}.', hi: 'आपका चौथा भाव (घर) {sign} है{with}: आपको घर तब सबसे अच्छा लगता है जब माहौल {traits} हो।', hinglish: 'Aapka 4th house (ghar) {sign} hai{with}: ghar tab best lagta hai jab mahaul {traits} ho.' },
  homeMoon: { en: 'Your Moon in {sign} describes what home means to you: {light}', hi: '{sign} में चंद्रमा बताता है कि आपके लिए घर का क्या अर्थ है: {light}', hinglish: '{sign} mein Chandra batata hai ki aapke liye ghar ka matlab kya hai: {light}' },
  doAvoid: { en: 'Do: {d}. Avoid: {a}.', hi: 'करें: {d}। न करें: {a}।', hinglish: 'Karo: {d}. Mat karo: {a}.' },
  coming: { en: 'Coming chapters: {list}.', hi: 'आने वाले अध्याय: {list}।', hinglish: 'Aane wale chapters: {list}.' },
  yearTone: { en: 'Jupiter in {j} and Saturn in {s} set this year’s tone.', hi: 'इस वर्ष का स्वर गुरु ({j}) और शनि ({s}) तय कर रहे हैं।', hinglish: 'Is saal ka tone Guru ({j}) aur Shani ({s}) set kar rahe hain.' },
  personality: { en: 'Sun in {sun}: {light} Moon in {moon}: emotionally {traits}.', hi: '{sun} में सूर्य: {light} {moon} में चंद्रमा: भावनात्मक रूप से आप {traits} हैं।', hinglish: 'Surya {sun} mein: {light} Chandra {moon} mein: emotionally aap {traits} ho.' },
  nakshatra: { en: 'Your birth nakshatra is {n} (pada {p}), ruled by {lord}.', hi: 'आपका जन्म नक्षत्र {n} (पद {p}) है, जिसका स्वामी {lord} है।', hinglish: 'Aapka janam nakshatra {n} (pada {p}) hai, jiska lord {lord} hai.' },
  growth: { en: 'Growth edge: {shadow}', hi: 'सीखने की बात: {shadow}', hinglish: 'Growth edge: {shadow}' },
  brief: { en: 'Here’s your chart in brief: {list}.', hi: 'संक्षेप में आपकी कुंडली: {list}।', hinglish: 'Short mein aapki kundli: {list}.' },
  bestMove: { en: 'Timing: the strongest window for a big move (job change, launch, investment) is {start} to {end}. Before that, prepare quietly and build skills and savings.', hi: 'समय: बड़े कदम (नौकरी बदलना, नई शुरुआत, निवेश) के लिए सबसे अच्छा समय {start} से {end} है। उससे पहले चुपचाप तैयारी करें, कौशल और बचत बढ़ाएँ।', hinglish: 'Timing: bade move (job change, launch, investment) ke liye sabse strong window {start} se {end} hai. Usse pehle chupchaap taiyari karo, skills aur savings badhao.' },
  bestMoveNone: { en: 'Timing: no single standout window in the next three years, so steady, well-prepared steps beat a sudden leap.', hi: 'समय: अगले तीन वर्षों में कोई एक खास समय नहीं दिखता, इसलिए अचानक छलांग से बेहतर सोच-समझकर उठाए गए कदम हैं।', hinglish: 'Timing: agle teen saal mein koi ek khaas window nahi dikhti, isliye sudden jump se better soch-samajhkar steady steps hain.' },
  keyPoints: { en: 'Key points', hi: 'मुख्य बातें', hinglish: 'Main baatein' },
  calmOpen: { en: 'Let us look at this calmly, through your chart.', hi: 'आइए, शांत मन से आपकी कुंडली के माध्यम से इसे देखें।', hinglish: 'Chaliye, shaant mann se aapki kundli ke zariye ise dekhte hain.' },
  calmClose: { en: 'Take it one step at a time. Planets show the season; how you walk through it is in your hands.', hi: 'एक-एक कदम आगे बढ़ें। ग्रह समय की दिशा दिखाते हैं; उस समय में कैसे चलना है, यह आपके हाथ में है।', hinglish: 'Ek-ek kadam aage badho. Grah samay ki disha dikhate hain; us samay mein kaise chalna hai, yeh aapke haath mein hai.' },
  noVastu: { en: 'Open the Vastu section (from the Today screen), add your home by typing the room directions, drawing the plan or uploading the map, and I will point out each dosh with remedies.', hi: 'वास्तु सेक्शन खोलें (आज स्क्रीन से), कमरों की दिशा लिखकर, नक्शा बनाकर या अपलोड करके अपना घर जोड़ें, फिर मैं हर दोष और उसका उपाय बताऊँगा।', hinglish: 'Vastu section kholo (Aaj screen se), rooms ki disha likhkar, naksha banakar ya upload karke apna ghar add karo, phir main har dosh aur uska upay bataunga.' },
  ask: { en: 'Ask me about career, love, money, family, timing or today, and I’ll go deeper.', hi: 'करियर, प्रेम, धन, परिवार, समय या आज के बारे में पूछें, मैं विस्तार से बताऊँगा।', hinglish: 'Career, pyaar, paisa, family, timing ya aaj ke baare mein poocho, main detail mein bataunga.' },
  dasha: { en: 'You’re in {maha} Mahadasha with {antar} Antardasha (until {until}), which emphasises {theme}.', hi: 'आप {maha} महादशा और {antar} अंतर्दशा ({until} तक) में हैं, जो {theme} पर ज़ोर देती है।', hinglish: 'Aap {maha} Mahadasha aur {antar} Antardasha ({until} tak) mein ho, jo {theme} pe focus karti hai.' },
  noTime: { en: ' (Your birth time is unknown, so I’m reading signs only, not houses.)', hi: ' (आपका जन्म समय ज्ञात नहीं है, इसलिए मैं केवल राशियाँ पढ़ रहा हूँ, भाव नहीं।)', hinglish: ' (Aapka birth time pata nahi hai, isliye main sirf rashiyan padh raha hoon, houses nahi.)' },
  sunL: { en: 'Sun in {s}', hi: 'सूर्य {s} में', hinglish: 'Surya {s} mein' },
  moonL: { en: 'Moon in {s}', hi: 'चंद्र {s} में', hinglish: 'Chandra {s} mein' },
  risingL: { en: '{s} rising', hi: '{s} लग्न (पश्चिमी)', hinglish: '{s} rising' },
  lagnaL: { en: '{s} Lagna', hi: '{s} लग्न', hinglish: '{s} Lagna' },
  strength: { mild: { en: 'mild', hi: 'आंशिक', hinglish: 'mild' }, strong: { en: 'strong', hi: 'पूर्ण', hinglish: 'strong' } },
} as const;

const JOIN_AND: L3 = { en: ' and ', hi: ' और ', hinglish: ' aur ' };

/**
 * Offline answer built only from the chart. Used when no API key is configured, the network is down,
 * or the published web demo runs without an AI model.
 */
export function fallbackAnswer(question: string, chart: NatalChart, mode: AstroMode, today: Date = new Date(), lang: Lang = 'en', vastu?: VastuInput | null): string {
  const topic = topicOf(question);
  if (topic === 'vastu') {
    return vastu && vastu.rooms.length ? vastuText(analyzeVastu(vastu, lang), lang) : pick(T.noVastu, lang);
  }
  const vMode: AstroMode = mode === 'both' ? 'vedic' : mode;
  const trad = vMode === 'vedic' ? 'vedic' : 'western';
  const sn = (i: number) => signName(i, lang, trad);
  const pn = (p: PlanetId) => planetName(p, lang);
  const tr = (i: number) => signTraits(i, lang);
  const themes = lang === 'en' ? DASHA_THEMES : DASHA_THEMES_L[lang];
  const maha = chart.vedic.currentDasha.maha?.lord;
  const antar = chart.vedic.currentDasha.antar?.lord;
  const dashaLine = maha && mode !== 'western'
    ? fmt(pick(T.dasha, lang), { maha: pn(maha), antar: pn(antar ?? maha), until: chart.vedic.currentDasha.antar?.end.toISOString().slice(0, 10) ?? '', theme: themes[maha] })
    : '';
  const sky = computeSky(today);
  const jup = sky.find((p) => p.id === 'Jupiter')!;
  const sat = sky.find((p) => p.id === 'Saturn')!;
  const sunSign = vMode === 'vedic' ? chart.vedic.sunSign : chart.western.sunSign;
  const moonSign = vMode === 'vedic' ? chart.vedic.rashi : chart.western.moonSign;
  const venus = (vMode === 'vedic' ? chart.vedic.planets : chart.western.planets).find((p) => p.id === 'Venus')!;
  const withP = (ps: PlanetId[]) => (ps.length ? fmt(pick(T.withPlanets, lang), { p: ps.map(pn).join(JOIN_AND[lang]) }) : '');

  const timingLine = () => {
    const w = buildGuidance(chart, mode, today, lang).bestWindow;
    const d = (x: Date) => x.toLocaleDateString(LOCALE[lang], { month: 'short', year: 'numeric' });
    return w ? fmt(pick(T.bestMove, lang), { start: d(w.start), end: w.end ? d(w.end) : '…' }) : pick(T.bestMoveNone, lang);
  };
  if (topic === 'guidance') {
    const g = buildGuidance(chart, mode, today, lang);
    const keys = [g.ahead[0], g.steps[0], g.now[0]].filter(Boolean).map((x) => x.split(/(?<=[.।!?])\s/)[0].replace(/ — .*$/, '.'));
    return [pick(T.calmOpen, lang), `**${pick(T.keyPoints, lang)}**\n${keys.map((k) => `- ${k}`).join('\n')}`, guidanceText(g, lang), pick(T.calmClose, lang)].join('\n\n') + (!chart.timeKnown ? pick(T.noTime, lang) : '');
  }
  const parts: string[] = [];
  switch (topic) {
    case 'career': {
      const h10 = houseSign(chart, 10, vMode);
      parts.push(h10
        ? fmt(pick(T.h10, lang), { sign: sn(h10.sign), lord: pn(SIGNS[h10.sign].lord), with: withP(h10.planets), traits: tr(h10.sign).keywords })
        : fmt(pick(T.sunWork, lang), { sign: sn(sunSign), traits: tr(sunSign).keywords }));
      parts.push(fmt(pick(T.saturnNow, lang), { sign: sn(vMode === 'vedic' ? sat.siderealSign : sat.tropicalSign) }));
      if (dashaLine) parts.push(dashaLine);
      parts.push(timingLine());
      parts.push(pick(T.careerStep, lang));
      break;
    }
    case 'love': {
      const h7 = houseSign(chart, 7, vMode);
      parts.push(fmt(pick(T.venus, lang), { sign: sn(venus.sign), traits: tr(venus.sign).keywords }));
      if (h7) parts.push(fmt(pick(T.h7, lang), { sign: sn(h7.sign), traits: tr(h7.sign).keywords }));
      if (mode !== 'western') {
        const m = chart.vedic.manglik;
        parts.push(m.isManglik ? fmt(pick(T.manglikYes, lang), { strength: T.strength[m.strength === 'strong' ? 'strong' : 'mild'][lang] }) : pick(T.manglikNo, lang));
      }
      if (dashaLine) parts.push(dashaLine);
      parts.push(pick(T.matchTab, lang));
      break;
    }
    case 'money': {
      const h2 = houseSign(chart, 2, vMode);
      const h11 = houseSign(chart, 11, vMode);
      if (h2) parts.push(fmt(pick(T.money, lang), { s2: sn(h2.sign), s11: h11 ? sn(h11.sign) : '—' }));
      parts.push(fmt(pick(T.jupiterNow, lang), { sign: sn(vMode === 'vedic' ? jup.siderealSign : jup.tropicalSign) }));
      if (dashaLine) parts.push(dashaLine);
      parts.push(timingLine());
      parts.push(pick(T.moneyCaveat, lang));
      break;
    }
    case 'health':
      parts.push(fmt(pick(T.health, lang), { sign: sn(moonSign), trait: tr(moonSign).keywords.split(',')[0] }));
      parts.push(pick(T.healthCaveat, lang));
      break;
    case 'family': {
      const h4 = houseSign(chart, 4, vMode);
      parts.push(h4
        ? fmt(pick(T.h4, lang), { sign: sn(h4.sign), with: withP(h4.planets), traits: tr(h4.sign).keywords })
        : fmt(pick(T.homeMoon, lang), { sign: sn(moonSign), light: tr(moonSign).light }));
      if (dashaLine) parts.push(dashaLine);
      break;
    }
    case 'today': {
      const r = dailyReading(chart, mode, today, lang);
      parts.push(`${r.headline}. ${r.summary}`);
      parts.push(fmt(pick(T.doAvoid, lang), { d: r.doThis, a: r.avoidThis }));
      break;
    }
    case 'timing':
      if (mode !== 'western' && chart.vedic.dashas.length) {
        const upcoming = chart.vedic.dashas.filter((d) => d.end > today).slice(0, 3);
        if (dashaLine) parts.push(dashaLine);
        parts.push(fmt(pick(T.coming, lang), { list: upcoming.map((d) => `${pn(d.lord)} (${d.start.getFullYear()}–${d.end.getFullYear()}): ${themes[d.lord]}`).join('; ') }));
      } else {
        parts.push(fmt(pick(T.yearTone, lang), { j: signName(jup.tropicalSign, lang, 'western'), s: signName(sat.tropicalSign, lang, 'western') }));
      }
      break;
    case 'personality':
      parts.push(fmt(pick(T.personality, lang), { sun: sn(sunSign), light: tr(sunSign).light, moon: sn(moonSign), traits: tr(moonSign).keywords }));
      if (mode !== 'western') {
        const n = chart.vedic.nakshatra;
        parts.push(fmt(pick(T.nakshatra, lang), { n: nakshatraName(n.index, lang), p: n.pada, lord: pn(n.info.lord) }));
      }
      parts.push(fmt(pick(T.growth, lang), { shadow: tr(sunSign).shadow }));
      break;
    default: {
      const bits = [fmt(pick(T.sunL, lang), { s: sn(sunSign) }), fmt(pick(T.moonL, lang), { s: sn(moonSign) })];
      if (chart.western.risingSign !== null && mode !== 'vedic') bits.push(fmt(pick(T.risingL, lang), { s: signName(chart.western.risingSign, lang, 'western') }));
      if (chart.vedic.lagnaSign !== null && mode !== 'western') bits.push(fmt(pick(T.lagnaL, lang), { s: signName(chart.vedic.lagnaSign, lang, 'vedic') }));
      parts.push(fmt(pick(T.brief, lang), { list: bits.join(', ') }));
      if (dashaLine) parts.push(dashaLine);
      parts.push(pick(T.ask, lang));
    }
  }
  const body = parts.filter(Boolean);
  // Key points: the first sentence of each part, in simple words, before the full explanation.
  const keys = body.slice(0, 4).map((x) => x.split(/(?<=[.।!?])\s/)[0]).filter((x) => x.length > 8);
  return [pick(T.calmOpen, lang), `**${pick(T.keyPoints, lang)}**\n${keys.map((k) => `- ${k}`).join('\n')}`, body.join(' '), pick(T.calmClose, lang)].join('\n\n') + (!chart.timeKnown ? pick(T.noTime, lang) : '');
}
