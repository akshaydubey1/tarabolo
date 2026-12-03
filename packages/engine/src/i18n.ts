// Language support for astrology names and terms: English, Hindi (Devanagari) and Hinglish (Roman Hindi).
import type { PlanetId } from './constants';
import { NAKSHATRAS, SIGNS } from './constants';
import { SIGN_TRAITS } from './interpret';

export type Lang = 'en' | 'hi' | 'hinglish';

export const LANGS: { value: Lang; label: string; native: string }[] = [
  { value: 'en', label: 'English', native: 'English' },
  { value: 'hi', label: 'Hindi', native: 'हिंदी' },
  { value: 'hinglish', label: 'Hinglish', native: 'Hinglish' },
];

/** BCP-47 locale for dates and numbers. */
export const LOCALE: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN', hinglish: 'en-IN' };

const SIGN_HI = ['मेष', 'वृषभ', 'मिथुन', 'कर्क', 'सिंह', 'कन्या', 'तुला', 'वृश्चिक', 'धनु', 'मकर', 'कुंभ', 'मीन'];
const SIGN_HINGLISH = ['Mesh', 'Vrishabh', 'Mithun', 'Kark', 'Singh', 'Kanya', 'Tula', 'Vrishchik', 'Dhanu', 'Makar', 'Kumbh', 'Meen'];

/**
 * Sign name for display. Western mode in English keeps "Aries"; Vedic mode or any Hindi/Hinglish
 * display uses the Indian name (Hindi script for 'hi').
 */
export function signName(i: number, lang: Lang, tradition: 'western' | 'vedic' = 'vedic'): string {
  if (lang === 'hi') return SIGN_HI[i];
  if (lang === 'hinglish') return tradition === 'western' ? `${SIGN_HINGLISH[i]} (${SIGNS[i].name})` : SIGN_HINGLISH[i];
  return tradition === 'western' ? SIGNS[i].name : SIGNS[i].vedic;
}

const PLANET_HI: Record<PlanetId, string> = {
  Sun: 'सूर्य', Moon: 'चंद्र', Mercury: 'बुध', Venus: 'शुक्र', Mars: 'मंगल', Jupiter: 'गुरु',
  Saturn: 'शनि', Uranus: 'यूरेनस', Neptune: 'नेपच्यून', Pluto: 'प्लूटो', Rahu: 'राहु', Ketu: 'केतु',
};
const PLANET_HINGLISH: Record<PlanetId, string> = {
  Sun: 'Surya', Moon: 'Chandra', Mercury: 'Budh', Venus: 'Shukra', Mars: 'Mangal', Jupiter: 'Guru',
  Saturn: 'Shani', Uranus: 'Uranus', Neptune: 'Neptune', Pluto: 'Pluto', Rahu: 'Rahu', Ketu: 'Ketu',
};

export function planetName(p: PlanetId, lang: Lang): string {
  return lang === 'hi' ? PLANET_HI[p] : lang === 'hinglish' ? PLANET_HINGLISH[p] : p;
}

const NAK_HI = [
  'अश्विनी', 'भरणी', 'कृत्तिका', 'रोहिणी', 'मृगशिरा', 'आर्द्रा', 'पुनर्वसु', 'पुष्य', 'आश्लेषा', 'मघा',
  'पूर्वा फाल्गुनी', 'उत्तरा फाल्गुनी', 'हस्त', 'चित्रा', 'स्वाति', 'विशाखा', 'अनुराधा', 'ज्येष्ठा', 'मूल',
  'पूर्वाषाढ़ा', 'उत्तराषाढ़ा', 'श्रवण', 'धनिष्ठा', 'शतभिषा', 'पूर्वा भाद्रपद', 'उत्तरा भाद्रपद', 'रेवती',
];

export function nakshatraName(i: number, lang: Lang): string {
  return lang === 'hi' ? NAK_HI[i] : NAKSHATRAS[i].name;
}

const TITHI_HI = [
  'प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पंचमी', 'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी',
  'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी',
];
const TITHI_HINGLISH = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi',
];

/** index 1–30 → name. */
export function tithiName(index: number, lang: Lang): string {
  const i = index - 1;
  if (i === 14) return lang === 'hi' ? 'पूर्णिमा' : 'Purnima';
  if (i === 29) return lang === 'hi' ? 'अमावस्या' : 'Amavasya';
  return lang === 'hi' ? TITHI_HI[i % 15] : TITHI_HINGLISH[i % 15];
}

export function pakshaName(p: 'Shukla' | 'Krishna', lang: Lang): string {
  if (lang === 'hi') return p === 'Shukla' ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष';
  return `${p} Paksha`;
}

const YOGA_HI = [
  'विष्कंभ', 'प्रीति', 'आयुष्मान', 'सौभाग्य', 'शोभन', 'अतिगंड', 'सुकर्मा', 'धृति', 'शूल', 'गंड', 'वृद्धि',
  'ध्रुव', 'व्याघात', 'हर्षण', 'वज्र', 'सिद्धि', 'व्यतीपात', 'वरीयान', 'परिघ', 'शिव', 'सिद्ध', 'साध्य',
  'शुभ', 'शुक्ल', 'ब्रह्म', 'इंद्र', 'वैधृति',
];
export function yogaName(index: number, english: string, lang: Lang): string {
  return lang === 'hi' ? YOGA_HI[index - 1] : english;
}

const KARANA_HI: Record<string, string> = {
  Bava: 'बव', Balava: 'बालव', Kaulava: 'कौलव', Taitila: 'तैतिल', Garaja: 'गर', Vanija: 'वणिज', Vishti: 'विष्टि (भद्रा)',
  Shakuni: 'शकुनि', Chatushpada: 'चतुष्पद', Naga: 'नाग', Kimstughna: 'किंस्तुघ्न',
};
export function karanaName(english: string, lang: Lang): string {
  return lang === 'hi' ? KARANA_HI[english] ?? english : english;
}

const VARA_HI = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
const VARA_HINGLISH = ['Ravivar', 'Somvar', 'Mangalvar', 'Budhvar', 'Guruvar', 'Shukravar', 'Shanivar'];
const VARA_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export function varaName(weekday: number, lang: Lang): string {
  return lang === 'hi' ? VARA_HI[weekday] : lang === 'hinglish' ? VARA_HINGLISH[weekday] : VARA_EN[weekday];
}
export function weekdayOf(englishVara: string): number {
  return Math.max(0, VARA_EN.indexOf(englishVara));
}

export const GANA_NAME: Record<string, Record<Lang, string>> = {
  Deva: { en: 'Deva', hi: 'देव', hinglish: 'Dev' },
  Manushya: { en: 'Manushya', hi: 'मनुष्य', hinglish: 'Manushya' },
  Rakshasa: { en: 'Rakshasa', hi: 'राक्षस', hinglish: 'Rakshas' },
};

export const KOOTA_NAME: Record<string, Record<Lang, { name: string; meaning: string }>> = {
  Varna: { en: { name: 'Varna', meaning: 'Work ethic and spiritual temperament' }, hi: { name: 'वर्ण', meaning: 'कार्य-स्वभाव और आध्यात्मिक प्रवृत्ति' }, hinglish: { name: 'Varna', meaning: 'Kaam ka nature aur spiritual soch' } },
  Vashya: { en: { name: 'Vashya', meaning: 'Mutual attraction and influence' }, hi: { name: 'वश्य', meaning: 'आपसी आकर्षण और प्रभाव' }, hinglish: { name: 'Vashya', meaning: 'Aapas mein attraction aur influence' } },
  Tara: { en: { name: 'Tara', meaning: 'Health and wellbeing of the bond' }, hi: { name: 'तारा', meaning: 'रिश्ते का स्वास्थ्य और कल्याण' }, hinglish: { name: 'Tara', meaning: 'Rishte ki health aur wellbeing' } },
  Yoni: { en: { name: 'Yoni', meaning: 'Physical and intimate compatibility' }, hi: { name: 'योनि', meaning: 'शारीरिक और अंतरंग अनुकूलता' }, hinglish: { name: 'Yoni', meaning: 'Physical aur intimate compatibility' } },
  'Graha Maitri': { en: { name: 'Graha Maitri', meaning: 'Mental wavelength and friendship' }, hi: { name: 'ग्रह मैत्री', meaning: 'मानसिक तालमेल और मित्रता' }, hinglish: { name: 'Graha Maitri', meaning: 'Mental wavelength aur dosti' } },
  Gana: { en: { name: 'Gana', meaning: 'Temperament and nature' }, hi: { name: 'गण', meaning: 'स्वभाव और प्रकृति' }, hinglish: { name: 'Gana', meaning: 'Swabhav aur nature' } },
  Bhakoot: { en: { name: 'Bhakoot', meaning: 'Family welfare, finances and growth' }, hi: { name: 'भकूट', meaning: 'परिवार, धन और प्रगति' }, hinglish: { name: 'Bhakoot', meaning: 'Family, paisa aur growth' } },
  Nadi: { en: { name: 'Nadi', meaning: 'Health and progeny' }, hi: { name: 'नाड़ी', meaning: 'स्वास्थ्य और संतान' }, hinglish: { name: 'Nadi', meaning: 'Health aur santaan' } },
};

export function kootaLabel(name: string, lang: Lang) {
  return KOOTA_NAME[name]?.[lang] ?? { name, meaning: '' };
}

export function gunaVerdict(total: number, lang: Lang): string {
  const t = total >= 28 ? 0 : total >= 24 ? 1 : total >= 18 ? 2 : 3;
  return [
    { en: 'Excellent match', hi: 'उत्तम मिलान', hinglish: 'Excellent match' },
    { en: 'Very good match', hi: 'बहुत अच्छा मिलान', hinglish: 'Bahut achha match' },
    { en: 'Acceptable match', hi: 'स्वीकार्य मिलान', hinglish: 'Theek-thaak match' },
    { en: 'Below the traditional threshold of 18', hi: 'पारंपरिक न्यूनतम 18 से कम', hinglish: 'Traditional minimum 18 se kam' },
  ][t][lang];
}

/** Localized house meanings (1–12). */
export const HOUSE_MEANING_L: Record<Lang, string[]> = {
  en: [
    'self, body and first impressions', 'money, possessions and self-worth', 'siblings, communication and short trips',
    'home, family and roots', 'creativity, romance and children', 'work routines, health and service',
    'partnerships and marriage', 'shared resources, intimacy and change', 'beliefs, travel, higher learning and luck',
    'career, status and public life', 'friends, networks and gains', 'rest, solitude, spirituality and endings',
  ],
  hi: [
    'स्वयं, शरीर और व्यक्तित्व', 'धन, संपत्ति और आत्म-मूल्य', 'भाई-बहन, संवाद और छोटी यात्राएँ',
    'घर, परिवार और जड़ें', 'रचनात्मकता, प्रेम और संतान', 'दैनिक कार्य, स्वास्थ्य और सेवा',
    'साझेदारी और विवाह', 'साझा धन, गहराई और परिवर्तन', 'धर्म, यात्रा, उच्च शिक्षा और भाग्य',
    'करियर, प्रतिष्ठा और समाज', 'मित्र, नेटवर्क और लाभ', 'विश्राम, एकांत, अध्यात्म और समापन',
  ],
  hinglish: [
    'self, body aur first impression', 'paisa, property aur self-worth', 'bhai-behen, communication aur chhoti trips',
    'ghar, family aur roots', 'creativity, romance aur bachche', 'daily kaam, health aur seva',
    'partnership aur shaadi', 'shared paisa, intimacy aur badlaav', 'dharm, travel, higher studies aur luck',
    'career, status aur public life', 'dost, network aur gains', 'rest, ekant, spirituality aur endings',
  ],
};

export const DASHA_THEMES_L: Record<Lang, Record<string, string>> = {
  en: {
    Sun: 'visibility, authority, father figures and self-confidence', Moon: 'emotions, home, mother, public and travel',
    Mars: 'energy, property, courage, siblings and competition', Mercury: 'learning, business, writing and communication',
    Jupiter: 'growth, wisdom, children, teachers and blessings', Venus: 'love, luxury, art, comfort and relationships',
    Saturn: 'hard work, discipline, delays that build mastery', Rahu: 'ambition, foreign links, technology and sudden rises',
    Ketu: 'letting go, spirituality, research and inner work',
  },
  hi: {
    Sun: 'पहचान, अधिकार, पिता और आत्मविश्वास', Moon: 'भावनाएँ, घर, माता, जनसंपर्क और यात्रा',
    Mars: 'ऊर्जा, संपत्ति, साहस, भाई-बहन और प्रतिस्पर्धा', Mercury: 'शिक्षा, व्यापार, लेखन और संवाद',
    Jupiter: 'प्रगति, ज्ञान, संतान, गुरु और आशीर्वाद', Venus: 'प्रेम, सुख-सुविधा, कला और संबंध',
    Saturn: 'कड़ी मेहनत, अनुशासन और धैर्य से मिलने वाली सफलता', Rahu: 'महत्वाकांक्षा, विदेश, तकनीक और अचानक उन्नति',
    Ketu: 'वैराग्य, अध्यात्म, शोध और आंतरिक कार्य',
  },
  hinglish: {
    Sun: 'pehchaan, authority, pita aur confidence', Moon: 'emotions, ghar, maa, public aur travel',
    Mars: 'energy, property, himmat, bhai-behen aur competition', Mercury: 'padhai, business, writing aur communication',
    Jupiter: 'growth, gyaan, bachche, guru aur blessings', Venus: 'pyaar, luxury, art aur relationships',
    Saturn: 'mehnat, discipline aur dheere-dheere milne wali success', Rahu: 'ambition, videsh, technology aur achanak growth',
    Ketu: 'letting go, spirituality, research aur andar ka kaam',
  },
};

export const LUCKY_COLORS_L: Record<Lang, string[]> = {
  en: ['Crimson', 'Emerald', 'Saffron', 'Pearl white', 'Gold', 'Sage green', 'Rose pink', 'Deep maroon', 'Royal purple', 'Charcoal', 'Electric blue', 'Sea green'],
  hi: ['गहरा लाल', 'पन्ना हरा', 'केसरिया', 'मोती सफ़ेद', 'सुनहरा', 'हल्का हरा', 'गुलाबी', 'मैरून', 'बैंगनी', 'स्लेटी', 'नीला', 'समुद्री हरा'],
  hinglish: ['Gehra laal', 'Emerald hara', 'Kesariya', 'Moti safed', 'Sunehra', 'Halka hara', 'Gulabi', 'Maroon', 'Baingani', 'Slate grey', 'Neela', 'Sea green'],
};

export function signTraits(i: number, lang: Lang) {
  return lang === 'en' ? SIGN_TRAITS[i] : SIGN_TRAITS_L[lang][i];
}

export const SIGN_TRAITS_L: Record<'hi' | 'hinglish', { keywords: string; light: string; shadow: string }[]> = {
  hi: [
    { keywords: 'साहसी, सीधे, अग्रणी', light: 'आप शुरुआत करते हैं और आगे रहते हैं।', shadow: 'धैर्य आपकी सीख है।' },
    { keywords: 'स्थिर, वफ़ादार, सौंदर्य-प्रेमी', light: 'आप टिकाऊ चीज़ें बनाते हैं।', shadow: 'बदलाव कभी-कभी डराता है।' },
    { keywords: 'जिज्ञासु, तेज़, मिलनसार', light: 'आप लोगों और विचारों को जोड़ते हैं।', shadow: 'बिखरा ध्यान आपको थकाता है।' },
    { keywords: 'देखभाल करने वाले, संवेदनशील, सहज', light: 'आप लोगों को अपनापन देते हैं।', shadow: 'मूड आपको जितना लगता है उससे ज़्यादा चलाता है।' },
    { keywords: 'उदार, अभिव्यक्त, गर्मजोशी भरे', light: 'आप जहाँ जाते हैं, रौनक लाते हैं।', shadow: 'तारीफ़ की चाह शांति छीन सकती है।' },
    { keywords: 'सटीक, सहायक, विश्लेषक', light: 'आप चीज़ों को बेहतर बनाते हैं।', shadow: 'आपका भीतर का आलोचक सबसे तेज़ बोलता है।' },
    { keywords: 'न्यायप्रिय, आकर्षक, रिश्तों को महत्व देने वाले', light: 'आप वह संतुलन देखते हैं जो दूसरे चूक जाते हैं।', shadow: 'टकराव से बचना कभी-कभी खुद से बचना है।' },
    { keywords: 'गहरे, निजी, परिवर्तनकारी', light: 'आप सतह के नीचे देख लेते हैं।', shadow: 'नियंत्रण और भरोसे में संतुलन ज़रूरी है।' },
    { keywords: 'स्वतंत्र, आशावादी, दार्शनिक', light: 'आप ज़िंदगी को बड़ा बनाते हैं।', shadow: 'काम पूरा करना भी उतना ही ज़रूरी है जितना सपना।' },
    { keywords: 'महत्वाकांक्षी, अनुशासित, व्यावहारिक', light: 'आप चढ़ते हैं, और पहुँचते हैं।', shadow: 'आराम भी योजना का हिस्सा है।' },
    { keywords: 'मौलिक, स्वतंत्र, मानवतावादी', light: 'आप भविष्य पहले देख लेते हैं।', shadow: 'दूरी कभी-कभी रूखापन लगती है।' },
    { keywords: 'स्वप्निल, करुणामय, कलात्मक', light: 'आप दूसरों का दर्द महसूस करते हैं।', shadow: 'सीमाएँ आपके इस गुण की रक्षा करती हैं।' },
  ],
  hinglish: [
    { keywords: 'bold, direct, pioneer', light: 'Aap shuruaat karte ho aur aage rehte ho.', shadow: 'Patience aapki growth edge hai.' },
    { keywords: 'steady, loyal, sundarta-premi', light: 'Aap lambe time tak chalne wali cheezein banate ho.', shadow: 'Badlaav kabhi-kabhi darata hai.' },
    { keywords: 'curious, fast, social', light: 'Aap logon aur ideas ko jodte ho.', shadow: 'Bikhra focus aapko thakata hai.' },
    { keywords: 'caring, protective, intuitive', light: 'Aap logon ko ghar jaisa feel karwate ho.', shadow: 'Mood aapko jitna lagta hai usse zyada chalata hai.' },
    { keywords: 'warm, expressive, generous', light: 'Aap jahan jaate ho, raunak le aate ho.', shadow: 'Taareef ki chaah peace cheen sakti hai.' },
    { keywords: 'precise, helpful, analytical', light: 'Aap cheezon ko better banate ho.', shadow: 'Aapka inner critic sabse zor se bolta hai.' },
    { keywords: 'fair, charming, rishton wale', light: 'Aap woh balance dekhte ho jo dusre miss karte hain.', shadow: 'Conflict se bachna kabhi-kabhi khud se bachna hai.' },
    { keywords: 'intense, private, transformative', light: 'Aap surface ke neeche dekh lete ho.', shadow: 'Control aur trust mein balance zaroori hai.' },
    { keywords: 'free, optimistic, philosophical', light: 'Aap life ko bada bana dete ho.', shadow: 'Follow-through bhi utna hi zaroori hai jitna vision.' },
    { keywords: 'ambitious, disciplined, practical', light: 'Aap chadhte ho, aur pahunchte ho.', shadow: 'Rest bhi plan ka hissa hai.' },
    { keywords: 'original, independent, humane', light: 'Aap future pehle dekh lete ho.', shadow: 'Doori kabhi-kabhi rukhapan lagti hai.' },
    { keywords: 'dreamy, compassionate, artistic', light: 'Aap dusron ki feelings mehsoos karte ho.', shadow: 'Boundaries aapke gift ko protect karti hain.' },
  ],
};

export const NAKSHATRA_TRAITS_L: Record<'hi' | 'hinglish', string[]> = {
  hi: [
    'तेज़ उपचारक, शुरुआत को उत्सुक', 'बड़ी ज़िम्मेदारी उठाने वाले, रचनात्मक और गहरे', 'तीक्ष्ण, शुद्ध करने वाले, निर्णायक', 'आकर्षक, कलात्मक, प्रगतिशील',
    'खोजी, कोमल, जिज्ञासु', 'तूफ़ानी प्रतिभा, गहरे विचारक', 'नवीनीकरण और वापसी, आशावादी', 'पोषण करने वाले, कर्तव्यनिष्ठ, रक्षक',
    'सूक्ष्मदर्शी, रहस्यमय, रणनीतिक', 'राजसी, पूर्वजों का गौरव, नेता', 'सुख-प्रिय, स्नेही, रचनात्मक', 'उदार संरक्षक, भरोसेमंद मित्र',
    'कुशल हाथ, चतुर, विनोदी', 'डिज़ाइनर, प्रतिभाशाली, स्टाइलिश', 'स्वतंत्र, लचीले, कूटनीतिक', 'लक्ष्य-केंद्रित, दृढ़, जोशीले',
    'समर्पित मित्र, संतुलित, वफ़ादार', 'रक्षक बड़े, सक्षम, गहरे', 'जड़ों की खोज करने वाले, दार्शनिक, साहसी', 'अजेय, प्रभावशाली, शुद्ध करने वाले',
    'नैतिकता से विजयी, स्थिर', 'अच्छे श्रोता, सीखने वाले, जुड़े हुए', 'लयबद्ध, समृद्ध, संगीतमय', 'छिपी बातों के उपचारक, स्वतंत्र',
    'प्रखर आदर्शवादी, परिवर्तनकारी', 'ज्ञानी, गहरे, संयमित', 'कोमल मार्गदर्शक, पोषक, सुरक्षित यात्रा',
  ],
  hinglish: [
    'fast healer, shuruaat ke liye eager', 'badi responsibility uthane wale, creative aur intense', 'sharp, purifying, decisive', 'magnetic, artistic, growth-minded',
    'searching, gentle, curious', 'toofani brilliance, deep thinker', 'renewal aur wapsi, optimistic', 'nourishing, dutiful, protective',
    'perceptive, mystical, strategic', 'royal, ancestral pride, leader', 'pleasure-loving, warm, creative', 'generous patron, reliable dost',
    'skilful haath, clever, funny', 'designer, brilliant, stylish', 'independent, flexible, diplomatic', 'goal-driven, determined, fiery',
    'devoted dost, balanced, loyal', 'protective elder, capable, intense', 'roots dhoondhne wale, philosophical, bold', 'invincible, persuasive, purifying',
    'ethics se jeetne wale, steady', 'listener, learner, connected', 'rhythmic, prosperous, musical', 'chhupi cheezon ke healer, independent',
    'fierce idealist, transformative', 'wise, deep, controlled', 'gentle guide, nurturing, safe journey',
  ],
};
