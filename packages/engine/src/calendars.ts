// World calendars: today's date in each calendar the user picks, plus festivals and observances that fall today.
// Hindu lunisolar (Amanta / Purnimanta, Vikram Samvat) and Indian solar calendars (Tamil, Bengali, Malayalam, Nepali)
// are computed astronomically (Lahiri ayanamsa, tithi at local sunrise). The others use the platform's Intl calendars.
import * as Astronomy from 'astronomy-engine';
import type { Lang } from './i18n';
import { LOCALE } from './i18n';
import { computePanchang } from './panchang';
import { ayanamsa, tropicalLongitude } from './positions';

type Tr = [string, string, string];
const L = (t: Tr, lang: Lang) => t[lang === 'en' ? 0 : lang === 'hi' ? 1 : 2];
const T2 = (en: string, hi: string): Tr => [en, hi, en];

export type CalendarId =
  | 'gregorian' | 'hindu-amanta' | 'hindu-purnimanta' | 'indian-national' | 'tamil' | 'bengali' | 'malayalam' | 'nepali'
  | 'islamic' | 'hebrew' | 'chinese' | 'persian' | 'ethiopic' | 'coptic' | 'buddhist' | 'japanese' | 'roc' | 'korean';

export interface CalendarInfo { id: CalendarId; name: Tr; region: Tr; group: 'india' | 'world' }
export const CALENDARS: CalendarInfo[] = [
  { id: 'gregorian', name: T2('Gregorian', 'ग्रेगोरियन (अंग्रेज़ी)'), region: T2('Worldwide civil calendar', 'विश्व का नागरिक कैलेंडर'), group: 'world' },
  { id: 'hindu-purnimanta', name: T2('Hindu · Vikram Samvat (Purnimanta)', 'हिंदू · विक्रम संवत (पूर्णिमांत)'), region: T2('North India', 'उत्तर भारत'), group: 'india' },
  { id: 'hindu-amanta', name: T2('Hindu · Vikram Samvat (Amanta)', 'हिंदू · विक्रम संवत (अमांत)'), region: T2('Maharashtra, Gujarat, South India', 'महाराष्ट्र, गुजरात, दक्षिण भारत'), group: 'india' },
  { id: 'indian-national', name: T2('Indian National (Shaka)', 'भारतीय राष्ट्रीय (शक)'), region: T2('Government of India', 'भारत सरकार'), group: 'india' },
  { id: 'tamil', name: T2('Tamil (solar)', 'तमिल (सौर)'), region: T2('Tamil Nadu', 'तमिलनाडु'), group: 'india' },
  { id: 'bengali', name: T2('Bengali (Bangabda)', 'बंगाली (बंगाब्द)'), region: T2('West Bengal, traditional', 'पश्चिम बंगाल, पारंपरिक'), group: 'india' },
  { id: 'malayalam', name: T2('Malayalam (Kollam era)', 'मलयालम (कोल्लम संवत)'), region: T2('Kerala', 'केरल'), group: 'india' },
  { id: 'nepali', name: T2('Nepali (Bikram Sambat)', 'नेपाली (विक्रम संवत)'), region: T2('Nepal', 'नेपाल'), group: 'india' },
  { id: 'islamic', name: T2('Islamic (Hijri)', 'इस्लामी (हिजरी)'), region: T2('Umm al-Qura; local moon sighting may differ by a day', 'उम्म अल-क़ुरा; चाँद दिखने पर एक दिन का अंतर संभव'), group: 'world' },
  { id: 'hebrew', name: T2('Hebrew (Jewish)', 'हिब्रू (यहूदी)'), region: T2('Jewish calendar', 'यहूदी कैलेंडर'), group: 'world' },
  { id: 'chinese', name: T2('Chinese lunar', 'चीनी चंद्र'), region: T2('China and the Chinese diaspora', 'चीन और चीनी समुदाय'), group: 'world' },
  { id: 'korean', name: T2('Korean lunar (Dangi)', 'कोरियाई चंद्र (दांगी)'), region: T2('Korea', 'कोरिया'), group: 'world' },
  { id: 'persian', name: T2('Persian (Solar Hijri)', 'फ़ारसी (सौर हिजरी)'), region: T2('Iran, Afghanistan', 'ईरान, अफ़गानिस्तान'), group: 'world' },
  { id: 'ethiopic', name: T2('Ethiopian', 'इथियोपियाई'), region: T2('Ethiopia', 'इथियोपिया'), group: 'world' },
  { id: 'coptic', name: T2('Coptic', 'कॉप्टिक'), region: T2('Coptic Orthodox Church', 'कॉप्टिक चर्च'), group: 'world' },
  { id: 'buddhist', name: T2('Buddhist (Thai solar)', 'बौद्ध (थाई सौर)'), region: T2('Thailand', 'थाईलैंड'), group: 'world' },
  { id: 'japanese', name: T2('Japanese imperial era', 'जापानी शाही युग'), region: T2('Japan', 'जापान'), group: 'world' },
  { id: 'roc', name: T2('Minguo (ROC)', 'मिंगुओ (ROC)'), region: T2('Taiwan', 'ताइवान'), group: 'world' },
];
export const calendarName = (id: CalendarId, lang: Lang) => L(CALENDARS.find((c) => c.id === id)!.name, lang);

const LUNAR_MONTHS: Tr[] = [
  ['Chaitra', 'चैत्र', 'Chaitra'], ['Vaishakha', 'वैशाख', 'Vaishakh'], ['Jyeshtha', 'ज्येष्ठ', 'Jyeshtha'], ['Ashadha', 'आषाढ़', 'Ashadh'],
  ['Shravana', 'श्रावण', 'Shravan'], ['Bhadrapada', 'भाद्रपद', 'Bhadrapad'], ['Ashvin', 'आश्विन', 'Ashwin'], ['Kartika', 'कार्तिक', 'Kartik'],
  ['Margashirsha', 'मार्गशीर्ष', 'Margshirsh'], ['Pausha', 'पौष', 'Paush'], ['Magha', 'माघ', 'Magh'], ['Phalguna', 'फाल्गुन', 'Phalgun'],
];
const TITHI_SHORT: Tr[] = [
  ['Pratipada', 'प्रतिपदा', 'Pratipada'], ['Dwitiya', 'द्वितीया', 'Dwitiya'], ['Tritiya', 'तृतीया', 'Tritiya'], ['Chaturthi', 'चतुर्थी', 'Chaturthi'],
  ['Panchami', 'पंचमी', 'Panchami'], ['Shashthi', 'षष्ठी', 'Shashthi'], ['Saptami', 'सप्तमी', 'Saptami'], ['Ashtami', 'अष्टमी', 'Ashtami'],
  ['Navami', 'नवमी', 'Navami'], ['Dashami', 'दशमी', 'Dashami'], ['Ekadashi', 'एकादशी', 'Ekadashi'], ['Dwadashi', 'द्वादशी', 'Dwadashi'],
  ['Trayodashi', 'त्रयोदशी', 'Trayodashi'], ['Chaturdashi', 'चतुर्दशी', 'Chaturdashi'], ['Purnima', 'पूर्णिमा', 'Purnima'],
];
const AMAVASYA: Tr = ['Amavasya', 'अमावस्या', 'Amavasya'];
const PAKSHA: Record<'Shukla' | 'Krishna', Tr> = { Shukla: ['Shukla', 'शुक्ल', 'Shukla'], Krishna: ['Krishna', 'कृष्ण', 'Krishna'] };
const ADHIK: Tr = ['Adhik', 'अधिक', 'Adhik'];
const TAMIL_MONTHS: Tr[] = ['Chithirai', 'Vaikasi', 'Aani', 'Aadi', 'Avani', 'Purattasi', 'Aippasi', 'Karthigai', 'Margazhi', 'Thai', 'Maasi', 'Panguni']
  .map((m, i) => [m, ['चित्तिरै', 'वैकासी', 'आनी', 'आडी', 'आवणी', 'पुरट्टासी', 'ऐप्पसी', 'कार्तिगै', 'मार्गऴि', 'तै', 'मासी', 'पंगुनी'][i], m] as Tr);
const BENGALI_MONTHS: Tr[] = ['Boishakh', 'Joishtho', 'Asharh', 'Srabon', 'Bhadro', 'Ashwin', 'Kartik', 'Ogrohayon', 'Poush', 'Magh', 'Falgun', 'Choitro']
  .map((m, i) => [m, ['बैशाख', 'ज्येष्ठ', 'आषाढ़', 'श्रावण', 'भाद्र', 'आश्विन', 'कार्तिक', 'अग्रहायण', 'पौष', 'माघ', 'फाल्गुन', 'चैत्र'][i], m] as Tr);
const MALAYALAM_MONTHS: Tr[] = ['Medam', 'Edavam', 'Mithunam', 'Karkidakam', 'Chingam', 'Kanni', 'Thulam', 'Vrischikam', 'Dhanu', 'Makaram', 'Kumbham', 'Meenam']
  .map((m, i) => [m, ['मेडम', 'इडवम', 'मिथुनम', 'कर्किडकम', 'चिंगम', 'कन्नी', 'तुलाम', 'वृश्चिकम', 'धनु', 'मकरम', 'कुंभम', 'मीनम'][i], m] as Tr);
const NEPALI_MONTHS: Tr[] = ['Baishakh', 'Jestha', 'Asar', 'Shrawan', 'Bhadra', 'Ashwin', 'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra']
  .map((m, i) => [m, ['वैशाख', 'जेठ', 'असार', 'साउन', 'भदौ', 'असोज', 'कात्तिक', 'मंसिर', 'पुस', 'माघ', 'फागुन', 'चैत'][i], m] as Tr);

const DAY_MS = 86400000;
const siderealSun = (d: Date) => (((tropicalLongitude('Sun', d) - ayanamsa(d)) % 360) + 360) % 360;
const sunSign = (d: Date) => Math.floor(siderealSun(d) / 30);
/** UTC instant of local clock time hh:mm on the local civil date of `d`. */
function localAt(d: Date, offsetMin: number, hh: number, mm = 0): Date {
  const local = new Date(d.getTime() + offsetMin * 60000);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), hh, mm) - offsetMin * 60000);
}
const localParts = (d: Date, offsetMin: number) => {
  const l = new Date(d.getTime() + offsetMin * 60000);
  return { y: l.getUTCFullYear(), m: l.getUTCMonth() + 1, day: l.getUTCDate() };
};

// ---------- Hindu lunisolar ----------
export interface HinduLunar {
  amantaMonth: number; // 0 = Chaitra
  purnimantaMonth: number;
  adhik: boolean;
  paksha: 'Shukla' | 'Krishna';
  tithi: number; // 1..30 at local sunrise
  vikramYear: number; // for the amanta month
  vikramYearPurnimanta: number;
}
export function hinduLunar(at: Date, lat: number, lon: number, offsetMin: number): HinduLunar {
  const p = computePanchang(at, lat, lon, offsetMin);
  const ref = p.sunrise ?? localAt(at, offsetMin, 6);
  const prevNew = Astronomy.SearchMoonPhase(0, Astronomy.MakeTime(new Date(ref.getTime() - 32 * DAY_MS)), 40);
  // walk forward to the last new moon before `ref`
  let nm = prevNew!.date;
  for (;;) {
    const nx = Astronomy.SearchMoonPhase(0, Astronomy.MakeTime(new Date(nm.getTime() + DAY_MS)), 35)!.date;
    if (nx > ref) break;
    nm = nx;
  }
  const nextNm = Astronomy.SearchMoonPhase(0, Astronomy.MakeTime(new Date(nm.getTime() + DAY_MS)), 35)!.date;
  const s1 = sunSign(nm), s2 = sunSign(nextNm);
  const amantaMonth = (s1 + 1) % 12;
  const adhik = s1 === s2;
  const tithi = p.tithi.index;
  const paksha = p.tithi.paksha;
  const purnimantaMonth = paksha === 'Krishna' ? (amantaMonth + 1) % 12 : amantaMonth;
  const { y, m } = localParts(at, offsetMin);
  const vs = (month: number) => (month <= 8 ? y + 57 : month === 9 ? (m >= 10 ? y + 57 : y + 56) : y + 56);
  // Purnimanta: the year turns at Chaitra Shukla Pratipada too, so Chaitra Krishna still belongs to the old year.
  const vsP = purnimantaMonth === 0 && paksha === 'Krishna' ? vs(11) : vs(purnimantaMonth);
  return { amantaMonth, purnimantaMonth, adhik, paksha, tithi, vikramYear: vs(amantaMonth), vikramYearPurnimanta: vsP };
}
/** Tithi 1..30 at an instant (Moon–Sun elongation / 12°). */
export function tithiAt(d: Date): number {
  const e = (((tropicalLongitude('Moon', d) - tropicalLongitude('Sun', d)) % 360) + 360) % 360;
  return Math.floor(e / 12) + 1;
}
/** The instant of a kaal (part of the day) on the local civil date of `at`. */
function kaalTime(kaal: Kaal, at: Date, lat: number, lon: number, offsetMin: number): Date {
  const p = computePanchang(at, lat, lon, offsetMin);
  const rise = p.sunrise ?? localAt(at, offsetMin, 6), set = p.sunset ?? localAt(at, offsetMin, 18);
  const day = set.getTime() - rise.getTime();
  switch (kaal) {
    case 'madhyahna': return new Date(rise.getTime() + day / 2);
    case 'aparahna': return new Date(rise.getTime() + day * 0.66);
    case 'pradosh': return new Date(set.getTime() + 72 * 60000);
    case 'nishita': return new Date(set.getTime() + (DAY_MS - day) / 2);
    default: return rise;
  }
}
const tithiLabel = (tithi: number, lang: Lang) => (tithi === 30 ? L(AMAVASYA, lang) : L(TITHI_SHORT[(tithi - 1) % 15], lang));

// ---------- Indian solar ----------
export interface SolarDate { sign: number; day: number; sankrantiToday: boolean }
/** Solar month = sidereal Sun sign at local sunset (Tamil-style rule); day counted from the sankranti day. */
export function solarDate(at: Date, offsetMin: number): SolarDate {
  const ev = (d: Date) => sunSign(localAt(d, offsetMin, 18));
  const sign = ev(at);
  let day = 1;
  for (let k = 1; k < 33; k++) {
    if (ev(new Date(at.getTime() - k * DAY_MS)) !== sign) break;
    day++;
  }
  return { sign, day, sankrantiToday: day === 1 };
}

// ---------- festivals ----------
type Fest = { name: Tr };
type Kaal = 'sunrise' | 'madhyahna' | 'aparahna' | 'pradosh' | 'nishita';
const HINDU_FEST: { m: number; t: number; name: Tr; kaal?: Kaal }[] = [
  { m: 0, t: 1, name: T2('Chaitra Navratri begins · Gudi Padwa · Ugadi', 'चैत्र नवरात्रि आरंभ · गुड़ी पड़वा · उगादी') },
  { m: 0, t: 9, name: T2('Ram Navami', 'राम नवमी'), kaal: 'madhyahna' },
  { m: 0, t: 15, name: T2('Hanuman Jayanti', 'हनुमान जयंती') },
  { m: 1, t: 3, name: T2('Akshaya Tritiya', 'अक्षय तृतीया') },
  { m: 1, t: 15, name: T2('Buddha Purnima', 'बुद्ध पूर्णिमा') },
  { m: 3, t: 15, name: T2('Guru Purnima', 'गुरु पूर्णिमा') },
  { m: 4, t: 15, name: T2('Raksha Bandhan', 'रक्षा बंधन') },
  { m: 4, t: 23, name: T2('Krishna Janmashtami', 'कृष्ण जन्माष्टमी'), kaal: 'nishita' },
  { m: 5, t: 4, name: T2('Ganesh Chaturthi', 'गणेश चतुर्थी'), kaal: 'madhyahna' },
  { m: 6, t: 1, name: T2('Sharad Navratri begins', 'शारदीय नवरात्रि आरंभ') },
  { m: 6, t: 10, name: T2('Dussehra (Vijayadashami)', 'दशहरा (विजयादशमी)'), kaal: 'aparahna' },
  { m: 6, t: 19, name: T2('Karva Chauth', 'करवा चौथ'), kaal: 'pradosh' },
  { m: 6, t: 28, name: T2('Dhanteras', 'धनतेरस'), kaal: 'pradosh' },
  { m: 6, t: 30, name: T2('Diwali (Lakshmi Puja)', 'दीपावली (लक्ष्मी पूजा)'), kaal: 'pradosh' },
  { m: 7, t: 1, name: T2('Govardhan Puja', 'गोवर्धन पूजा') },
  { m: 7, t: 2, name: T2('Bhai Dooj', 'भाई दूज') },
  { m: 7, t: 6, name: T2('Chhath Puja', 'छठ पूजा') },
  { m: 10, t: 5, name: T2('Vasant Panchami', 'वसंत पंचमी') },
  { m: 10, t: 29, name: T2('Maha Shivaratri', 'महाशिवरात्रि'), kaal: 'nishita' },
  { m: 11, t: 15, name: T2('Holika Dahan', 'होलिका दहन') },
];
const ISLAMIC_FEST: { m: number; d: number; name: Tr }[] = [
  { m: 1, d: 1, name: T2('Islamic New Year', 'इस्लामी नव वर्ष') }, { m: 1, d: 10, name: T2('Ashura', 'आशूरा') },
  { m: 3, d: 12, name: T2('Mawlid an-Nabi', 'मिलाद-उन-नबी') }, { m: 7, d: 27, name: T2('Isra and Mi\'raj', 'शब-ए-मेराज') },
  { m: 8, d: 15, name: T2('Shab-e-Barat', 'शब-ए-बारात') }, { m: 9, d: 1, name: T2('Ramadan begins', 'रमज़ान आरंभ') },
  { m: 9, d: 27, name: T2('Laylat al-Qadr (traditional)', 'शब-ए-क़द्र (पारंपरिक)') }, { m: 10, d: 1, name: T2('Eid al-Fitr', 'ईद-उल-फ़ित्र') },
  { m: 12, d: 9, name: T2('Day of Arafah', 'अरफ़ा का दिन') }, { m: 12, d: 10, name: T2('Eid al-Adha', 'ईद-उल-अज़हा (बकरीद)') },
];
const HEBREW_FEST: { m: string[]; d: number; name: Tr }[] = [
  { m: ['Tishri'], d: 1, name: T2('Rosh Hashanah', 'रोश हशाना') }, { m: ['Tishri'], d: 10, name: T2('Yom Kippur', 'योम किप्पुर') },
  { m: ['Tishri'], d: 15, name: T2('Sukkot begins', 'सुक्कोत आरंभ') }, { m: ['Kislev'], d: 25, name: T2('Hanukkah begins', 'हनुक्का आरंभ') },
  { m: ['Shevat'], d: 15, name: T2('Tu BiShvat', 'तू बिश्वत') }, { m: ['Adar', 'Adar II'], d: 14, name: T2('Purim', 'पूरिम') },
  { m: ['Nisan'], d: 15, name: T2('Passover (Pesach) begins', 'पासओवर (पेसाख) आरंभ') }, { m: ['Sivan'], d: 6, name: T2('Shavuot', 'शावुओत') },
  { m: ['Av'], d: 9, name: T2('Tisha B\'Av', 'तिशा ब\'अव') },
];
const CHINESE_FEST: { m: number; d: number; name: Tr }[] = [
  { m: 1, d: 1, name: T2('Lunar New Year (Spring Festival)', 'चंद्र नव वर्ष (वसंत उत्सव)') }, { m: 1, d: 15, name: T2('Lantern Festival', 'लालटेन उत्सव') },
  { m: 5, d: 5, name: T2('Dragon Boat Festival', 'ड्रैगन बोट उत्सव') }, { m: 7, d: 7, name: T2('Qixi Festival', 'चीशी उत्सव') },
  { m: 8, d: 15, name: T2('Mid-Autumn Festival', 'मध्य-शरद उत्सव') }, { m: 9, d: 9, name: T2('Double Ninth Festival', 'दोहरा नौवाँ उत्सव') },
];
const KOREAN_FEST = [{ m: 1, d: 1, name: T2('Seollal (Korean New Year)', 'सोल्लाल (कोरियाई नव वर्ष)') }, { m: 8, d: 15, name: T2('Chuseok', 'चुसोक') }];
const PERSIAN_FEST = [{ m: 1, d: 1, name: T2('Nowruz (Persian New Year)', 'नौरोज़ (पारसी नव वर्ष)') }, { m: 1, d: 13, name: T2('Sizdah Bedar', 'सीज़दह बेदर') }, { m: 9, d: 30, name: T2('Yalda Night', 'याल्दा रात') }];
const ETHIOPIC_FEST = [{ m: 1, d: 1, name: T2('Enkutatash (Ethiopian New Year)', 'एंकुताताश (इथियोपियाई नव वर्ष)') }, { m: 1, d: 17, name: T2('Meskel', 'मेस्केल') }, { m: 5, d: 11, name: T2('Timkat (Epiphany)', 'टिमकत') }];
const COPTIC_FEST = [{ m: 1, d: 1, name: T2('Nayrouz (Coptic New Year)', 'नैरूज़ (कॉप्टिक नव वर्ष)') }];
const GREG_FEST = [
  { m: 1, d: 1, name: T2('New Year\'s Day', 'नव वर्ष') }, { m: 12, d: 25, name: T2('Christmas', 'क्रिसमस') }, { m: 12, d: 24, name: T2('Christmas Eve', 'क्रिसमस की पूर्व संध्या') },
];
const SOLAR_FEST: Record<string, { sign: number; name: Tr }[]> = {
  tamil: [{ sign: 0, name: T2('Puthandu (Tamil New Year)', 'पुथांडु (तमिल नव वर्ष)') }, { sign: 9, name: T2('Thai Pongal', 'थाई पोंगल') }],
  bengali: [{ sign: 0, name: T2('Pohela Boishakh (Bengali New Year)', 'पोहेला बोइशाख (बंगाली नव वर्ष)') }],
  malayalam: [{ sign: 0, name: T2('Vishu', 'विशु') }, { sign: 4, name: T2('Malayalam New Year (Chingam 1)', 'मलयालम नव वर्ष (चिंगम 1)') }],
  nepali: [{ sign: 0, name: T2('Nepali New Year', 'नेपाली नव वर्ष') }],
};
const SANKRANTI_NAMES: Tr[] = [
  T2('Mesha Sankranti', 'मेष संक्रांति'), T2('Vrishabha Sankranti', 'वृषभ संक्रांति'), T2('Mithuna Sankranti', 'मिथुन संक्रांति'), T2('Karka Sankranti', 'कर्क संक्रांति'),
  T2('Simha Sankranti', 'सिंह संक्रांति'), T2('Kanya Sankranti', 'कन्या संक्रांति'), T2('Tula Sankranti', 'तुला संक्रांति'), T2('Vrishchika Sankranti', 'वृश्चिक संक्रांति'),
  T2('Dhanu Sankranti', 'धनु संक्रांति'), T2('Makar Sankranti · Pongal · Lohri season', 'मकर संक्रांति · पोंगल · लोहड़ी'), T2('Kumbha Sankranti', 'कुंभ संक्रांति'), T2('Meena Sankranti', 'मीन संक्रांति'),
];

/** Gregorian Easter Sunday (anonymous Gregorian algorithm). */
export function easterSunday(year: number): { m: number; d: number } {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return { m: month, d: day };
}

// ---------- Intl helpers ----------
const INTL_ID: Partial<Record<CalendarId, string>> = {
  islamic: 'islamic-umalqura', hebrew: 'hebrew', chinese: 'chinese', korean: 'dangi', persian: 'persian', ethiopic: 'ethiopic',
  coptic: 'coptic', buddhist: 'buddhist', japanese: 'japanese', roc: 'roc', 'indian-national': 'indian', gregorian: 'gregory',
};
/** Whether this device can format the calendar. */
export function intlSupports(id: CalendarId): boolean {
  const ca = INTL_ID[id];
  if (!ca) return true;
  try { return new Intl.DateTimeFormat(`en-u-ca-${ca}`).resolvedOptions().calendar === ca; } catch { return false; }
}
function intlParts(ca: string, at: Date, tz: string | undefined) {
  const parts = new Intl.DateTimeFormat(`en-u-ca-${ca}`, { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: tz }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return { day: Number(get('day')), month: get('month'), year: get('year') || get('relatedYear') };
}
const ANIMALS: Tr[] = [
  T2('Rat', 'चूहा'), T2('Ox', 'बैल'), T2('Tiger', 'बाघ'), T2('Rabbit', 'खरगोश'), T2('Dragon', 'ड्रैगन'), T2('Snake', 'साँप'),
  T2('Horse', 'घोड़ा'), T2('Goat', 'बकरी'), T2('Monkey', 'बंदर'), T2('Rooster', 'मुर्गा'), T2('Dog', 'कुत्ता'), T2('Pig', 'सूअर'),
];

export interface CalendarDay { id: CalendarId; name: string; date: string; detail?: string; festivals: string[]; supported: boolean }
export interface CalendarPlace { latitude: number; longitude: number; utcOffsetMinutes: number; timeZone?: string }

const W = {
  paksha: ['{p} Paksha', '{p} पक्ष', '{p} Paksha'] as Tr,
  vs: ['Vikram Samvat {y}', 'विक्रम संवत {y}', 'Vikram Samvat {y}'] as Tr,
  month: ['{m} month', '{m} मास', '{m} maas'] as Tr,
  ekadashi: T2('Ekadashi fast', 'एकादशी व्रत'), purnima: T2('Purnima (full moon)', 'पूर्णिमा'), amavasya: T2('Amavasya (new moon)', 'अमावस्या'),
  sankashti: T2('Sankashti Chaturthi', 'संकष्टी चतुर्थी'), pradosh: T2('Pradosh Vrat', 'प्रदोष व्रत'),
  goodFriday: T2('Good Friday', 'गुड फ़्राइडे'), easter: T2('Easter Sunday', 'ईस्टर'),
  unsupported: ['Not available on this device', 'इस डिवाइस पर उपलब्ध नहीं', 'Is device par available nahi'] as Tr,
  chineseDate: ['Month {m}, day {d} · Year of the {a}', 'माह {m}, दिन {d} · {a} वर्ष', 'Month {m}, day {d} · Year of the {a}'] as Tr,
  leap: ['leap ', 'अधिक ', 'leap '] as Tr,
};
const f = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));

/** Today's date (local civil date of `at` at the place) in one calendar, with festivals. */
export function calendarDay(id: CalendarId, at: Date, place: CalendarPlace, lang: Lang): CalendarDay {
  const name = calendarName(id, lang);
  const loc = LOCALE[lang];
  const tz = place.timeZone;
  const festivals: string[] = [];
  const out = (date: string, detail?: string): CalendarDay => ({ id, name, date, detail, festivals, supported: true });

  if (id === 'hindu-amanta' || id === 'hindu-purnimanta') {
    const h = hinduLunar(at, place.latitude, place.longitude, place.utcOffsetMinutes);
    const month = id === 'hindu-amanta' ? h.amantaMonth : h.purnimantaMonth;
    const mName = (h.adhik ? L(ADHIK, lang) + ' ' : '') + L(LUNAR_MONTHS[month], lang);
    const date = `${mName} ${L(PAKSHA[h.paksha], lang)} ${tithiLabel(h.tithi, lang)}`;
    const detail = f(L(W.vs, lang), { y: id === 'hindu-amanta' ? h.vikramYear : h.vikramYearPurnimanta });
    if (!h.adhik) for (const fe of HINDU_FEST) {
      if (fe.m !== h.amantaMonth && !(fe.t <= 2 && fe.m === (h.amantaMonth + 1) % 12)) continue;
      if (!fe.kaal || fe.kaal === 'sunrise') { if (fe.m === h.amantaMonth && fe.t === h.tithi) festivals.push(L(fe.name, lang)); continue; }
      // observed on the first day whose kaal falls in the tithi
      if (Math.abs(fe.t - h.tithi) > 1 && !(fe.t === 30 && h.tithi === 1)) continue;
      const k = (d: Date) => tithiAt(kaalTime(fe.kaal!, d, place.latitude, place.longitude, place.utcOffsetMinutes));
      const today = k(at), prev = k(new Date(at.getTime() - DAY_MS));
      const skipped = prev < fe.t && today > fe.t && today - prev <= 3; // tithi never covers the kaal: use the day it passes
      if ((today === fe.t && prev !== fe.t) || skipped) festivals.push(L(fe.name, lang));
    }
    if (h.tithi === 11 || h.tithi === 26) festivals.push(L(W.ekadashi, lang));
    if (h.tithi === 15) festivals.push(L(W.purnima, lang));
    if (h.tithi === 30) festivals.push(L(W.amavasya, lang));
    if (h.tithi === 19) festivals.push(L(W.sankashti, lang));
    if (h.tithi === 13 || h.tithi === 28) festivals.push(L(W.pradosh, lang));
    const s = solarDate(at, place.utcOffsetMinutes);
    if (s.sankrantiToday) festivals.push(L(SANKRANTI_NAMES[s.sign], lang));
    return out(date, detail);
  }
  if (id === 'tamil' || id === 'bengali' || id === 'malayalam' || id === 'nepali') {
    const s = solarDate(at, place.utcOffsetMinutes);
    const { y, m } = localParts(at, place.utcOffsetMinutes);
    const months = { tamil: TAMIL_MONTHS, bengali: BENGALI_MONTHS, malayalam: MALAYALAM_MONTHS, nepali: NEPALI_MONTHS }[id];
    let year: number | null = null;
    if (id === 'bengali') year = s.sign <= 7 ? y - 593 : s.sign === 8 ? (m >= 11 ? y - 593 : y - 594) : y - 594;
    if (id === 'nepali') year = s.sign <= 7 ? y + 57 : s.sign === 8 ? (m >= 11 ? y + 57 : y + 56) : y + 56;
    if (id === 'malayalam') year = s.sign >= 4 && s.sign <= 8 ? (m >= 8 ? y - 824 : y - 825) : y - 825;
    if (id === 'tamil') year = m === 1 && s.sign === 8 ? y + 30 : y + 31; // Thiruvalluvar year starts on Thai 1
    if (s.sankrantiToday) for (const fe of SOLAR_FEST[id] ?? []) if (fe.sign === s.sign) festivals.push(L(fe.name, lang));
    return out(`${s.day} ${L(months[s.sign], lang)}${year ? ` ${year}` : ''}`);
  }

  if (!intlSupports(id)) return { id, name, date: L(W.unsupported, lang), festivals, supported: false };
  const ca = INTL_ID[id]!;
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(`${loc}-u-ca-${ca}`, { ...o, timeZone: tz }).format(at);
  const parts = intlParts(ca, at, tz);
  const mNum = parseInt(parts.month, 10);
  const isLeapMonth = /bis|L/i.test(parts.month);
  switch (id) {
    case 'gregorian': {
      const g = localParts(at, place.utcOffsetMinutes);
      for (const fe of GREG_FEST) if (fe.m === g.m && fe.d === g.day) festivals.push(L(fe.name, lang));
      const e = easterSunday(g.y);
      const easter = Date.UTC(g.y, e.m - 1, e.d), today = Date.UTC(g.y, g.m - 1, g.day);
      if (today === easter) festivals.push(L(W.easter, lang));
      if (today === easter - 2 * DAY_MS) festivals.push(L(W.goodFriday, lang));
      return out(fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    }
    case 'islamic':
      for (const fe of ISLAMIC_FEST) if (fe.m === mNum && fe.d === parts.day) festivals.push(L(fe.name, lang));
      return out(fmt({ day: 'numeric', month: 'long', year: 'numeric' }));
    case 'hebrew': {
      const mName = new Intl.DateTimeFormat('en-u-ca-hebrew', { month: 'long', timeZone: tz }).format(at);
      for (const fe of HEBREW_FEST) if (fe.m.includes(mName) && fe.d === parts.day) festivals.push(L(fe.name, lang));
      return out(`${parts.day} ${mName} ${parts.year}`);
    }
    case 'chinese': case 'korean': {
      const yr = Number(parts.year);
      const animal = L(ANIMALS[(((yr - 4) % 12) + 12) % 12], lang);
      if (!isLeapMonth) for (const fe of id === 'chinese' ? CHINESE_FEST : KOREAN_FEST) if (fe.m === mNum && fe.d === parts.day) festivals.push(L(fe.name, lang));
      return out(f(L(W.chineseDate, lang), { m: (isLeapMonth ? L(W.leap, lang) : '') + mNum, d: parts.day, a: animal }));
    }
    case 'persian':
      for (const fe of PERSIAN_FEST) if (fe.m === mNum && fe.d === parts.day) festivals.push(L(fe.name, lang));
      return out(fmt({ day: 'numeric', month: 'long', year: 'numeric' }));
    case 'ethiopic':
      for (const fe of ETHIOPIC_FEST) if (fe.m === mNum && fe.d === parts.day) festivals.push(L(fe.name, lang));
      return out(fmt({ day: 'numeric', month: 'long', year: 'numeric' }));
    case 'coptic':
      for (const fe of COPTIC_FEST) if (fe.m === mNum && fe.d === parts.day) festivals.push(L(fe.name, lang));
      return out(fmt({ day: 'numeric', month: 'long', year: 'numeric' }));
    default:
      return out(fmt({ day: 'numeric', month: 'long', year: 'numeric', era: id === 'japanese' || id === 'roc' || id === 'buddhist' ? 'short' : undefined }));
  }
}

/** Festivals in the selected calendars over the next `days` days (for the upcoming list and notifications). */
export function upcomingObservances(ids: CalendarId[], from: Date, days: number, place: CalendarPlace, lang: Lang): { date: Date; items: { calendar: string; name: string }[] }[] {
  const out: { date: Date; items: { calendar: string; name: string }[] }[] = [];
  // Hindu amanta and purnimanta share festivals: only scan one of them.
  const scan = ids.includes('hindu-amanta') && ids.includes('hindu-purnimanta') ? ids.filter((i) => i !== 'hindu-purnimanta') : ids;
  for (let k = 0; k < days; k++) {
    const d = localAt(new Date(from.getTime() + k * DAY_MS), place.utcOffsetMinutes, 12);
    const items: { calendar: string; name: string }[] = [];
    for (const id of scan) {
      const c = calendarDay(id, d, place, lang);
      for (const fe of c.festivals) if (!items.some((x) => x.name === fe)) items.push({ calendar: c.name, name: fe });
    }
    if (items.length) out.push({ date: d, items });
  }
  return out;
}

/** One-line notification text for a day. */
export function calendarDigest(ids: CalendarId[], at: Date, place: CalendarPlace, lang: Lang): { title: string; body: string } {
  const days = ids.map((id) => calendarDay(id, at, place, lang)).filter((c) => c.supported);
  const fests = [...new Set(days.flatMap((c) => c.festivals))];
  const title = fests.length ? fests.slice(0, 2).join(' · ') : days[0]?.date ?? '';
  const body = days.slice(0, 4).map((c) => `${c.name.split(' (')[0].split(' · ')[0]}: ${c.date}`).join('\n');
  return { title, body };
}
