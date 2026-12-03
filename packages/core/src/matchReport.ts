// Matchmaking report: side-by-side comparison, what is strong, what to keep in mind and what can help,
// for each koota and overall. Never wholly negative: every concern comes with practical steps, phrased with
// confidence but no guarantee ("can help", "often helps"), because no outcome is certain.
import {
  AstroMode, GANA_NAME, Lang, NatalChart, gunaMilan, kootaLabel, nakshatraName, personFromChart, signName, synastry,
} from '@tarabolo/engine';

type L3 = Record<Lang, string>;
const L = (t: L3, lang: Lang) => t[lang];
const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));

interface KootaText { strong: L3; care: L3; help: L3[] }
const KOOTA: Record<string, KootaText> = {
  Varna: {
    strong: { en: 'Your approaches to work and duty sit comfortably together.', hi: 'काम और कर्तव्य के प्रति आप दोनों का नज़रिया सहज रूप से मेल खाता है।', hinglish: 'Kaam aur duty ko lekar aap dono ka nazariya aaraam se match karta hai.' },
    care: { en: 'You may value work, ambition and spiritual life a little differently.', hi: 'काम, महत्वाकांक्षा और आध्यात्मिक जीवन को आप दोनों थोड़ा अलग महत्व दे सकते हैं।', hinglish: 'Kaam, ambition aur spiritual life ko aap dono thoda alag importance de sakte ho.' },
    help: [{ en: 'Talking openly about career plans and how you share duties at home can help a lot.', hi: 'करियर की योजनाओं और घर की ज़िम्मेदारियाँ बाँटने पर खुलकर बात करना बहुत मदद कर सकता है।', hinglish: 'Career plans aur ghar ki zimmedariyan baantne par khulkar baat karna kaafi madad kar sakta hai.' }],
  },
  Vashya: {
    strong: { en: 'There is a natural pull between you, and you tend to respond to each other well.', hi: 'आप दोनों के बीच स्वाभाविक आकर्षण है और एक-दूसरे की बात आप अच्छे से मानते हैं।', hinglish: 'Aap dono ke beech natural attraction hai aur ek-doosre ki baat aap acche se maante ho.' },
    care: { en: 'Each of you may expect to lead; who gives way can become a quiet tug-of-war.', hi: 'दोनों नेतृत्व करना चाह सकते हैं; कौन झुके, यह चुपचाप खींचतान बन सकता है।', hinglish: 'Dono lead karna chah sakte ho; kaun jhuke, yeh chupchaap kheenchataan ban sakti hai.' },
    help: [{ en: 'Deciding together who leads in which area (money, home, family events) often helps.', hi: 'मिलकर तय करना कि किस क्षेत्र (पैसा, घर, पारिवारिक कार्यक्रम) में कौन आगे रहेगा, अक्सर मदद करता है।', hinglish: 'Milkar tay karna ki kis area (paisa, ghar, family events) mein kaun lead karega, aksar madad karta hai.' }],
  },
  Tara: {
    strong: { en: 'Your birth stars support each other; the bond tends to bring wellbeing.', hi: 'आपके जन्म नक्षत्र एक-दूसरे का साथ देते हैं; यह रिश्ता भलाई लाता है।', hinglish: 'Aapke janam nakshatra ek-doosre ka saath dete hain; yeh rishta well-being laata hai.' },
    care: { en: 'Your birth stars sit in a testing count, which asks for care about health and timing.', hi: 'आपके जन्म नक्षत्र कठिन गिनती में हैं, इसलिए स्वास्थ्य और समय का ध्यान रखना चाहिए।', hinglish: 'Aapke janam nakshatra mushkil ginti mein hain, isliye health aur timing ka dhyaan rakhna chahiye.' },
    help: [{ en: 'Choosing an auspicious muhurat for the wedding and keeping shared health routines can help.', hi: 'विवाह के लिए शुभ मुहूर्त चुनना और साथ में स्वास्थ्य की दिनचर्या रखना मदद कर सकता है।', hinglish: 'Shaadi ke liye shubh muhurat chunna aur saath mein health routine rakhna madad kar sakta hai.' }],
  },
  Yoni: {
    strong: { en: 'Physical comfort and closeness come easily between you.', hi: 'शारीरिक सहजता और निकटता आप दोनों में आसानी से आती है।', hinglish: 'Physical comfort aur closeness aap dono mein aasani se aati hai.' },
    care: { en: 'Your needs for closeness and space may differ.', hi: 'निकटता और अपनी जगह की ज़रूरत आप दोनों की अलग हो सकती है।', hinglish: 'Closeness aur apni space ki zaroorat aap dono ki alag ho sakti hai.' },
    help: [{ en: 'Patience, affection in small daily ways and honest conversation usually bring you closer over time.', hi: 'धैर्य, रोज़ की छोटी-छोटी बातों में स्नेह और ईमानदार बातचीत समय के साथ आपको करीब लाते हैं।', hinglish: 'Patience, roz ki chhoti baaton mein pyaar aur honest baatcheet waqt ke saath aapko kareeb laate hain.' }],
  },
  'Graha Maitri': {
    strong: { en: 'Your Moon-sign lords are friends: you think alike and enjoy each other\'s company.', hi: 'आपकी चंद्र राशियों के स्वामी मित्र हैं: आप एक जैसा सोचते हैं और साथ का आनंद लेते हैं।', hinglish: 'Aapki Moon signs ke lords dost hain: aap ek jaisa sochte ho aur saath enjoy karte ho.' },
    care: { en: 'You may see things from different angles, so misunderstandings can build quietly.', hi: 'आप चीज़ों को अलग नज़रिए से देख सकते हैं, इसलिए गलतफ़हमियाँ चुपचाप बढ़ सकती हैं।', hinglish: 'Aap cheezon ko alag nazariye se dekh sakte ho, isliye galatfehmiyan chupchaap badh sakti hain.' },
    help: [{ en: 'A weekly unhurried talk, and asking "what did you mean?" before reacting, often helps a lot.', hi: 'हफ़्ते में एक बार आराम से बात करना और प्रतिक्रिया से पहले "आपका मतलब क्या था?" पूछना अक्सर बहुत मदद करता है।', hinglish: 'Hafte mein ek baar aaraam se baat karna aur react karne se pehle "aapka matlab kya tha?" poochna aksar bahut madad karta hai.' }],
  },
  Gana: {
    strong: { en: 'Your temperaments match; daily life together tends to feel natural.', hi: 'आपका स्वभाव मेल खाता है; साथ का रोज़मर्रा जीवन सहज लगता है।', hinglish: 'Aapka swabhav match karta hai; saath ki roz ki life natural lagti hai.' },
    care: { en: 'Your temperaments differ ({ga} and {gb}), so you may react to stress in different ways.', hi: 'आपका स्वभाव अलग है ({ga} और {gb}), इसलिए तनाव में आप अलग ढंग से प्रतिक्रिया दे सकते हैं।', hinglish: 'Aapka swabhav alag hai ({ga} aur {gb}), isliye stress mein aap alag tarah react kar sakte ho.' },
    help: [
      { en: 'Agree early on how you will handle disagreements, for example a pause before reacting.', hi: 'पहले से तय कर लें कि असहमति कैसे सुलझाएँगे, जैसे प्रतिक्रिया से पहले थोड़ा रुकना।', hinglish: 'Pehle se tay kar lo ki disagreement kaise suljhaoge, jaise react karne se pehle thoda rukna.' },
      { en: 'Traditionally, the Gana dosha is considered softer when Graha Maitri or Bhakoot is strong.', hi: 'परंपरा में, ग्रह मैत्री या भकूट अच्छा हो तो गण दोष हल्का माना जाता है।', hinglish: 'Parampara mein, Graha Maitri ya Bhakoot accha ho to Gana dosh halka maana jaata hai.' },
    ],
  },
  Bhakoot: {
    strong: { en: 'Your Moon signs sit in a supportive position for family growth and prosperity.', hi: 'आपकी चंद्र राशियाँ परिवार की प्रगति और समृद्धि के लिए अनुकूल स्थिति में हैं।', hinglish: 'Aapki Moon signs family growth aur prosperity ke liye supportive position mein hain.' },
    care: { en: 'Your Moon signs are in a {dist} relationship, which asks for care with shared finances and goals.', hi: 'आपकी चंद्र राशियाँ {dist} संबंध में हैं, इसलिए साझा धन और लक्ष्यों में सावधानी चाहिए।', hinglish: 'Aapki Moon signs {dist} relationship mein hain, isliye shared paisa aur goals mein dhyaan chahiye.' },
    help: [
      { en: 'Making a shared budget and long-term plan together can help keep things steady.', hi: 'मिलकर एक साझा बजट और लंबी योजना बनाना स्थिरता बनाए रखने में मदद कर सकता है।', hinglish: 'Milkar ek shared budget aur long-term plan banana stability banaye rakhne mein madad kar sakta hai.' },
      { en: 'Traditionally, Bhakoot dosha is considered cancelled when both Moon-sign lords are the same or friends.', hi: 'परंपरा में, दोनों चंद्र राशियों के स्वामी एक हों या मित्र हों तो भकूट दोष निरस्त माना जाता है।', hinglish: 'Parampara mein, dono Moon signs ke lord ek hon ya dost hon to Bhakoot dosh cancel maana jaata hai.' },
    ],
  },
  Nadi: {
    strong: { en: 'Different Nadis: traditionally a very good sign for health and children.', hi: 'अलग नाड़ी: परंपरा में स्वास्थ्य और संतान के लिए बहुत शुभ संकेत।', hinglish: 'Alag Nadi: parampara mein health aur bachchon ke liye bahut shubh sign.' },
    care: { en: 'You share the same Nadi, which tradition links with care for health and family planning.', hi: 'आप दोनों की नाड़ी एक है, जिसे परंपरा स्वास्थ्य और परिवार नियोजन में सावधानी से जोड़ती है।', hinglish: 'Aap dono ki Nadi ek hai, jise parampara health aur family planning mein dhyaan se jodti hai.' },
    help: [
      { en: 'Many families have a Nadi dosha nivaran puja done; it is optional and can bring peace of mind.', hi: 'कई परिवार नाड़ी दोष निवारण पूजा करवाते हैं; यह वैकल्पिक है और मन को शांति दे सकती है।', hinglish: 'Kai families Nadi dosh nivaran puja karwati hain; yeh optional hai aur mann ko shaanti de sakti hai.' },
      { en: 'Routine health check-ups for both of you before marriage are a sensible, practical step.', hi: 'विवाह से पहले दोनों की सामान्य स्वास्थ्य जाँच एक समझदारी भरा, व्यावहारिक कदम है।', hinglish: 'Shaadi se pehle dono ka routine health check-up ek samajhdaari bhara, practical step hai.' },
      { en: 'Tradition also treats Nadi dosha as cancelled in some cases, for example same nakshatra with different padas; a detailed reading can check this.', hi: 'कुछ स्थितियों में, जैसे एक नक्षत्र पर अलग पद, परंपरा नाड़ी दोष को निरस्त मानती है; विस्तृत जाँच से यह देखा जा सकता है।', hinglish: 'Kuch cases mein, jaise same nakshatra par alag pada, parampara Nadi dosh ko cancel maanti hai; detailed reading se yeh check ho sakta hai.' },
    ],
  },
};

const W: Record<string, L3> = {
  h28: { en: 'A very strong foundation', hi: 'बहुत मज़बूत नींव', hinglish: 'Bahut mazboot neenv' },
  h24: { en: 'A strong, well-supported match', hi: 'मज़बूत और अच्छे सहयोग वाला मिलान', hinglish: 'Strong aur acche support wala match' },
  h18: { en: 'A good match that grows with care', hi: 'अच्छा मिलान, जो देखभाल से और निखरता है', hinglish: 'Accha match, jo care se aur nikharta hai' },
  hLow: { en: 'A match that asks for conscious effort, and can work with understanding and the right steps', hi: 'ऐसा मिलान जो सजग प्रयास माँगता है, और समझ व सही कदमों से अच्छा चल सकता है', hinglish: 'Aisa match jo conscious effort maangta hai, aur samajh aur sahi steps se accha chal sakta hai' },
  summary: {
    en: '{a} and {b} score {total} of 36 in Guna Milan. The strongest areas are {best}. The areas to keep in mind are {weak}.',
    hi: '{a} और {b} का गुण मिलान 36 में से {total} है। सबसे मज़बूत पक्ष {best} हैं। ध्यान रखने वाले पक्ष {weak} हैं।',
    hinglish: '{a} aur {b} ka Guna Milan 36 mein se {total} hai. Sabse strong areas {best} hain. Dhyaan rakhne wale areas {weak} hain.',
  },
  summaryAll: {
    en: '{a} and {b} score {total} of 36 in Guna Milan, strong across almost every area, led by {best}.',
    hi: '{a} और {b} का गुण मिलान 36 में से {total} है, लगभग हर पक्ष में मज़बूत, विशेषकर {best}।',
    hinglish: '{a} aur {b} ka Guna Milan 36 mein se {total} hai, lagbhag har area mein strong, khaas kar {best}.',
  },
  and: { en: ' and ', hi: ' और ', hinglish: ' aur ' },
  manglikBoth: { en: 'Both are Manglik, which tradition sees as balancing out.', hi: 'दोनों मांगलिक हैं, जिसे परंपरा संतुलित मानती है।', hinglish: 'Dono Manglik hain, jise parampara balanced maanti hai.' },
  manglikNone: { en: 'Neither is Manglik, so there is no Mangal dosha to consider.', hi: 'कोई भी मांगलिक नहीं है, इसलिए मंगल दोष का विचार नहीं।', hinglish: 'Koi bhi Manglik nahi hai, isliye Mangal dosh ka sawaal nahi.' },
  manglikOne: { en: '{who} is Manglik and the other is not.', hi: '{who} मांगलिक हैं और दूसरे नहीं।', hinglish: '{who} Manglik hain aur doosre nahi.' },
  manglikHelp1: { en: 'Tradition lists several cancellations (for example Mars in its own sign or exalted, or the age of both partners); a detailed check often shows the effect is milder.', hi: 'परंपरा में कई परिहार बताए गए हैं (जैसे मंगल स्वराशि या उच्च में, या दोनों की आयु); विस्तृत जाँच से अक्सर असर हल्का दिखता है।', hinglish: 'Parampara mein kai cancellations hain (jaise Mangal apni rashi ya uchch mein, ya dono ki age); detailed check se aksar asar halka dikhta hai.' },
  manglikHelp2: { en: 'If the family wishes, a Mangal shanti puja or Hanuman worship on Tuesdays is commonly done and can bring peace of mind.', hi: 'अगर परिवार चाहे, तो मंगल शांति पूजा या मंगलवार को हनुमान पूजा आम तौर पर की जाती है और मन को शांति दे सकती है।', hinglish: 'Agar family chahe, to Mangal shanti puja ya Mangalvaar ko Hanuman puja aam taur par ki jaati hai aur mann ko shaanti de sakti hai.' },
  bhakootCancelled: { en: 'Good news here: your Moon-sign lords are friends (Graha Maitri {gm}/5), which tradition counts as cancelling this Bhakoot dosha.', hi: 'यहाँ अच्छी बात यह है कि आपकी चंद्र राशियों के स्वामी मित्र हैं (ग्रह मैत्री {gm}/5), जिसे परंपरा इस भकूट दोष का परिहार मानती है।', hinglish: 'Yahan acchi baat yeh hai ki aapki Moon signs ke lord dost hain (Graha Maitri {gm}/5), jise parampara is Bhakoot dosh ka cancellation maanti hai.' },
  ganaSoftened: { en: 'Here Graha Maitri is strong ({gm}/5), which tradition sees as softening this Gana dosha.', hi: 'यहाँ ग्रह मैत्री अच्छी है ({gm}/5), जिसे परंपरा इस गण दोष को हल्का करने वाला मानती है।', hinglish: 'Yahan Graha Maitri acchi hai ({gm}/5), jise parampara is Gana dosh ko halka karne wala maanti hai.' },
  bestA: { en: 'Build on your strongest area, {best}: make time for what already works between you.', hi: 'अपने सबसे मज़बूत पक्ष, {best}, को आधार बनाएँ: जो पहले से अच्छा है उसके लिए समय निकालें।', hinglish: 'Apne sabse strong area, {best}, ko base banao: jo pehle se accha hai uske liye time nikalo.' },
  bestB: { en: 'Give extra attention to {weak}; the steps listed there can help you both.', hi: '{weak} पर विशेष ध्यान दें; वहाँ दिए गए कदम आप दोनों की मदद कर सकते हैं।', hinglish: '{weak} par khaas dhyaan do; wahan diye gaye steps aap dono ki madad kar sakte hain.' },
  bestC: { en: 'For a major decision such as marriage, a detailed reading of both full charts (including the 7th house and Navamsa) gives a fuller picture than Guna Milan alone.', hi: 'विवाह जैसे बड़े निर्णय के लिए दोनों की पूरी कुंडली (सप्तम भाव और नवांश सहित) का विस्तृत अध्ययन केवल गुण मिलान से ज़्यादा पूरी तस्वीर देता है।', hinglish: 'Shaadi jaise bade decision ke liye dono ki poori kundli (7th house aur Navamsa ke saath) ki detailed reading sirf Guna Milan se zyada poori picture deti hai.' },
  note: { en: 'Compatibility in astrology is one lens. Respect, communication and shared values shape a relationship most, and no reading can guarantee an outcome.', hi: 'ज्योतिष में अनुकूलता एक दृष्टिकोण है। सम्मान, बातचीत और साझा मूल्य रिश्ते को सबसे ज़्यादा आकार देते हैं, और कोई भी विश्लेषण परिणाम की गारंटी नहीं दे सकता।', hinglish: 'Astrology mein compatibility ek nazariya hai. Respect, baatcheet aur shared values rishte ko sabse zyada shape dete hain, aur koi bhi reading result ki guarantee nahi de sakti.' },
  synLove: { en: 'Love and affection', hi: 'प्रेम और स्नेह', hinglish: 'Pyaar aur affection' },
  synCommunication: { en: 'Communication', hi: 'बातचीत', hinglish: 'Baatcheet' },
  synStability: { en: 'Stability', hi: 'स्थिरता', hinglish: 'Stability' },
  synPassion: { en: 'Passion', hi: 'जुनून', hinglish: 'Passion' },
  synStrong: { en: '{c} is a clear strength between you ({s}%).', hi: '{c} आप दोनों के बीच स्पष्ट रूप से मज़बूत है ({s}%)।', hinglish: '{c} aap dono ke beech clearly strong hai ({s}%).' },
  synCare: { en: '{c} needs a little more effort ({s}%); small daily habits can strengthen it.', hi: '{c} में थोड़ी अधिक मेहनत चाहिए ({s}%); रोज़ की छोटी आदतें इसे मज़बूत कर सकती हैं।', hinglish: '{c} mein thodi zyada mehnat chahiye ({s}%); roz ki chhoti aadatein ise strong kar sakti hain.' },
  rows: { en: 'Moon sign|Nakshatra|Gana|Nadi|Yoni|Lagna|Venus (love style)|Mars (drive)|Manglik', hi: 'चंद्र राशि|नक्षत्र|गण|नाड़ी|योनि|लग्न|शुक्र (प्रेम शैली)|मंगल (ऊर्जा)|मांगलिक', hinglish: 'Moon sign|Nakshatra|Gana|Nadi|Yoni|Lagna|Shukra (love style)|Mangal (energy)|Manglik' },
  yes: { en: 'Yes', hi: 'हाँ', hinglish: 'Haan' }, no: { en: 'No', hi: 'नहीं', hinglish: 'Nahi' }, unknown: { en: 'unknown', hi: 'अज्ञात', hinglish: 'pata nahi' },
};
const BHAKOOT_DIST: Record<number, L3> = {
  2: { en: '2/12', hi: '2/12', hinglish: '2/12' }, 12: { en: '2/12', hi: '2/12', hinglish: '2/12' },
  5: { en: '5/9', hi: '5/9', hinglish: '5/9' }, 9: { en: '5/9', hi: '5/9', hinglish: '5/9' },
  6: { en: '6/8', hi: '6/8', hinglish: '6/8' }, 8: { en: '6/8', hi: '6/8', hinglish: '6/8' },
};

export interface KootaInsight { name: string; label: string; meaning: string; score: number; max: number; level: 'strong' | 'good' | 'care'; text: string; help: string[] }
export interface MatchReport {
  total: number;
  headline: string;
  summary: string;
  comparison: { label: string; a: string; b: string; same?: boolean }[];
  kootas: KootaInsight[];
  strengths: string[];
  keepInMind: string[];
  canHelp: string[];
  best: string[];
  manglik: { text: string; help: string[] };
  synastry: { score: number; lines: string[] } | null;
  note: string;
}

export function matchReport(a: NatalChart, b: NatalChart, nameA: string, nameB: string, mode: AstroMode, lang: Lang): MatchReport {
  const g = gunaMilan(personFromChart(a), personFromChart(b));
  const first = (n: string) => n.trim().split(/\s+/)[0] || n;
  const A = first(nameA), B = first(nameB);
  const sn = (i: number) => signName(i, lang, 'vedic');
  const kootas: KootaInsight[] = g.kootas.map((k) => {
    const lbl = kootaLabel(k.name, lang);
    const ratio = k.score / k.max;
    const level: KootaInsight['level'] = ratio >= 0.99 ? 'strong' : ratio >= 0.5 ? 'good' : 'care';
    const kt = KOOTA[k.name];
    const ganas = k.name === 'Gana' ? k.detail.split(' and ').map((x) => GANA_NAME[x]?.[lang] ?? x) : [];
    const dist = k.name === 'Bhakoot' ? Number((/(\d+)\//.exec(k.detail) ?? [])[1]) : 0;
    const text = level === 'care'
      ? fmt(L(kt.care, lang), { ga: ganas[0] ?? '', gb: ganas[1] ?? '', dist: BHAKOOT_DIST[dist]?.[lang] ?? '' })
      : L(kt.strong, lang);
    let help = level === 'care' ? kt.help.map((h) => L(h, lang)) : [];
    const gm = g.kootas.find((x) => x.name === 'Graha Maitri')!.score;
    if (level === 'care' && gm >= 4 && k.name === 'Bhakoot') help = [L(kt.help[0], lang), fmt(L(W.bhakootCancelled, lang), { gm })];
    if (level === 'care' && gm >= 4 && k.name === 'Gana') help = [L(kt.help[0], lang), fmt(L(W.ganaSoftened, lang), { gm })];
    return { name: k.name, label: lbl.name, meaning: lbl.meaning, score: k.score, max: k.max, level, text, help };
  });
  // Rank by contribution: strong areas by score, care areas by what is missing.
  const strongK = kootas.filter((k) => k.level !== 'care').sort((x, y) => y.score - x.score);
  const careK = kootas.filter((k) => k.level === 'care').sort((x, y) => (y.max - y.score) - (x.max - x.score));
  const join = (xs: string[]) => xs.join(L(W.and, lang));
  const best = join(strongK.slice(0, 2).map((k) => k.label));
  const weak = join(careK.slice(0, 2).map((k) => k.label));
  const headline = L(g.total >= 28 ? W.h28 : g.total >= 24 ? W.h24 : g.total >= 18 ? W.h18 : W.hLow, lang);
  const summary = careK.length ? fmt(L(W.summary, lang), { a: A, b: B, total: g.total, best, weak }) : fmt(L(W.summaryAll, lang), { a: A, b: B, total: g.total, best });

  // Side-by-side comparison
  const nkA = a.vedic.nakshatra, nkB = b.vedic.nakshatra;
  const yn = (v: boolean) => L(v ? W.yes : W.no, lang);
  const venus = (c: NatalChart) => signName(c.western.planets.find((p) => p.id === 'Venus')!.sign, lang, 'western');
  const mars = (c: NatalChart) => sn(c.vedic.planets.find((p) => p.id === 'Mars')!.sign);
  const gk = g.kootas;
  const detail = (n: string) => gk.find((k) => k.name === n)!.detail.split(' and ');
  const rowsL = L(W.rows, lang).split('|');
  const ganaD = detail('Gana').map((x) => GANA_NAME[x]?.[lang] ?? x);
  const nadiD = detail('Nadi'), yoniD = detail('Yoni');
  const comparison = [
    { label: rowsL[0], a: sn(a.vedic.rashi), b: sn(b.vedic.rashi) },
    { label: rowsL[1], a: `${nakshatraName(nkA.index, lang)} ${nkA.pada}`, b: `${nakshatraName(nkB.index, lang)} ${nkB.pada}` },
    { label: rowsL[2], a: ganaD[0], b: ganaD[1] },
    { label: rowsL[3], a: nadiD[0], b: nadiD[1] },
    { label: rowsL[4], a: yoniD[0], b: yoniD[1] },
    { label: rowsL[5], a: a.vedic.lagnaSign !== null ? sn(a.vedic.lagnaSign) : L(W.unknown, lang), b: b.vedic.lagnaSign !== null ? sn(b.vedic.lagnaSign) : L(W.unknown, lang) },
    { label: rowsL[6], a: venus(a), b: venus(b) },
    { label: rowsL[7], a: mars(a), b: mars(b) },
    { label: rowsL[8], a: yn(g.manglik.a), b: yn(g.manglik.b) },
  ].map((r) => ({ ...r, same: r.a === r.b }));

  // Manglik
  const manglik = g.manglik.compatible
    ? { text: L(g.manglik.a ? W.manglikBoth : W.manglikNone, lang), help: [] as string[] }
    : { text: fmt(L(W.manglikOne, lang), { who: g.manglik.a ? A : B }), help: [L(W.manglikHelp1, lang), L(W.manglikHelp2, lang)] };

  // Western synastry
  let syn: MatchReport['synastry'] = null;
  const strengths = strongK.map((k) => `${k.label}: ${k.text}`);
  const keepInMind = careK.map((k) => `${k.label}: ${k.text}`);
  if (mode !== 'vedic') {
    const s = synastry(a, b);
    const cname = (n: string) => L(W[`syn${n}`] ?? { en: n, hi: n, hinglish: n }, lang);
    const lines: string[] = [];
    for (const c of s.categories) {
      if (c.score >= 62) { const l = fmt(L(W.synStrong, lang), { c: cname(c.name), s: c.score }); lines.push(l); strengths.push(l); }
      else if (c.score < 45) { const l = fmt(L(W.synCare, lang), { c: cname(c.name), s: c.score }); lines.push(l); keepInMind.push(l); }
    }
    syn = { score: s.score, lines };
  }
  if (!g.manglik.compatible) keepInMind.push(manglik.text);
  const canHelp = [...careK.flatMap((k) => k.help.slice(0, 2)), ...manglik.help];
  const bestSteps = [
    best ? fmt(L(W.bestA, lang), { best }) : '',
    weak ? fmt(L(W.bestB, lang), { weak }) : '',
    L(W.bestC, lang),
  ].filter(Boolean);

  return {
    total: g.total, headline, summary, comparison, kootas, strengths, keepInMind, canHelp, best: bestSteps, manglik,
    synastry: syn, note: L(W.note, lang),
  };
}

/** For prompts and offline answers: the report as text. */
export function matchReportText(r: MatchReport): string {
  return [
    `**${r.headline}** (${r.total}/36)`, r.summary, '',
    ...r.strengths.map((s) => `- ✓ ${s}`), '',
    ...r.keepInMind.map((s) => `- ${s}`), '',
    ...r.canHelp.map((s) => `- ${s}`), '',
    ...r.best.map((s, i) => `${i + 1}. ${s}`), '', r.note,
  ].join('\n');
}
