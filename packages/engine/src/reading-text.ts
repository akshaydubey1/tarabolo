// Text templates for the daily reading in English, Hindi and Hinglish.
import type { PlanetId } from './constants';
import type { Lang } from './i18n';

type Nature = 'easy' | 'hard' | 'neutral';

export const HEADLINES: Record<Lang, { easy: string[]; hard: string[] }> = {
  en: {
    easy: ['Momentum is on your side', 'A door opens if you knock', 'Lead with warmth today', 'Good day to begin', 'Your timing is good'],
    hard: ['Slow is smooth, smooth is fast', 'Protect your energy', 'Choose one battle, not five', 'Patience is the power move', 'Tend the roots, not the leaves'],
  },
  hi: {
    easy: ['आज समय आपके साथ है', 'दस्तक दें, दरवाज़ा खुलेगा', 'आज अपनापन दिखाएँ', 'नई शुरुआत के लिए अच्छा दिन', 'आपकी टाइमिंग सही है'],
    hard: ['धीरे चलें, सही पहुँचें', 'अपनी ऊर्जा बचाएँ', 'एक ही लड़ाई चुनें', 'धैर्य ही आज की ताकत है', 'जड़ों पर ध्यान दें'],
  },
  hinglish: {
    easy: ['Aaj momentum aapke saath hai', 'Knock karo, darwaza khulega', 'Aaj pyaar se lead karo', 'Shuruaat ke liye achha din', 'Aapki timing sahi hai'],
    hard: ['Dheere chalo, sahi pahuncho', 'Apni energy bachao', 'Ek hi battle choose karo', 'Aaj patience hi power hai', 'Roots pe dhyan do'],
  },
};

export const DO_LIST: Record<Lang, { easy: string[]; hard: string[] }> = {
  en: {
    easy: ['Say yes to the invitation', 'Start the thing you keep postponing', 'Ask for what you want, plainly', 'Share credit generously', 'Book the meeting'],
    hard: ['Sleep on big decisions', 'Double-check messages before sending', 'Move your body to burn off tension', 'Keep plans simple', 'Listen twice as much as you speak'],
  },
  hi: {
    easy: ['निमंत्रण स्वीकार करें', 'टाला हुआ काम आज शुरू करें', 'जो चाहिए, साफ़ शब्दों में माँगें', 'दूसरों को श्रेय दें', 'मीटिंग तय करें'],
    hard: ['बड़े फ़ैसले कल पर छोड़ें', 'मैसेज भेजने से पहले दोबारा पढ़ें', 'तनाव कम करने के लिए टहलें या व्यायाम करें', 'योजना सरल रखें', 'बोलने से ज़्यादा सुनें'],
  },
  hinglish: {
    easy: ['Invitation ko haan bolo', 'Jo kaam taal rahe ho, aaj shuru karo', 'Jo chahiye, seedha maango', 'Credit share karo', 'Meeting book kar lo'],
    hard: ['Bade decisions kal pe chhodo', 'Message bhejne se pehle dobara padho', 'Tension kam karne ke liye walk ya exercise karo', 'Plans simple rakho', 'Bolne se zyada suno'],
  },
};

export const AVOID_LIST: Record<Lang, { easy: string[]; hard: string[] }> = {
  en: {
    easy: ['Coasting on charm alone', 'Overspending to celebrate', 'Promising more than you can deliver'],
    hard: ['Arguing to win', 'Signing anything in a rush', 'Doom-scrolling late at night', 'Taking feedback personally'],
  },
  hi: {
    easy: ['सिर्फ़ आकर्षण के भरोसे रहना', 'जश्न में ज़्यादा खर्च', 'क्षमता से ज़्यादा वादे'],
    hard: ['जीतने के लिए बहस', 'जल्दबाज़ी में कुछ भी साइन करना', 'देर रात तक फ़ोन चलाना', 'फ़ीडबैक को दिल पर लेना'],
  },
  hinglish: {
    easy: ['Sirf charm ke bharose rehna', 'Celebration mein overspending', 'Capacity se zyada promise karna'],
    hard: ['Jeetne ke liye argue karna', 'Jaldi mein kuch bhi sign karna', 'Raat ko der tak scrolling', 'Feedback ko personally lena'],
  },
};

export const ASPECT_WORD: Record<Lang, Record<string, string>> = {
  en: { conjunction: 'conjunct', sextile: 'sextile', square: 'square', trine: 'trine', opposition: 'opposite' },
  hi: { conjunction: 'की युति', sextile: 'का 60° शुभ योग', square: 'का 90° (केंद्र) योग', trine: 'का 120° त्रिकोण योग', opposition: 'का 180° आमना-सामना' },
  hinglish: { conjunction: 'ki yuti (conjunction)', sextile: 'ka sextile', square: 'ka square', trine: 'ka trine', opposition: 'ka opposition' },
};

export const PHRASE: Record<Lang, Record<PlanetId, Record<Nature, string>>> = {
  en: {
    Sun: { easy: 'confidence flows', hard: 'ego friction tests you', neutral: 'the spotlight finds you' },
    Moon: { easy: 'feelings settle', hard: 'moods run high', neutral: 'emotions take the lead' },
    Mercury: { easy: 'words land well', hard: 'misunderstandings are likely', neutral: 'your mind is busy' },
    Venus: { easy: 'warmth and pleasure come easily', hard: 'wants and values pull apart', neutral: 'love and money are in focus' },
    Mars: { easy: 'energy is strong and useful', hard: 'tempers and haste need watching', neutral: 'drive intensifies' },
    Jupiter: { easy: 'luck and generosity open doors', hard: 'overdoing it is the risk', neutral: 'things expand' },
    Saturn: { easy: 'effort pays off steadily', hard: 'pressure asks for patience', neutral: 'responsibility arrives' },
    Uranus: { easy: 'a welcome surprise', hard: 'sudden changes shake routines', neutral: 'something new breaks in' },
    Neptune: { easy: 'intuition is clear', hard: 'confusion blurs the facts', neutral: 'imagination is strong' },
    Pluto: { easy: 'quiet power builds', hard: 'power struggles surface', neutral: 'something deep shifts' },
    Rahu: { easy: 'ambition finds a path', hard: 'restlessness grows', neutral: 'you crave the new' },
    Ketu: { easy: 'detachment brings calm', hard: 'you feel unmoored', neutral: 'you turn inward' },
  },
  hi: {
    Sun: { easy: 'आत्मविश्वास बढ़ेगा', hard: 'अहं का टकराव परख सकता है', neutral: 'आप ध्यान के केंद्र में रहेंगे' },
    Moon: { easy: 'मन शांत रहेगा', hard: 'मूड ऊपर-नीचे हो सकता है', neutral: 'भावनाएँ आगे रहेंगी' },
    Mercury: { easy: 'बातचीत असरदार रहेगी', hard: 'गलतफ़हमी की संभावना है', neutral: 'दिमाग़ व्यस्त रहेगा' },
    Venus: { easy: 'प्रेम और सुख सहज मिलेगा', hard: 'इच्छाएँ और मूल्य टकरा सकते हैं', neutral: 'प्रेम और धन पर ध्यान रहेगा' },
    Mars: { easy: 'ऊर्जा मज़बूत और काम की रहेगी', hard: 'गुस्से और जल्दबाज़ी से बचें', neutral: 'जोश बढ़ेगा' },
    Jupiter: { easy: 'भाग्य और उदारता रास्ते खोलेंगे', hard: 'अति करने का जोखिम है', neutral: 'विस्तार होगा' },
    Saturn: { easy: 'मेहनत धीरे-धीरे रंग लाएगी', hard: 'दबाव धैर्य माँगता है', neutral: 'ज़िम्मेदारी आएगी' },
    Uranus: { easy: 'एक सुखद सरप्राइज़', hard: 'अचानक बदलाव दिनचर्या हिला सकते हैं', neutral: 'कुछ नया आएगा' },
    Neptune: { easy: 'अंतर्ज्ञान साफ़ रहेगा', hard: 'भ्रम तथ्य धुंधले कर सकता है', neutral: 'कल्पना तेज़ रहेगी' },
    Pluto: { easy: 'भीतरी शक्ति बढ़ेगी', hard: 'सत्ता-संघर्ष उभर सकता है', neutral: 'भीतर कुछ गहरा बदलेगा' },
    Rahu: { easy: 'महत्वाकांक्षा को रास्ता मिलेगा', hard: 'बेचैनी बढ़ सकती है', neutral: 'कुछ नया चाहेंगे' },
    Ketu: { easy: 'वैराग्य से शांति मिलेगी', hard: 'मन अस्थिर लग सकता है', neutral: 'आप भीतर की ओर मुड़ेंगे' },
  },
  hinglish: {
    Sun: { easy: 'confidence badhega', hard: 'ego clash test kar sakta hai', neutral: 'spotlight aap par rahegi' },
    Moon: { easy: 'mann shaant rahega', hard: 'mood upar-neeche ho sakta hai', neutral: 'emotions lead karenge' },
    Mercury: { easy: 'baatein sahi jagah lagengi', hard: 'misunderstanding ho sakti hai', neutral: 'dimaag busy rahega' },
    Venus: { easy: 'pyaar aur khushi easily milegi', hard: 'chahatein aur values clash kar sakti hain', neutral: 'love aur paisa focus mein rahenge' },
    Mars: { easy: 'energy strong aur useful rahegi', hard: 'gussa aur jaldbaazi se bacho', neutral: 'josh badhega' },
    Jupiter: { easy: 'luck aur generosity darwaze kholenge', hard: 'overdo karne ka risk hai', neutral: 'cheezein expand hongi' },
    Saturn: { easy: 'mehnat dheere-dheere rang layegi', hard: 'pressure patience maangta hai', neutral: 'responsibility aayegi' },
    Uranus: { easy: 'ek achha surprise', hard: 'achanak changes routine hila sakte hain', neutral: 'kuch naya aayega' },
    Neptune: { easy: 'intuition clear rahegi', hard: 'confusion facts ko dhundla kar sakta hai', neutral: 'imagination strong rahegi' },
    Pluto: { easy: 'andar ki power badhegi', hard: 'power struggle ho sakta hai', neutral: 'andar kuch gehra badlega' },
    Rahu: { easy: 'ambition ko raasta milega', hard: 'bechaini badh sakti hai', neutral: 'kuch naya chahoge' },
    Ketu: { easy: 'detachment se shaanti milegi', hard: 'mann unstable lag sakta hai', neutral: 'aap andar ki taraf mudoge' },
  },
};

const TARA_NAMES_HI = ['जन्म', 'संपत', 'विपत', 'क्षेम', 'प्रत्यरि', 'साधक', 'वध', 'मित्र', 'अति-मित्र'];
const TARA_NAMES_EN = ['Janma', 'Sampat', 'Vipat', 'Kshema', 'Pratyari', 'Sadhaka', 'Vadha', 'Mitra', 'Ati-Mitra'];
export const taraName = (i: number, lang: Lang) => (lang === 'hi' ? TARA_NAMES_HI[i] : TARA_NAMES_EN[i]);

export const SENTENCES = {
  moonFocus: {
    en: (sign: string, arena: string) => `With the Moon in ${sign}, today's focus falls on ${arena}.`,
    hi: (sign: string, arena: string) => `पश्चिमी (सायन) गणना में चंद्रमा ${sign} राशि में है, इसलिए आज का ध्यान ${arena} पर रहेगा।`,
    hinglish: (sign: string, arena: string) => `Western (tropical) hisaab se Chandra ${sign} mein hai, isliye aaj focus ${arena} par rahega.`,
  },
  transit: {
    en: (t: string, asp: string, n: string, phrase: string, about: string) => `Transiting ${t} ${asp} your ${n}: ${phrase} around ${about}.`,
    hi: (t: string, asp: string, n: string, phrase: string, about: string) => `गोचर ${t} ${asp} आपके ${n} से: ${about} के मामले में ${phrase}।`,
    hinglish: (t: string, asp: string, n: string, phrase: string, about: string) => `Gochar ${t} ${asp} aapke ${n} se: ${about} mein ${phrase}.`,
  },
  chandra: {
    en: (house: number, rashi: string, arena: string, good: boolean, tara: string, taraGood: boolean) =>
      `Chandra transits house ${house} from your ${rashi} Rashi (${arena}), ${good ? 'a supportive position' : 'a position that asks for care'}. Tara Bala is ${tara}${taraGood ? ', favourable for action' : ', better for routine work'}.`,
    hi: (house: number, rashi: string, arena: string, good: boolean, tara: string, taraGood: boolean) =>
      `चंद्रमा आपकी ${rashi} राशि से ${house}वें भाव (${arena}) में गोचर कर रहा है — ${good ? 'यह शुभ स्थिति है' : 'इस स्थिति में सावधानी रखें'}। तारा बल ${tara} है${taraGood ? ', नए काम के लिए अनुकूल' : ', रोज़मर्रा के काम के लिए बेहतर'}।`,
    hinglish: (house: number, rashi: string, arena: string, good: boolean, tara: string, taraGood: boolean) =>
      `Chandra aapki ${rashi} rashi se ${house}ve bhav (${arena}) mein hai — ${good ? 'yeh supportive position hai' : 'is position mein thoda dhyan rakho'}. Tara Bala ${tara} hai${taraGood ? ', naye kaam ke liye favourable' : ', routine kaam ke liye better'}.`,
  },
  dasha: {
    en: (maha: string, antar: string, theme: string) => `You are in ${maha}–${antar} dasha: themes of ${theme} colour the day.`,
    hi: (maha: string, antar: string, theme: string) => `आप ${maha}–${antar} दशा में हैं: ${theme} से जुड़े विषय आज प्रमुख रहेंगे।`,
    hinglish: (maha: string, antar: string, theme: string) => `Aap ${maha}–${antar} dasha mein ho: ${theme} wale themes aaj important rahenge.`,
  },
  quiet: {
    en: (s: string) => `A quiet sky for you, ${s}. Use it to plan.`,
    hi: (s: string) => `${s}, आज आकाश शांत है। योजना बनाने के लिए अच्छा दिन।`,
    hinglish: (s: string) => `${s}, aaj sky shaant hai. Planning ke liye use karo.`,
  },
  sadeSati: {
    en: (phase: string) => `Sade Sati (${phase} phase)`,
    hi: (phase: string) => `साढ़े साती (${phase === 'rising' ? 'आरंभ' : phase === 'peak' ? 'मध्य' : 'अंतिम'} चरण)`,
    hinglish: (phase: string) => `Sade Sati (${phase === 'rising' ? 'shuruaati' : phase === 'peak' ? 'peak' : 'aakhri'} phase)`,
  },
};

export const MEANING_SHORT: Record<Lang, Record<PlanetId, string>> = {
  en: {
    Sun: 'identity', Moon: 'emotions', Mercury: 'thinking', Venus: 'love', Mars: 'drive', Jupiter: 'growth', Saturn: 'discipline',
    Uranus: 'change', Neptune: 'dreams', Pluto: 'power', Rahu: 'hunger', Ketu: 'detachment',
  },
  hi: {
    Sun: 'पहचान', Moon: 'भावनाओं', Mercury: 'सोच', Venus: 'प्रेम', Mars: 'उत्साह', Jupiter: 'प्रगति', Saturn: 'अनुशासन',
    Uranus: 'बदलाव', Neptune: 'सपनों', Pluto: 'शक्ति', Rahu: 'इच्छाओं', Ketu: 'वैराग्य',
  },
  hinglish: {
    Sun: 'identity', Moon: 'emotions', Mercury: 'soch', Venus: 'pyaar', Mars: 'josh', Jupiter: 'growth', Saturn: 'discipline',
    Uranus: 'badlaav', Neptune: 'sapne', Pluto: 'power', Rahu: 'chahat', Ketu: 'detachment',
  },
};
