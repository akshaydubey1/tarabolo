// Printable Kundli report (A4 pages as HTML). Used for the PDF download on web and mobile.
// Every value placed in the HTML goes through esc(), including names typed by the user.
import {
  DASHA_THEMES, DASHA_THEMES_L, Lang, LOCALE, NAKSHATRA_TRAITS, NAKSHATRA_TRAITS_L, NatalChart, VastuInput, analyzeVastu,
  computePanchang, karanaName, navamsaSign, zoneName, VZone, nakshatraName, pakshaName, planetName, roomName, severityLabel, signName, signTraits, tithiName,
  varaName, weekdayOf, yogaName,
} from '@tarabolo/engine';
import { buildGuidance, GUIDANCE_HEADINGS, MatchReport } from '@tarabolo/core';
import { LOGO_DATA_URI } from './brandData';
import type { AstroMode } from '@tarabolo/engine';

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
type Tr = [string, string, string];
const L = (t: Tr, lang: Lang) => t[lang === 'en' ? 0 : lang === 'hi' ? 1 : 2];
const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));

const W: Record<string, Tr> = {
  title: ['Janam Kundli', 'जन्म कुंडली', 'Janam Kundli'],
  birth: ['Birth details', 'जन्म विवरण', 'Janam details'],
  date: ['Date', 'तिथि', 'Date'], time: ['Time', 'समय', 'Time'], place: ['Place', 'स्थान', 'Jagah'],
  unknown: ['unknown', 'अज्ञात', 'pata nahi'],
  d1: ['Lagna chart (D1)', 'लग्न कुंडली (D1)', 'Lagna chart (D1)'],
  d9: ['Navamsa chart (D9)', 'नवांश कुंडली (D9)', 'Navamsa chart (D9)'],
  key: ['At a glance', 'एक नज़र में', 'Ek nazar mein'],
  lagna: ['Lagna (Ascendant)', 'लग्न', 'Lagna (Ascendant)'],
  rashi: ['Rashi (Moon sign)', 'राशि (चंद्र राशि)', 'Rashi (Moon sign)'],
  nak: ['Nakshatra', 'नक्षत्र', 'Nakshatra'],
  sunV: ['Sun sign (Vedic)', 'सूर्य राशि (वैदिक)', 'Sun sign (Vedic)'],
  sunW: ['Sun sign (Western)', 'सूर्य राशि (पश्चिमी)', 'Sun sign (Western)'],
  risingW: ['Rising (Western)', 'उदय राशि (पश्चिमी)', 'Rising (Western)'],
  manglik: ['Manglik', 'मांगलिक', 'Manglik'],
  yes: ['Yes', 'हाँ', 'Haan'], no: ['No', 'नहीं', 'Nahi'], mild: ['mild', 'हल्का', 'halka'], strong: ['strong', 'प्रबल', 'strong'],
  dasha: ['Current dasha', 'वर्तमान दशा', 'Abhi ki dasha'],
  until: ['until {d}', '{d} तक', '{d} tak'],
  noteTitle: ['A short note on your Kundli', 'आपकी कुंडली पर एक छोटा नोट', 'Aapki Kundli par ek chhota note'],
  howRead: ['How to read it: the diamond chart is drawn with house 1 (your Lagna) at the top centre, and houses run anti-clockwise. The small number in each house is the sign (1 = Mesha … 12 = Meena); the letters are planets (Su Sun, Mo Moon, Ma Mars, Me Mercury, Ju Jupiter, Ve Venus, Sa Saturn, Ra Rahu, Ke Ketu; R = retrograde). The Navamsa (D9) shows the deeper strength of each planet, especially for marriage.',
    'कैसे पढ़ें: हीरे जैसी कुंडली में पहला भाव (आपका लग्न) ऊपर बीच में होता है और भाव घड़ी की उल्टी दिशा में चलते हैं। हर भाव में छोटी संख्या राशि है (1 = मेष … 12 = मीन); अक्षर ग्रह हैं (सू सूर्य, चं चंद्र, मं मंगल, बु बुध, गु गुरु, शु शुक्र, श शनि, रा राहु, के केतु; व = वक्री)। नवांश (D9) हर ग्रह की गहरी शक्ति दिखाता है, खासकर विवाह के लिए।',
    'Kaise padhein: diamond chart mein pehla bhav (aapka Lagna) upar beech mein hota hai aur bhav anti-clockwise chalte hain. Har bhav mein chhota number rashi hai (1 = Mesh … 12 = Meen); letters grah hain (Su Surya, Mo Chandra, Ma Mangal, Me Budh, Ju Guru, Ve Shukra, Sa Shani, Ra Rahu, Ke Ketu; R = vakri). Navamsa (D9) har grah ki gehri strength dikhata hai, khaas kar shaadi ke liye.'],
  you: ['Your Lagna in {lagna} makes you {lk}. With the Moon in {rashi} you are emotionally {mk}: {ml} Born in {nak} nakshatra: {nt}.',
    '{lagna} लग्न आपको {lk} बनाता है। चंद्रमा {rashi} में होने से आप भावनात्मक रूप से {mk} हैं: {ml} {nak} नक्षत्र में जन्म: {nt}।',
    '{lagna} Lagna aapko {lk} banata hai. Chandra {rashi} mein hone se aap emotionally {mk} ho: {ml} {nak} nakshatra mein janam: {nt}.'],
  youNoTime: ['Birth time is unknown, so the chart uses the Moon sign as house 1 (Chandra Lagna). With the Moon in {rashi} you are emotionally {mk}: {ml} Born in {nak} nakshatra: {nt}.',
    'जन्म समय अज्ञात है, इसलिए कुंडली में चंद्र राशि को पहला भाव (चंद्र लग्न) माना गया है। चंद्रमा {rashi} में होने से आप भावनात्मक रूप से {mk} हैं: {ml} {nak} नक्षत्र में जन्म: {nt}।',
    'Janam time pata nahi hai, isliye chart mein Moon sign ko pehla bhav (Chandra Lagna) maana gaya hai. Chandra {rashi} mein hone se aap emotionally {mk} ho: {ml} {nak} nakshatra mein janam: {nt}.'],
  dashaNote: ['You are now in {maha} Mahadasha with {antar} Antardasha (until {until}): a period of {theme}.', 'अभी आप {maha} महादशा और {antar} अंतर्दशा ({until} तक) में हैं: {theme} का समय।', 'Abhi aap {maha} Mahadasha aur {antar} Antardasha ({until} tak) mein ho: {theme} ka time.'],
  planets: ['Planetary positions', 'ग्रह स्थिति', 'Grah positions'],
  pl: ['Planet', 'ग्रह', 'Grah'], sign: ['Sign (Vedic)', 'राशि (वैदिक)', 'Rashi (Vedic)'], deg: ['Degree', 'अंश', 'Degree'],
  house: ['House', 'भाव', 'Bhav'], west: ['Western', 'पश्चिमी', 'Western'],
  panchang: ['Panchang of the birth day', 'जन्म दिन का पंचांग', 'Janam din ka Panchang'],
  vara: ['Vara', 'वार', 'Vaar'], tithi: ['Tithi', 'तिथि', 'Tithi'], yoga: ['Yoga', 'योग', 'Yoga'], karana: ['Karana', 'करण', 'Karana'],
  dashas: ['Vimshottari Mahadasha timeline', 'विंशोत्तरी महादशा क्रम', 'Vimshottari Mahadasha timeline'],
  from: ['From', 'से', 'Se'], to: ['To', 'तक', 'Tak'],
  vastu: ['Home Vastu summary', 'घर का वास्तु सारांश', 'Ghar ka Vastu summary'],
  score: ['Score {s}/100 · {g}', 'स्कोर {s}/100 · {g}', 'Score {s}/100 · {g}'],
  footer: ['Generated by Tara Bolo on {d}. Astrology and Vastu are traditional guidance, not a substitute for medical, legal or financial advice.', 'तारा बोलो द्वारा {d} को बनाया गया। ज्योतिष और वास्तु पारंपरिक मार्गदर्शन हैं, चिकित्सा, कानूनी या वित्तीय सलाह का विकल्प नहीं।', 'Tara Bolo ne {d} ko banaya. Jyotish aur Vastu traditional guidance hain, medical, legal ya financial advice ka substitute nahi.'],
  page: ['Page {n} of {t}', 'पृष्ठ {n} / {t}', 'Page {n} / {t}'],
};

const ABBR: Record<string, [string, string]> = {
  Sun: ['Su', 'सू'], Moon: ['Mo', 'चं'], Mars: ['Ma', 'मं'], Mercury: ['Me', 'बु'], Jupiter: ['Ju', 'गु'],
  Venus: ['Ve', 'शु'], Saturn: ['Sa', 'श'], Rahu: ['Ra', 'रा'], Ketu: ['Ke', 'के'],
};

/** North Indian chart as an SVG string. `signOf` gives the sign of each planet (D1 or D9). */
function northSvg(lagnaSign: number, planets: { id: string; sign: number; retro: boolean }[], lang: Lang, caption: string, size = 300): string {
  const s = size;
  const centers: [number, number][] = [
    [s / 2, s / 4], [s / 4, s / 9], [s / 9, s / 4], [s / 4, s / 2], [s / 9, (3 * s) / 4], [s / 4, (8 * s) / 9],
    [s / 2, (3 * s) / 4], [(3 * s) / 4, (8 * s) / 9], [(8 * s) / 9, (3 * s) / 4], [(3 * s) / 4, s / 2], [(8 * s) / 9, s / 4], [(3 * s) / 4, s / 9],
  ];
  const hi = lang === 'hi' ? 1 : 0;
  const bySign = new Map<number, string[]>();
  for (const p of planets) bySign.set(p.sign, [...(bySign.get(p.sign) ?? []), ABBR[p.id][hi] + (p.retro ? (hi ? '(व)' : '(R)') : '')]);
  const parts = centers.map(([x, y], i) => {
    const sign = (lagnaSign + i) % 12;
    const small = i % 3 !== 0;
    const ps = bySign.get(sign) ?? [];
    const cols = ps.length > (small ? 2 : 1) ? 2 : 1;
    const rowsN = Math.ceil(ps.length / cols);
    const lh = (small ? 13 : 16) + (hi ? 3 : 0);
    const colW = small ? 24 : 28;
    const txt = ps.map((p, j) => {
      const px = x + (cols === 2 ? ((j % 2) - 0.5) * colW : 0);
      const py = y + (Math.floor(j / cols) - (rowsN - 1) / 2) * lh + 4 + (small ? 4 : 0);
      const lum = /^(Su|Mo|सू|चं)/.test(p);
      return `<text x="${px}" y="${py}" font-size="${small ? 11 : 13}" font-weight="700" text-anchor="middle" fill="${lum ? '#B5542A' : '#2A2350'}">${esc(p)}</text>`;
    }).join('');
    return `<text x="${x}" y="${y - (small ? 16 : 26)}" font-size="10" text-anchor="middle" fill="#8A7FA8">${sign + 1}</text>${txt}`;
  }).join('');
  return `<div class="chart"><svg width="${s}" height="${s}" viewBox="-2 -2 ${s + 4} ${s + 4}" xmlns="http://www.w3.org/2000/svg">
<rect x="0" y="0" width="${s}" height="${s}" fill="#FFF9EE" stroke="#C9973A" stroke-width="2"/>
<line x1="0" y1="0" x2="${s}" y2="${s}" stroke="#C9973A"/><line x1="${s}" y1="0" x2="0" y2="${s}" stroke="#C9973A"/>
<polygon points="${s / 2},0 ${s},${s / 2} ${s / 2},${s} 0,${s / 2}" fill="none" stroke="#C9973A"/>${parts}</svg><div class="cap">${esc(caption)}</div></div>`;
}

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
.page{width:794px;height:1123px;padding:40px 52px 56px;background:#fff;color:#221B3A;font-family:"Noto Sans","Noto Sans Devanagari","Nirmala UI",Mangal,"Segoe UI",Roboto,Arial,sans-serif;font-size:13px;line-height:1.5;position:relative;overflow:hidden}
.brand{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #C9973A;padding-bottom:10px;margin-bottom:16px}
.hdrlogo{height:58px;width:auto;display:block}
.wm{position:absolute;left:50%;top:52%;width:640px;transform:translate(-50%,-50%) rotate(-24deg);opacity:.11;pointer-events:none;z-index:0}
.content{position:relative;z-index:1}
.fb{color:#8A6420}
.brand .sub{color:#8A7FA8;font-size:12px}
h1{font-family:Georgia,"Noto Serif Devanagari",serif;font-size:24px;color:#221B3A;margin-bottom:2px}
h2{font-size:15px;color:#5B3FB0;margin:16px 0 8px;text-transform:none}
.muted{color:#6E6688}
.charts{display:flex;gap:28px;justify-content:center;margin:10px 0 4px}
.chart{text-align:center}.cap{font-weight:700;color:#5B3FB0;margin-top:4px}
table{width:100%;border-collapse:collapse;font-size:12.5px}
th{background:#F4EEFF;color:#5B3FB0;text-align:left;padding:6px 8px;font-weight:700}
td{padding:4px 8px;border-bottom:1px solid #EEE8F7;vertical-align:top}
.kv td:first-child{color:#6E6688;width:42%}
.grid2{display:flex;gap:24px}.grid2>div{flex:1}
.note{background:#FFF9EE;border-left:4px solid #C9973A;padding:10px 14px;border-radius:6px;margin-top:6px}
.note p{margin-bottom:6px}
ul{padding-left:18px}li{margin-bottom:3px}
.sev-high{color:#C0392B;font-weight:700}.sev-medium{color:#C77C12;font-weight:700}.sev-low{color:#6E6688;font-weight:700}
.foot{position:absolute;left:52px;right:52px;bottom:16px;z-index:1;display:flex;justify-content:space-between;align-items:flex-end;color:#9A93B3;font-size:10px;line-height:1.35;border-top:1px solid #EEE8F7;padding-top:6px}
`;

export interface KundliReport { title: string; css: string; pages: string[]; filename: string }

export function buildKundliReport(chart: NatalChart, opts: { name: string; mode: AstroMode; lang: Lang; vastu?: VastuInput | null; now?: Date }): KundliReport {
  const { name, mode, lang } = opts;
  const now = opts.now ?? new Date();
  const loc = LOCALE[lang];
  const w = (k: keyof typeof W) => L(W[k], lang);
  const sn = (i: number) => signName(i, lang, 'vedic');
  const pn = (p: string) => planetName(p as 'Sun', lang);
  const dt = (d: Date) => d.toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' });
  const v = chart.vedic;
  const lagnaSign = v.lagnaSign ?? v.rashi;
  const themes = lang === 'en' ? DASHA_THEMES : DASHA_THEMES_L[lang];
  const nakTraits = (lang === 'en' ? NAKSHATRA_TRAITS : NAKSHATRA_TRAITS_L[lang])[v.nakshatra.index];
  const birth = chart.input;
  const pages: string[] = [];

  const header = brandHeader(w('title'), lang, now);

  // ---- page 1
  const d1 = northSvg(lagnaSign, v.planets.map((p) => ({ id: p.id, sign: p.sign, retro: p.retrograde && p.id !== 'Rahu' && p.id !== 'Ketu' })), lang, w('d1'));
  // Navamsa lagna from the lagna longitude (same rule the engine uses for planets)
  const navLagna = v.lagna !== null ? navamsaSign(v.lagna) : v.planets.find((p) => p.id === 'Moon')!.navamsa;
  const d9 = northSvg(navLagna, v.planets.map((p) => ({ id: p.id, sign: p.navamsa, retro: false })), lang, w('d9'));
  const cd = v.currentDasha;
  const manglik = v.manglik.isManglik ? `${w('yes')} (${v.manglik.strength === 'strong' ? w('strong') : w('mild')})` : w('no');
  const kv: [string, string][] = [
    [w('lagna'), v.lagnaSign !== null ? sn(v.lagnaSign) : w('unknown')],
    [w('rashi'), sn(v.rashi)],
    [w('nak'), `${nakshatraName(v.nakshatra.index, lang)} · ${v.nakshatra.pada}`],
    [w('sunV'), sn(v.sunSign)],
    ...(mode !== 'vedic' ? [[w('sunW'), signName(chart.western.sunSign, lang, 'western')], [w('risingW'), chart.western.risingSign !== null ? signName(chart.western.risingSign, lang, 'western') : w('unknown')]] as [string, string][] : []),
    [w('manglik'), manglik],
    [w('dasha'), cd.maha ? `${pn(cd.maha.lord)} / ${pn(cd.antar?.lord ?? cd.maha.lord)} · ${fmt(w('until'), { d: dt((cd.antar ?? cd.maha).end) })}` : '—'],
  ];
  const lt = signTraits(lagnaSign, lang), mt = signTraits(v.rashi, lang);
  const youVars = { lagna: sn(lagnaSign), lk: lt.keywords, rashi: sn(v.rashi), mk: mt.keywords, ml: mt.light, nak: nakshatraName(v.nakshatra.index, lang), nt: nakTraits };
  const you = fmt(v.lagnaSign !== null ? w('you') : w('youNoTime'), youVars);
  const dashaNote = cd.maha ? fmt(w('dashaNote'), { maha: pn(cd.maha.lord), antar: pn(cd.antar?.lord ?? cd.maha.lord), until: dt((cd.antar ?? cd.maha).end), theme: themes[cd.maha.lord] }) : '';
  pages.push(`${header}
<h1>${esc(name)}</h1>
<div class="muted">${esc(w('date'))}: ${esc(birth.date)} · ${esc(w('time'))}: ${esc(chart.timeKnown ? birth.time : w('unknown'))} · ${esc(w('place'))}: ${esc(birth.placeName ?? `${birth.latitude.toFixed(2)}, ${birth.longitude.toFixed(2)}`)}</div>
<div class="charts">${d1}${d9}</div>
<div class="grid2">
  <div><h2>${esc(w('key'))}</h2><table class="kv">${kv.map(([k, x]) => `<tr><td>${esc(k)}</td><td><b>${esc(x)}</b></td></tr>`).join('')}</table></div>
</div>
<h2>${esc(w('noteTitle'))}</h2>
<div class="note"><p>${esc(you)}</p>${dashaNote ? `<p>${esc(dashaNote)}</p>` : ''}<p class="muted" style="font-size:11.5px">${esc(w('howRead'))}</p></div>`);

  // ---- page 2
  const westBy = new Map(chart.western.planets.map((p) => [p.id, p]));
  const rows = v.planets.map((p) => {
    const wp = westBy.get(p.id);
    return `<tr><td><b>${esc(pn(p.id))}</b>${p.retrograde && p.id !== 'Rahu' && p.id !== 'Ketu' ? ' (R)' : ''}</td><td>${esc(sn(p.sign))}</td><td>${esc(p.degreeText)}</td><td>${esc(`${nakshatraName(p.nakshatra.index, lang)} ${p.nakshatra.pada}`)}</td><td>${p.house ?? '—'}</td>${mode !== 'vedic' ? `<td>${esc(wp ? signName(wp.sign, lang, 'western') : '—')}</td>` : ''}</tr>`;
  }).join('');
  const pc = computePanchang(chart.utc, birth.latitude, birth.longitude, chart.utcOffsetMinutes);
  const pkv: [string, string][] = [
    [w('vara'), varaName(weekdayOf(pc.vara.english), lang)],
    [w('tithi'), `${pakshaName(pc.tithi.paksha, lang)} ${tithiName(pc.tithi.index, lang)}`],
    [w('nak'), `${nakshatraName(pc.nakshatra.index - 1, lang)} ${pc.nakshatra.pada}`],
    [w('yoga'), yogaName(pc.yoga.index, pc.yoga.name, lang)],
    [w('karana'), karanaName(pc.karana.name, lang)],
  ];
  const mahas = v.dashas.filter((d) => d.end > new Date(now.getTime() - 20 * 365.25 * 86400000)).slice(0, 6);
  const g = buildGuidance(chart, mode, now, lang);
  const gh = GUIDANCE_HEADINGS[lang];
  pages.push(`${header}
<h2 style="margin-top:0">${esc(w('planets'))}</h2>
<table><tr><th>${esc(w('pl'))}</th><th>${esc(w('sign'))}</th><th>${esc(w('deg'))}</th><th>${esc(w('nak'))}</th><th>${esc(w('house'))}</th>${mode !== 'vedic' ? `<th>${esc(w('west'))}</th>` : ''}</tr>${rows}</table>
<div class="grid2">
  <div><h2>${esc(w('panchang'))}</h2><table class="kv">${pkv.map(([k, x]) => `<tr><td>${esc(k)}</td><td>${esc(x)}</td></tr>`).join('')}</table></div>
  <div><h2>${esc(w('dashas'))}</h2><table><tr><th>${esc(w('pl'))}</th><th>${esc(w('from'))}</th><th>${esc(w('to'))}</th></tr>
  ${mahas.map((d) => `<tr${cd.maha?.lord === d.lord && d.start <= now && d.end > now ? ' style="background:#FFF4DA;font-weight:700"' : ''}><td>${esc(pn(d.lord))}</td><td>${esc(dt(d.start))}</td><td>${esc(dt(d.end))}</td></tr>`).join('')}</table></div>
</div>
<h2>${esc(gh.title)}</h2>
<div class="note" style="font-size:12px;line-height:1.42"><b>${esc(gh.ahead)}</b><ul>${g.ahead.slice(0, 3).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<b>${esc(gh.now)}</b><ul>${g.now.slice(0, 2).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<b>${esc(gh.steps)}</b><ol style="padding-left:18px">${g.steps.slice(0, 3).map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>`);

  // ---- page 3: Vastu (optional)
  if (opts.vastu && (opts.vastu.rooms.length || opts.vastu.cuts.length)) {
    const r = analyzeVastu(opts.vastu, lang);
    pages.push(`${header}
<h2 style="margin-top:0">${esc(w('vastu'))}</h2>
<div class="note"><b style="font-size:18px">${esc(fmt(w('score'), { s: r.score, g: r.gradeLabel }))}</b>
<div class="muted">${esc(opts.vastu.rooms.map((x) => `${roomName(x.type, lang)}: ${x.zone}`).join(' · '))}</div></div>
${r.doshas.slice(0, 6).map((d) => `<h2 style="font-size:13.5px;margin:12px 0 4px">${esc(d.title)} <span class="sev-${d.severity}">· ${esc(severityLabel(d.severity, lang))}</span></h2>
<div class="muted">${esc(d.why)}</div><ul>${d.fixes.slice(0, 3).map((f) => `<li>${esc(f)}</li>`).join('')}</ul>`).join('')}
<p class="muted" style="margin-top:10px">${esc(r.notes[r.notes.length - 1])}</p>`);
  }

  const safeName = name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'kundli';
  return finishReport(pages, lang, now, `${w('title')} · ${name}`, `TaraBolo-Kundli-${safeName}.pdf`);
}

// ---------- shared branding: logo header, watermark and footer on every page ----------
const TAG: Tr = ['Sitaron Ki Suno, Apni Raah Chuno', 'सितारों की सुनो, अपनी राह चुनो', 'Sitaron Ki Suno, Apni Raah Chuno'];
function brandHeader(docTitle: string, lang: Lang, now: Date): string {
  const d = now.toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'short', year: 'numeric' });
  return `<div class="brand"><img class="hdrlogo" src="${LOGO_DATA_URI}" alt="Tara Bolo"/><div class="sub" style="text-align:right">${esc(docTitle)}<br/>${esc(d)}</div></div>`;
}
/** Wraps pages with the watermark and branded footer. Use for every document that leaves the app. */
export function finishReport(pages: string[], lang: Lang, now: Date, title: string, filename: string): KundliReport {
  const d = now.toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'short', year: 'numeric' });
  const total = pages.length;
  const footer = (n: number) => `<div class="foot"><span><b class="fb">Tara Bolo</b> · ${esc(L(TAG, lang))}<br/>${esc(fmt(L(W.footer, lang), { d }))}</span><span>${esc(fmt(L(W.page, lang), { n, t: total }))}</span></div>`;
  return {
    title, css: CSS, filename,
    pages: pages.map((p, i) => `<div class="page"><img class="wm" src="${LOGO_DATA_URI}" alt=""/><div class="content">${p}</div>${footer(i + 1)}</div>`),
  };
}

/** One HTML document with page breaks (for native printing). */
export function reportHtml(r: KundliReport): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(r.title)}</title><style>${r.css}
@page{size:A4;margin:0}.page{page-break-after:always}body{margin:0}</style></head><body>${r.pages.join('')}</body></html>`;
}

// ---------- Vastu report ----------
const VW: Record<string, Tr> = {
  title: ['Vastu report', 'वास्तु रिपोर्ट', 'Vastu report'],
  home: ['Your home by direction', 'दिशा अनुसार आपका घर', 'Disha ke hisaab se aapka ghar'],
  doshas: ['Doshas and remedies', 'दोष और उपाय', 'Dosh aur upay'],
  good: ['What is already right', 'जो पहले से सही है', 'Jo pehle se sahi hai'],
  none: ['No doshas found in what was entered.', 'दिए गए विवरण में कोई दोष नहीं मिला।', 'Diye gaye details mein koi dosh nahi mila.'],
  score: ['Vastu score {s}/100 · {g}', 'वास्तु स्कोर {s}/100 · {g}', 'Vastu score {s}/100 · {g}'],
};
export function buildVastuReport(input: VastuInput, opts: { lang: Lang; name?: string; now?: Date }): KundliReport {
  const { lang } = opts;
  const now = opts.now ?? new Date();
  const v = (k: string) => L(VW[k], lang);
  const r = analyzeVastu(input, lang);
  const header = brandHeader(v('title'), lang, now);
  const order: VZone[] = ['NW', 'N', 'NE', 'W', 'C', 'E', 'SW', 'S', 'SE'];
  const col = { ideal: '#E3F5E6', ok: '#E6F6F3', neutral: '#F4F2F8', avoid: '#FFF0DC', severe: '#FDE3E1' } as const;
  const grid = `<table style="table-layout:fixed;width:100%;border:1px solid #DDD3EE">${[0, 1, 2].map((row) => `<tr>${order.slice(row * 3, row * 3 + 3).map((z) => {
    const zz = r.zones[z];
    return `<td style="height:78px;border:1px solid #DDD3EE;text-align:center;vertical-align:middle;background:${zz.worst ? col[zz.worst] : '#fff'}"><b style="color:#5B3FB0">${esc(zoneName(z, lang).split(' (')[0])}</b><br/><span style="font-size:11.5px">${esc(zz.rooms.map((x) => roomName(x, lang)).join(', '))}</span></td>`;
  }).join('')}</tr>`).join('')}</table>`;
  const dosh = (d: (typeof r.doshas)[number]) => `<div style="margin:10px 0 4px"><b>${esc(d.title)}</b> <span class="sev-${d.severity}">· ${esc(severityLabel(d.severity, lang))}</span></div>
<div class="muted">${esc(d.why)}</div><ul>${d.fixes.slice(0, 4).map((f) => `<li>${esc(f)}</li>`).join('')}</ul>`;
  const pages: string[] = [];
  pages.push(`${header}
<div class="note"><b style="font-size:20px">${esc(fmt(v('score'), { s: r.score, g: r.gradeLabel }))}</b></div>
<h2>${esc(v('home'))}</h2>${grid}
<h2>${esc(v('doshas'))}</h2>${r.doshas.length ? r.doshas.slice(0, 2).map(dosh).join('') : `<p>${esc(v('none'))}</p>`}`);
  const rest = r.doshas.slice(2);
  for (let i = 0; i < rest.length || (i === 0 && (r.strengths.length || true)); i += 4) {
    const chunk = rest.slice(i, i + 4);
    const last = i + 4 >= rest.length;
    pages.push(`${header}${chunk.map(dosh).join('')}${last ? `${r.strengths.length ? `<h2>${esc(v('good'))}</h2><ul>${r.strengths.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<p class="muted" style="margin-top:10px">${esc(r.notes.join(' '))}</p>` : ''}`);
    if (last) break;
  }
  return finishReport(pages, lang, now, v('title'), 'TaraBolo-Vastu-Report.pdf');
}

// ---------- Compatibility report ----------
const MW: Record<string, Tr> = {
  title: ['Compatibility report', 'कुंडली मिलान रिपोर्ट', 'Compatibility report'],
  side: ['Side by side', 'आमने-सामने तुलना', 'Side by side'],
  koota: ['Koota by koota', 'हर कूट का विवरण', 'Har koota ka detail'],
  strong: ['What is strong', 'क्या मज़बूत है', 'Kya strong hai'],
  mind: ['What to keep in mind', 'किन बातों का ध्यान रखें', 'Kin baaton ka dhyaan rakhein'],
  help: ['What can help', 'क्या मदद कर सकता है', 'Kya madad kar sakta hai'],
  best: ['What would be best', 'सबसे अच्छा क्या रहेगा', 'Sabse accha kya rahega'],
  manglik: ['Manglik (Mangal dosha)', 'मांगलिक (मंगल दोष)', 'Manglik (Mangal dosh)'],
};
export function buildMatchPdf(rep: MatchReport, nameA: string, nameB: string, opts: { lang: Lang; now?: Date }): KundliReport {
  const { lang } = opts;
  const now = opts.now ?? new Date();
  const m = (k: string) => L(MW[k], lang);
  const header = brandHeader(m('title'), lang, now);
  const A = nameA.split(' ')[0], B = nameB.split(' ')[0];
  const p1 = `${header}
<h1>${esc(A)} × ${esc(B)}</h1>
<div class="note"><b style="font-size:19px">${esc(rep.headline)}</b> <span style="float:right;font-size:22px;color:#8A6420"><b>${rep.total}</b>/36</span><p style="margin-top:6px">${esc(rep.summary)}</p></div>
<h2>${esc(m('side'))}</h2>
<table><tr><th></th><th>${esc(A)}</th><th>${esc(B)}</th></tr>${rep.comparison.map((r) => `<tr><td class="muted">${esc(r.label)}</td><td>${esc(r.a)}</td><td>${esc(r.b)}</td></tr>`).join('')}</table>
<h2>${esc(m('koota'))}</h2>
<table>${rep.kootas.map((k) => `<tr><td style="width:30%"><b>${esc(k.label)}</b><br/><span class="muted" style="font-size:11px">${esc(k.meaning)}</span></td><td style="width:9%;text-align:center"><b class="${k.level === 'care' ? 'sev-medium' : ''}">${k.score}/${k.max}</b></td><td style="font-size:12px">${esc(k.text)}</td></tr>`).join('')}</table>`;
  const list = (title: string, items: string[], mark = '') => (items.length ? `<h2>${esc(title)}</h2><ul>${items.map((x) => `<li>${mark}${esc(x)}</li>`).join('')}</ul>` : '');
  const p2 = `${header}
${list(m('strong'), rep.strengths, '✓ ')}
${list(m('mind'), rep.keepInMind)}
${list(m('help'), rep.canHelp)}
<h2>${esc(m('manglik'))}</h2><p>${esc(rep.manglik.text)}</p>${rep.manglik.help.length ? `<ul>${rep.manglik.help.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
<h2>${esc(m('best'))}</h2><div class="note"><ol style="padding-left:18px">${rep.best.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>
<p class="muted" style="margin-top:10px">${esc(rep.note)}</p>`;
  const safe = `${A}-${B}`.replace(/[^\p{L}\p{N}]+/gu, '-');
  return finishReport([p1, p2], lang, now, `${m('title')} · ${A} × ${B}`, `TaraBolo-Match-${safe}.pdf`);
}
