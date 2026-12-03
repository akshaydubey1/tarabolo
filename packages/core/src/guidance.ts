// Life guidance from the computed forecast: what lies ahead, what to do now, how to proceed.
// Used for offline answers and the roadmap card; the online AI gets the same forecast as context.
import {
  AstroMode, DASHA_THEMES, DASHA_THEMES_L, Forecast, HOUSE_MEANING_L, LOCALE, Lang, NatalChart, PlanetId,
  computeForecast, dailyReading, planetName,
} from '@tarabolo/engine';

type L3 = Record<Lang, string>;
const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));

export interface Guidance {
  ahead: string[];
  now: string[];
  steps: string[];
  bestWindow: { start: Date; end: Date | null } | null;
  cautionWindow: { start: Date; end: Date | null; reason: 'sade-sati' | 'saturn' } | null;
  forecast: Forecast;
}

export const GUIDANCE_HEADINGS: Record<Lang, { ahead: string; now: string; steps: string; title: string }> = {
  en: { ahead: 'What lies ahead', now: 'What to do now', steps: 'How to proceed', title: 'Your roadmap' },
  hi: { ahead: 'आगे क्या है', now: 'अभी क्या करें', steps: 'आगे कैसे बढ़ें', title: 'आपका मार्गदर्शन' },
  hinglish: { ahead: 'Aage kya hai', now: 'Abhi kya karein', steps: 'Aage kaise badhein', title: 'Aapka roadmap' },
};

const NATURE: Record<string, L3> = {
  supportive: { en: 'supportive', hi: 'अनुकूल', hinglish: 'supportive' },
  challenging: { en: 'demanding', hi: 'चुनौतीपूर्ण', hinglish: 'challenging' },
  mixed: { en: 'mixed', hi: 'मिश्रित', hinglish: 'mixed' },
};

const T = {
  dasha: { en: 'Until {end} you are in {maha} Mahadasha — a chapter of {theme}. Within it, {antar} Antardasha runs to {antarEnd}.', hi: '{end} तक आप {maha} महादशा में हैं — यह {theme} का अध्याय है। इसके भीतर {antar} अंतर्दशा {antarEnd} तक चलेगी।', hinglish: '{end} tak aap {maha} Mahadasha mein ho — yeh {theme} ka chapter hai. Iske andar {antar} Antardasha {antarEnd} tak chalegi.' },
  nextAntar: { en: 'From {date}, {lord} Antardasha shifts the focus to {theme}.', hi: '{date} से {lord} अंतर्दशा ध्यान को {theme} की ओर ले जाएगी।', hinglish: '{date} se {lord} Antardasha focus ko {theme} ki taraf le jayegi.' },
  jupBest: { en: 'Jupiter is most supportive from {start} to {end} (house {h} from your Moon: {arena}) — the best window for growth, learning and new starts.', hi: '{start} से {end} तक गुरु सबसे अनुकूल है (चंद्र से {h}वाँ भाव: {arena}) — प्रगति, शिक्षा और नई शुरुआत का सबसे अच्छा समय।', hinglish: '{start} se {end} tak Guru sabse supportive hai (Chandra se {h}va bhav: {arena}) — growth, learning aur nayi shuruaat ka best time.' },
  jupMixed: { en: 'Jupiter is not strongly supportive in the next three years, so growth comes from steady effort rather than luck.', hi: 'अगले तीन वर्षों में गुरु विशेष अनुकूल नहीं है, इसलिए प्रगति भाग्य से नहीं, लगातार मेहनत से आएगी।', hinglish: 'Agle teen saal Guru zyada supportive nahi hai, isliye growth luck se nahi, steady mehnat se aayegi.' },
  ssActive: { en: 'Sade Sati is active until {end}: a period to mature, simplify and take responsibility — it rewards patience.', hi: 'साढ़े साती {end} तक चल रही है: परिपक्व होने, सादगी अपनाने और ज़िम्मेदारी लेने का समय — धैर्य का फल मिलता है।', hinglish: 'Sade Sati {end} tak chal rahi hai: mature hone, simple rehne aur responsibility lene ka time — patience ka fal milta hai.' },
  ssNext: { en: 'Sade Sati begins in {date}. Use the time before it to build savings, health and solid routines.', hi: '{date} से साढ़े साती शुरू होगी। उससे पहले बचत, स्वास्थ्य और मज़बूत दिनचर्या बना लें।', hinglish: '{date} se Sade Sati shuru hogi. Usse pehle savings, health aur strong routine bana lo.' },
  satGood: { en: 'Saturn supports you until {end}: disciplined effort pays off and long-term plans take shape.', hi: '{end} तक शनि आपका साथ दे रहा है: अनुशासित मेहनत का फल मिलेगा और लंबी योजनाएँ आकार लेंगी।', hinglish: '{end} tak Shani aapka saath de raha hai: disciplined mehnat ka fal milega aur long-term plans banenge.' },
  satHard: { en: 'Saturn asks for patience until {end}: avoid shortcuts and over-commitment.', hi: '{end} तक शनि धैर्य माँगता है: शॉर्टकट और ज़रूरत से ज़्यादा वादों से बचें।', hinglish: '{end} tak Shani patience maangta hai: shortcuts aur over-commitment se bacho.' },
  rahu: { en: 'Rahu in house {h} from your Moon until {end} pulls you toward {arena}.', hi: '{end} तक राहु चंद्र से {h}वें भाव में है, जो आपको {arena} की ओर खींचता है।', hinglish: '{end} tak Rahu Chandra se {h}ve bhav mein hai, jo aapko {arena} ki taraf kheechta hai.' },
  nowPlanets: { en: 'Right now Jupiter is {j} and Saturn is {s} for you.', hi: 'इस समय आपके लिए गुरु {j} और शनि {s} है।', hinglish: 'Abhi aapke liye Guru {j} aur Shani {s} hai.' },
  praty: { en: 'Until {end}, the {lord} sub-period (pratyantar) highlights {theme}.', hi: '{end} तक {lord} प्रत्यंतर दशा {theme} को उभारती है।', hinglish: '{end} tak {lord} pratyantar {theme} ko highlight karta hai.' },
  today: { en: 'Today: {d}; avoid {a}.', hi: 'आज: {d}; {a} से बचें।', hinglish: 'Aaj: {d}; avoid karo: {a}.' },
  merc: { en: 'Mercury is retrograde {start}–{end}: double-check contracts, travel and messages.', hi: '{start}–{end} बुध वक्री है: अनुबंध, यात्रा और संदेश दोबारा जाँचें।', hinglish: '{start}–{end} Budh vakri hai: contracts, travel aur messages double-check karo.' },
  eclipse: { en: 'Eclipse on {date}: avoid locking in major commitments that week.', hi: '{date} को ग्रहण है: उस सप्ताह बड़े फ़ैसले पक्के न करें।', hinglish: '{date} ko grahan hai: us hafte bade commitments final mat karo.' },
  stepBig: { en: 'Plan big moves — job change, launch, marriage, property — for {start} to {end}.', hi: 'बड़े कदम — नौकरी बदलना, नया काम, विवाह, संपत्ति — {start} से {end} के बीच रखें।', hinglish: 'Bade moves — job change, launch, shaadi, property — {start} se {end} ke beech plan karo.' },
  stepSteady: { en: 'Pick one long-term goal and give it steady weekly effort; consistency beats timing for you now.', hi: 'एक लंबा लक्ष्य चुनें और हर सप्ताह उस पर लगातार काम करें; अभी निरंतरता समय से ज़्यादा ज़रूरी है।', hinglish: 'Ek long-term goal chuno aur har hafte us par steady kaam karo; abhi consistency timing se zyada important hai.' },
  stepBuffer: { en: 'Before {date}, build a savings buffer and lock in health routines — it makes the Saturn years smoother.', hi: '{date} से पहले बचत का सहारा और स्वास्थ्य की दिनचर्या बना लें — इससे शनि के वर्ष आसान होंगे।', hinglish: '{date} se pehle savings buffer aur health routine bana lo — isse Shani ke saal smooth honge.' },
  stepRealistic: { en: 'Keep commitments realistic until {end} and avoid heavy borrowing.', hi: '{end} तक वादे व्यावहारिक रखें और भारी कर्ज़ से बचें।', hinglish: '{end} tak commitments realistic rakho aur heavy loan se bacho.' },
  stepFinish: { en: 'Use Saturn’s support to finish pending work and formalise agreements.', hi: 'शनि के सहयोग से अधूरे काम पूरे करें और समझौते पक्के करें।', hinglish: 'Shani ke support se pending kaam poore karo aur agreements final karo.' },
};

const LORD_FOCUS: Record<string, L3> = {
  Jupiter: { en: 'Invest in learning, mentors and teaching others.', hi: 'शिक्षा, गुरुजनों और दूसरों को सिखाने में समय लगाएँ।', hinglish: 'Learning, mentors aur dusron ko sikhane mein invest karo.' },
  Venus: { en: 'Nurture relationships, creativity and comfort — without overspending.', hi: 'रिश्तों, रचनात्मकता और सुख-सुविधा पर ध्यान दें — फ़िज़ूलखर्ची के बिना।', hinglish: 'Rishton, creativity aur comfort pe dhyan do — overspending ke bina.' },
  Sun: { en: 'Step into visible leadership; look after confidence and health.', hi: 'नेतृत्व की भूमिका लें; आत्मविश्वास और स्वास्थ्य का ध्यान रखें।', hinglish: 'Leadership role lo; confidence aur health ka dhyan rakho.' },
  Moon: { en: 'Prioritise emotional wellbeing, home and family.', hi: 'मानसिक शांति, घर और परिवार को प्राथमिकता दें।', hinglish: 'Emotional wellbeing, ghar aur family ko priority do.' },
  Mars: { en: 'Channel energy into fitness, property or competitive goals.', hi: 'ऊर्जा को व्यायाम, संपत्ति या प्रतिस्पर्धी लक्ष्यों में लगाएँ।', hinglish: 'Energy ko fitness, property ya competitive goals mein lagao.' },
  Mercury: { en: 'Upskill, write, network and trade.', hi: 'कौशल बढ़ाएँ, लिखें, संपर्क बनाएँ और व्यापार करें।', hinglish: 'Upskill karo, likho, network banao aur trade karo.' },
  Saturn: { en: 'Be patient, disciplined and service-minded; results come slowly but last.', hi: 'धैर्य, अनुशासन और सेवा-भाव रखें; फल देर से पर स्थायी मिलेगा।', hinglish: 'Patient, disciplined aur seva-bhav rakho; result dheere aayega par tikega.' },
  Rahu: { en: 'Explore new fields, technology or foreign links — check facts before leaping.', hi: 'नए क्षेत्र, तकनीक या विदेश से जुड़ाव तलाशें — कूदने से पहले तथ्य जाँचें।', hinglish: 'Naye fields, technology ya videsh links explore karo — jump karne se pehle facts check karo.' },
  Ketu: { en: 'Simplify, research and make time for inner work.', hi: 'सादगी अपनाएँ, शोध करें और आत्मचिंतन के लिए समय निकालें।', hinglish: 'Simple raho, research karo aur inner work ke liye time nikalo.' },
};

const PRACTICE: Record<string, L3> = {
  Jupiter: { en: 'Optional traditional practice: respect teachers and donate books or food on Thursdays.', hi: 'वैकल्पिक पारंपरिक उपाय: गुरुजनों का सम्मान करें, गुरुवार को पुस्तक या भोजन दान करें।', hinglish: 'Optional traditional upay: guruon ka samman karo, Guruvar ko kitaab ya khana daan karo.' },
  Venus: { en: 'Optional traditional practice: keep your space clean and beautiful; give to women in need on Fridays.', hi: 'वैकल्पिक पारंपरिक उपाय: घर साफ़ और सुंदर रखें; शुक्रवार को ज़रूरतमंद महिलाओं की मदद करें।', hinglish: 'Optional upay: ghar saaf aur sundar rakho; Shukravar ko zarooratmand mahilaon ki madad karo.' },
  Sun: { en: 'Optional traditional practice: wake for sunrise and offer water to the Sun.', hi: 'वैकल्पिक पारंपरिक उपाय: सूर्योदय के समय उठें और सूर्य को जल अर्पित करें।', hinglish: 'Optional upay: sunrise par utho aur Surya ko jal chadhao.' },
  Moon: { en: 'Optional traditional practice: spend time near water and care for your mother.', hi: 'वैकल्पिक पारंपरिक उपाय: जल के पास समय बिताएँ और माता की सेवा करें।', hinglish: 'Optional upay: paani ke paas time bitao aur maa ki seva karo.' },
  Mars: { en: 'Optional traditional practice: daily exercise; recite Hanuman Chalisa on Tuesdays.', hi: 'वैकल्पिक पारंपरिक उपाय: रोज़ व्यायाम; मंगलवार को हनुमान चालीसा पढ़ें।', hinglish: 'Optional upay: roz exercise; Mangalvar ko Hanuman Chalisa padho.' },
  Mercury: { en: 'Optional traditional practice: learn something new; feed birds on Wednesdays.', hi: 'वैकल्पिक पारंपरिक उपाय: कुछ नया सीखें; बुधवार को पक्षियों को दाना डालें।', hinglish: 'Optional upay: kuch naya seekho; Budhvar ko pakshiyon ko daana daalo.' },
  Saturn: { en: 'Optional traditional practice: serve elders or people in need on Saturdays.', hi: 'वैकल्पिक पारंपरिक उपाय: शनिवार को बुज़ुर्गों या ज़रूरतमंदों की सेवा करें।', hinglish: 'Optional upay: Shanivar ko buzurgon ya zarooratmandon ki seva karo.' },
  Rahu: { en: 'Optional traditional practice: daily meditation; avoid shortcuts and intoxicants.', hi: 'वैकल्पिक पारंपरिक उपाय: रोज़ ध्यान करें; शॉर्टकट और नशे से दूर रहें।', hinglish: 'Optional upay: roz meditation; shortcuts aur nashe se door raho.' },
  Ketu: { en: 'Optional traditional practice: meditation and quiet service at a temple or shelter.', hi: 'वैकल्पिक पारंपरिक उपाय: ध्यान और किसी मंदिर या आश्रय में सेवा।', hinglish: 'Optional upay: meditation aur kisi mandir ya shelter mein seva.' },
};

export function buildGuidance(chart: NatalChart, mode: AstroMode, today: Date = new Date(), lang: Lang = 'en', forecast?: Forecast): Guidance {
  const f = forecast ?? computeForecast(chart, today, 3);
  const d = (x: Date | null) => (x ? x.toLocaleDateString(LOCALE[lang], { month: 'short', year: 'numeric' }) : '—');
  const pn = (p: PlanetId) => planetName(p, lang);
  const themes = lang === 'en' ? DASHA_THEMES : DASHA_THEMES_L[lang];
  const arena = (h: number) => HOUSE_MEANING_L[lang][h - 1];
  const now = today.getTime();
  const current = (p: PlanetId) => f.transits.find((s) => s.planet === p && s.start.getTime() <= now && (s.end === null || s.end.getTime() > now));
  const ahead: string[] = [];
  const nowL: string[] = [];
  const steps: string[] = [];

  if (f.maha && f.antar) ahead.push(fmt(T.dasha[lang], { end: d(f.maha.end), maha: pn(f.maha.lord), theme: themes[f.maha.lord], antar: pn(f.antar.lord), antarEnd: d(f.antar.end) }));
  const nextAntar = f.nextAntardashas[0];
  if (nextAntar) ahead.push(fmt(T.nextAntar[lang], { date: d(nextAntar.start), lord: pn(nextAntar.lord), theme: themes[nextAntar.lord] }));

  // Best Jupiter window: longest supportive stay that has not ended yet.
  const jupGood = f.transits
    .filter((s) => s.planet === 'Jupiter' && s.nature === 'supportive' && (s.end === null || s.end.getTime() > now))
    .sort((a, b) => ((b.end ?? f.to).getTime() - Math.max(b.start.getTime(), now)) - ((a.end ?? f.to).getTime() - Math.max(a.start.getTime(), now)))[0];
  const bestWindow = jupGood ? { start: new Date(Math.max(jupGood.start.getTime(), now)), end: jupGood.end } : null;
  ahead.push(jupGood
    ? fmt(T.jupBest[lang], { start: d(bestWindow!.start), end: d(jupGood.end ?? f.to), h: jupGood.houseFromMoon, arena: arena(jupGood.houseFromMoon) })
    : T.jupMixed[lang]);

  const sat = current('Saturn');
  let cautionWindow: Guidance['cautionWindow'] = null;
  if (f.sadeSati.active) {
    ahead.push(fmt(T.ssActive[lang], { end: d(f.sadeSati.end) }));
    cautionWindow = { start: f.sadeSati.start ?? today, end: f.sadeSati.end, reason: 'sade-sati' };
  } else if (f.sadeSati.nextStart && f.sadeSati.nextStart < f.to) {
    ahead.push(fmt(T.ssNext[lang], { date: d(f.sadeSati.nextStart) }));
    cautionWindow = { start: f.sadeSati.nextStart, end: null, reason: 'sade-sati' };
  } else if (sat) {
    ahead.push(fmt(sat.nature === 'supportive' ? T.satGood[lang] : T.satHard[lang], { end: d(sat.end ?? f.to) }));
    if (sat.nature === 'challenging') cautionWindow = { start: sat.start, end: sat.end, reason: 'saturn' };
  }
  const rahu = current('Rahu');
  if (rahu && mode !== 'western') ahead.push(fmt(T.rahu[lang], { h: rahu.houseFromMoon, end: d(rahu.end ?? f.to), arena: arena(rahu.houseFromMoon) }));

  // Now
  const jup = current('Jupiter');
  if (jup && sat) nowL.push(fmt(T.nowPlanets[lang], { j: NATURE[jup.nature][lang], s: NATURE[sat.nature][lang] }));
  if (f.pratyantar) nowL.push(fmt(T.praty[lang], { end: d(f.pratyantar.end), lord: pn(f.pratyantar.lord), theme: themes[f.pratyantar.lord] }));
  const r = dailyReading(chart, mode, today, lang);
  nowL.push(fmt(T.today[lang], { d: r.doThis, a: r.avoidThis.charAt(0).toLowerCase() + r.avoidThis.slice(1) }));
  const soon = now + 90 * 86400000;
  const merc = f.mercuryRetrogrades.find((m) => m.end.getTime() > now && m.start.getTime() < soon);
  if (merc) nowL.push(fmt(T.merc[lang], { start: merc.start.toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'short' }), end: merc.end.toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'short' }) }));
  const ecl = f.eclipses.find((e) => e.date.getTime() > now && e.date.getTime() < soon);
  if (ecl) nowL.push(fmt(T.eclipse[lang], { date: ecl.date.toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'short', year: 'numeric' }) }));

  // Steps
  steps.push(bestWindow ? fmt(T.stepBig[lang], { start: d(bestWindow.start), end: d(bestWindow.end ?? f.to) }) : T.stepSteady[lang]);
  if (cautionWindow?.reason === 'sade-sati' && !f.sadeSati.active) steps.push(fmt(T.stepBuffer[lang], { date: d(cautionWindow.start) }));
  else if (cautionWindow) steps.push(fmt(T.stepRealistic[lang], { end: d(cautionWindow.end ?? f.to) }));
  else steps.push(T.stepFinish[lang]);
  if (f.maha) steps.push(LORD_FOCUS[f.maha.lord][lang]);
  if (f.maha && mode !== 'western') steps.push(PRACTICE[f.maha.lord][lang]);

  return { ahead, now: nowL, steps, bestWindow, cautionWindow, forecast: f };
}

export function guidanceText(g: Guidance, lang: Lang): string {
  const h = GUIDANCE_HEADINGS[lang];
  return [
    `${h.ahead}`,
    ...g.ahead.map((x) => `• ${x}`),
    '',
    `${h.now}`,
    ...g.now.map((x) => `• ${x}`),
    '',
    `${h.steps}`,
    ...g.steps.map((x, i) => `${i + 1}. ${x}`),
  ].join('\n');
}
