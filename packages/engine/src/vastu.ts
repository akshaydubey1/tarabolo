// Vastu Shastra analysis: where each room sits among the eight directions and the centre (Brahmasthan),
// which placements create a dosh, how serious it is, and remedies that need no demolition.
// Rules follow the mainstream Vastu Purusha Mandala conventions used by most Indian practitioners;
// schools differ on details, so the app presents this as traditional guidance.
import type { Lang } from './i18n';

export type Dir8 = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';
export type VZone = Dir8 | 'C';
export const DIRS8: Dir8[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const VZONES: VZone[] = ['NW', 'N', 'NE', 'W', 'C', 'E', 'SW', 'S', 'SE']; // reading order of a 3×3 grid, north up

export type RoomType =
  | 'entrance' | 'kitchen' | 'masterBedroom' | 'bedroom' | 'living' | 'dining' | 'pooja' | 'toilet' | 'bathroom'
  | 'study' | 'staircase' | 'store' | 'garage' | 'balcony' | 'ohTank' | 'ugTank' | 'septic' | 'utility';
export const ROOM_TYPES: RoomType[] = [
  'entrance', 'living', 'kitchen', 'masterBedroom', 'bedroom', 'pooja', 'toilet', 'bathroom', 'dining', 'study',
  'staircase', 'store', 'garage', 'balcony', 'utility', 'ohTank', 'ugTank', 'septic',
];

export interface VastuRoom { id: string; type: RoomType; zone: VZone }
export interface VastuInput { rooms: VastuRoom[]; cuts: Dir8[]; extensions: Dir8[] }

type Tr = [string, string, string]; // en, hi, hinglish
const L = (t: Tr, lang: Lang) => t[lang === 'en' ? 0 : lang === 'hi' ? 1 : 2];
const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));

export const ROOM_NAME: Record<RoomType, Tr> = {
  entrance: ['Main entrance', 'मुख्य द्वार', 'Main darwaza'],
  living: ['Living room', 'बैठक (लिविंग रूम)', 'Living room'],
  kitchen: ['Kitchen', 'रसोई', 'Kitchen (rasoi)'],
  masterBedroom: ['Master bedroom', 'मुख्य शयनकक्ष', 'Master bedroom'],
  bedroom: ['Bedroom', 'शयनकक्ष', 'Bedroom'],
  pooja: ['Pooja room', 'पूजा घर', 'Pooja room'],
  toilet: ['Toilet', 'शौचालय', 'Toilet'],
  bathroom: ['Bathroom (no WC)', 'स्नानघर', 'Bathroom (bina toilet)'],
  dining: ['Dining', 'भोजन कक्ष', 'Dining'],
  study: ['Study / office', 'अध्ययन / ऑफ़िस', 'Study / office'],
  staircase: ['Staircase', 'सीढ़ियाँ', 'Seedhiyan'],
  store: ['Store / heavy storage', 'भंडार / भारी सामान', 'Store / bhaari saamaan'],
  garage: ['Garage / parking', 'गैराज / पार्किंग', 'Garage / parking'],
  balcony: ['Balcony / open area', 'बालकनी / खुली जगह', 'Balcony / khuli jagah'],
  utility: ['Utility / washing', 'यूटिलिटी / धुलाई', 'Utility / washing'],
  ohTank: ['Overhead water tank', 'छत की पानी की टंकी', 'Chhat ki paani tanki'],
  ugTank: ['Underground tank / borewell', 'भूमिगत टंकी / बोरवेल', 'Underground tank / borewell'],
  septic: ['Septic tank', 'सेप्टिक टैंक', 'Septic tank'],
};
export const roomName = (t: RoomType, lang: Lang) => L(ROOM_NAME[t], lang);

export const ZONE_NAME: Record<VZone, Tr> = {
  N: ['North', 'उत्तर', 'North (Uttar)'],
  NE: ['North-East (Ishanya)', 'उत्तर-पूर्व (ईशान)', 'North-East (Ishaan)'],
  E: ['East', 'पूर्व', 'East (Purv)'],
  SE: ['South-East (Agneya)', 'दक्षिण-पूर्व (आग्नेय)', 'South-East (Agneya)'],
  S: ['South', 'दक्षिण', 'South (Dakshin)'],
  SW: ['South-West (Nairutya)', 'दक्षिण-पश्चिम (नैऋत्य)', 'South-West (Nairutya)'],
  W: ['West', 'पश्चिम', 'West (Paschim)'],
  NW: ['North-West (Vayavya)', 'उत्तर-पश्चिम (वायव्य)', 'North-West (Vayavya)'],
  C: ['Centre (Brahmasthan)', 'मध्य (ब्रह्मस्थान)', 'Centre (Brahmasthan)'],
};
export const zoneName = (z: VZone, lang: Lang) => L(ZONE_NAME[z], lang);
export const ZONE_SHORT: Record<VZone, Tr> = {
  N: ['N', 'उ', 'N'], NE: ['NE', 'ई', 'NE'], E: ['E', 'पू', 'E'], SE: ['SE', 'आ', 'SE'], S: ['S', 'द', 'S'],
  SW: ['SW', 'नै', 'SW'], W: ['W', 'प', 'W'], NW: ['NW', 'वा', 'NW'], C: ['C', 'ब्र', 'C'],
};

/** What each zone governs, its element and the colours that strengthen it. */
export const ZONE_INFO: Record<VZone, { governs: Tr; element: Tr; colors: Tr; keep: Tr }> = {
  N: { governs: ['wealth and career opportunities (Kubera)', 'धन और करियर के अवसर (कुबेर)', 'paisa aur career opportunities (Kuber)'],
    element: ['Water', 'जल', 'Jal (water)'], colors: ['green, blue', 'हरा, नीला', 'green, blue'],
    keep: ['open, light, with plants or a water feature', 'खुला, हल्का, पौधे या जल-तत्व के साथ', 'open aur halka, plants ya water feature ke saath'] },
  NE: { governs: ['clarity, health and spiritual growth (Ishanya)', 'स्पष्टता, स्वास्थ्य और आध्यात्मिक उन्नति (ईशान)', 'clarity, health aur spiritual growth (Ishaan)'],
    element: ['Water and space', 'जल और आकाश', 'Jal aur aakash'], colors: ['white, light yellow', 'सफ़ेद, हल्का पीला', 'white, light yellow'],
    keep: ['the lightest, lowest and cleanest part of the home', 'घर का सबसे हल्का, नीचा और साफ़ हिस्सा', 'ghar ka sabse halka, neecha aur saaf hissa'] },
  E: { governs: ['health, social connections and growth (Surya, Indra)', 'स्वास्थ्य, सामाजिक संबंध और प्रगति (सूर्य, इंद्र)', 'health, social connections aur growth (Surya, Indra)'],
    element: ['Air and sunlight', 'वायु और सूर्य-प्रकाश', 'Hawa aur dhoop'], colors: ['green, light blue', 'हरा, हल्का नीला', 'green, light blue'],
    keep: ['open to morning sunlight with windows', 'सुबह की धूप के लिए खिड़कियों के साथ खुला', 'subah ki dhoop ke liye windows ke saath open'] },
  SE: { governs: ['cash flow, energy and vitality (Agni)', 'धन-प्रवाह, ऊर्जा और जोश (अग्नि)', 'cash flow, energy aur josh (Agni)'],
    element: ['Fire', 'अग्नि', 'Agni (fire)'], colors: ['orange, red, pink', 'नारंगी, लाल, गुलाबी', 'orange, red, pink'],
    keep: ['for the stove, electrical equipment and the inverter', 'चूल्हे, बिजली के उपकरणों और इन्वर्टर के लिए', 'stove, electricals aur inverter ke liye'] },
  S: { governs: ['fame, rest and strength (Yama)', 'यश, विश्राम और शक्ति (यम)', 'naam, aaraam aur strength (Yama)'],
    element: ['Fire and earth', 'अग्नि और पृथ्वी', 'Agni aur prithvi'], colors: ['red, maroon', 'लाल, मैरून', 'red, maroon'],
    keep: ['closed and heavier, with thicker walls', 'बंद और भारी, मोटी दीवारों के साथ', 'band aur bhaari, moti deewaron ke saath'] },
  SW: { governs: ['stability, relationships and the head of the family (Nairutya, Pitru)', 'स्थिरता, संबंध और घर के मुखिया (नैऋत्य, पितृ)', 'stability, rishte aur ghar ke mukhiya (Nairutya, Pitru)'],
    element: ['Earth', 'पृथ्वी', 'Prithvi (earth)'], colors: ['yellow, brown, beige', 'पीला, भूरा, बेज', 'yellow, brown, beige'],
    keep: ['the heaviest and highest part of the home', 'घर का सबसे भारी और ऊँचा हिस्सा', 'ghar ka sabse bhaari aur ooncha hissa'] },
  W: { governs: ['gains, savings and children (Varuna)', 'लाभ, बचत और संतान (वरुण)', 'gains, savings aur bachche (Varun)'],
    element: ['Space and metal', 'आकाश और धातु', 'Aakash aur dhaatu'], colors: ['white, grey, silver', 'सफ़ेद, स्लेटी, चाँदी', 'white, grey, silver'],
    keep: ['moderately heavy, good for dining and children', 'मध्यम भारी, भोजन और बच्चों के लिए अच्छा', 'medium bhaari, dining aur bachchon ke liye accha'] },
  NW: { governs: ['support, movement and relations with others (Vayu)', 'सहयोग, गतिशीलता और दूसरों से संबंध (वायु)', 'support, movement aur logon se rishte (Vayu)'],
    element: ['Air', 'वायु', 'Vayu (air)'], colors: ['white, cream, light grey', 'सफ़ेद, क्रीम, हल्का स्लेटी', 'white, cream, light grey'],
    keep: ['airy, good for guests and moving goods', 'हवादार, मेहमानों और आने-जाने वाले सामान के लिए', 'hawadaar, guests aur aate-jaate saamaan ke liye'] },
  C: { governs: ['the balance of the whole home (Brahma)', 'पूरे घर का संतुलन (ब्रह्मा)', 'poore ghar ka balance (Brahma)'],
    element: ['Space', 'आकाश', 'Aakash (space)'], colors: ['white, cream', 'सफ़ेद, क्रीम', 'white, cream'],
    keep: ['open, light and free of heavy objects, toilets and stairs', 'खुला, हल्का, भारी सामान, शौचालय और सीढ़ियों से मुक्त', 'open aur halka, bhaari saamaan, toilet aur seedhiyon se free'] },
};

type Rule = { ideal: VZone[]; ok: VZone[]; avoid: VZone[]; severe: VZone[]; weight: number };
/** Unlisted zones are neutral. */
export const VASTU_RULES: Record<RoomType, Rule> = {
  entrance: { ideal: ['N', 'NE', 'E'], ok: ['NW', 'W'], avoid: ['S', 'SE'], severe: ['SW'], weight: 1.5 },
  kitchen: { ideal: ['SE'], ok: ['NW'], avoid: ['N', 'SW', 'C'], severe: ['NE'], weight: 1.3 },
  masterBedroom: { ideal: ['SW'], ok: ['S', 'W'], avoid: ['SE', 'C'], severe: ['NE'], weight: 1.3 },
  bedroom: { ideal: ['W', 'S', 'NW'], ok: ['SW', 'E', 'N'], avoid: ['SE', 'C'], severe: ['NE'], weight: 0.8 },
  living: { ideal: ['N', 'E', 'NE'], ok: ['NW', 'W', 'C'], avoid: ['SW'], severe: [], weight: 0.7 },
  dining: { ideal: ['W', 'E'], ok: ['N', 'S', 'NW', 'C'], avoid: [], severe: [], weight: 0.5 },
  pooja: { ideal: ['NE'], ok: ['E', 'N', 'C'], avoid: ['S', 'SE', 'W'], severe: ['SW'], weight: 1 },
  toilet: { ideal: ['NW', 'W'], ok: ['S', 'SE'], avoid: ['N', 'E'], severe: ['NE', 'SW', 'C'], weight: 1.2 },
  bathroom: { ideal: ['E', 'N'], ok: ['NW', 'W', 'NE'], avoid: ['SE'], severe: ['SW', 'C'], weight: 0.6 },
  study: { ideal: ['W', 'E', 'N', 'NE'], ok: ['NW', 'SW'], avoid: ['SE'], severe: [], weight: 0.6 },
  staircase: { ideal: ['S', 'W', 'SW'], ok: ['SE', 'NW'], avoid: ['N', 'E'], severe: ['NE', 'C'], weight: 1 },
  store: { ideal: ['SW', 'S', 'W'], ok: ['NW', 'SE'], avoid: ['N', 'E'], severe: ['NE', 'C'], weight: 0.7 },
  garage: { ideal: ['NW', 'SE'], ok: ['S', 'W', 'N', 'E'], avoid: ['SW'], severe: ['NE'], weight: 0.5 },
  balcony: { ideal: ['N', 'E', 'NE'], ok: ['NW'], avoid: ['S'], severe: ['SW'], weight: 0.5 },
  utility: { ideal: ['NW', 'SE'], ok: ['W', 'S'], avoid: ['N', 'E'], severe: ['NE'], weight: 0.4 },
  ohTank: { ideal: ['SW', 'W'], ok: ['S', 'NW'], avoid: ['E', 'C'], severe: ['NE', 'SE'], weight: 0.8 },
  ugTank: { ideal: ['NE', 'N', 'E'], ok: ['W'], avoid: ['NW', 'C'], severe: ['SW', 'SE', 'S'], weight: 0.9 },
  septic: { ideal: ['NW', 'W'], ok: ['S'], avoid: ['N', 'E', 'SE'], severe: ['NE', 'SW', 'C'], weight: 0.9 },
};

export type Verdict = 'ideal' | 'ok' | 'neutral' | 'avoid' | 'severe';
export function verdictFor(type: RoomType, zone: VZone): Verdict {
  const r = VASTU_RULES[type];
  if (r.ideal.includes(zone)) return 'ideal';
  if (r.ok.includes(zone)) return 'ok';
  if (r.severe.includes(zone)) return 'severe';
  if (r.avoid.includes(zone)) return 'avoid';
  return 'neutral';
}

const CUT_WEIGHT: Record<Dir8, number> = { NE: 15, SW: 12, SE: 8, NW: 6, N: 4, E: 4, S: 3, W: 3 };
const EXT_WEIGHT: Record<Dir8, number> = { NE: -4, N: -2, E: -2, SW: 10, SE: 7, NW: 4, S: 4, W: 3 };

// ---------- remedies ----------
const ROOM_FIX: Record<RoomType, Tr[]> = {
  entrance: [
    ['Keep the door well lit, clean and in good repair; no shoe pile or dustbin at the door.', 'दरवाज़े पर अच्छी रोशनी रखें, साफ़ और ठीक हालत में रखें; दरवाज़े पर जूतों का ढेर या कूड़ेदान न रखें।', 'Darwaze par acchi roshni rakho, saaf aur theek haalat mein rakho; jooton ka dher ya dustbin wahan mat rakho.'],
    ['Add a raised threshold (dehleez) and a brass strip along it, a common Vastu correction.', 'ऊँची देहलीज़ बनवाएँ और उस पर पीतल की पट्टी लगाएँ, यह वास्तु का प्रचलित उपाय है।', 'Oonchi dehleez banwao aur uspe brass ki patti lagao, yeh common Vastu upay hai.'],
    ['Place auspicious symbols (Om, Swastik) or a toran on the door; use a North or East door for daily use if you have one.', 'दरवाज़े पर ॐ, स्वस्तिक या तोरण लगाएँ; अगर उत्तर या पूर्व में कोई दरवाज़ा है तो रोज़ उसी का उपयोग करें।', 'Darwaze par Om, Swastik ya toran lagao; agar North ya East mein koi darwaza hai to roz wahi use karo.'],
  ],
  kitchen: [
    ['Move the stove to the South-East corner of the kitchen and cook facing East.', 'चूल्हा रसोई के दक्षिण-पूर्व कोने में रखें और पूर्व की ओर मुँह करके खाना बनाएँ।', 'Stove ko kitchen ke South-East corner mein rakho aur East ki taraf face karke khana banao.'],
    ['Keep water (sink, filter) and the stove apart, not on the same line.', 'पानी (सिंक, फ़िल्टर) और चूल्हा अलग रखें, एक सीध में न हों।', 'Paani (sink, filter) aur stove alag rakho, ek line mein nahi.'],
    ['Use warm colours like orange, pink or terracotta in the kitchen.', 'रसोई में नारंगी, गुलाबी या टेराकोटा जैसे गर्म रंग रखें।', 'Kitchen mein orange, pink ya terracotta jaise warm colours use karo.'],
  ],
  masterBedroom: [
    ['Sleep with your head to the South (East is second best); never to the North.', 'सिर दक्षिण की ओर करके सोएँ (पूर्व दूसरा विकल्प); उत्तर की ओर कभी नहीं।', 'Sir South ki taraf karke so (East doosra option); North ki taraf kabhi nahi.'],
    ['Place the bed in the South-West part of the room, against a solid wall.', 'पलंग कमरे के दक्षिण-पश्चिम हिस्से में, ठोस दीवार से सटाकर रखें।', 'Bed ko kamre ke South-West hisse mein, solid wall se lagakar rakho.'],
    ['Avoid a mirror facing the bed; use earthy tones like beige or light brown.', 'पलंग के सामने दर्पण न रखें; बेज या हल्के भूरे जैसे मिट्टी के रंग रखें।', 'Bed ke saamne mirror mat rakho; beige ya light brown jaise earthy colours rakho.'],
  ],
  bedroom: [
    ['Sleep with your head to the South or East.', 'सिर दक्षिण या पूर्व की ओर करके सोएँ।', 'Sir South ya East ki taraf karke so.'],
    ['Keep the bed in the South or West part of the room and avoid mirrors facing it.', 'पलंग कमरे के दक्षिण या पश्चिम हिस्से में रखें, उसके सामने दर्पण न हो।', 'Bed ko kamre ke South ya West hisse mein rakho, saamne mirror na ho.'],
  ],
  living: [
    ['Put heavy sofas and cabinets on the South and West walls; keep the North and East sides lighter.', 'भारी सोफ़ा और अलमारियाँ दक्षिण और पश्चिम दीवारों पर रखें; उत्तर और पूर्व हल्के रखें।', 'Bhaari sofa aur cabinets South aur West walls par rakho; North aur East halke rakho.'],
    ['Sit facing North or East when hosting.', 'मेहमानों के साथ बैठते समय उत्तर या पूर्व की ओर मुँह रखें।', 'Guests ke saath baithte waqt North ya East ki taraf face karo.'],
  ],
  dining: [
    ['Place the table in the West part of the room and eat facing East or North.', 'मेज़ कमरे के पश्चिम हिस्से में रखें और पूर्व या उत्तर की ओर मुँह करके भोजन करें।', 'Table ko kamre ke West hisse mein rakho aur East ya North face karke khana khao.'],
  ],
  pooja: [
    ['Place idols so you face East (or North) while praying; keep the room clean and uncluttered.', 'मूर्तियाँ ऐसे रखें कि पूजा करते समय आपका मुँह पूर्व (या उत्तर) की ओर हो; कमरा साफ़ और खाली रखें।', 'Murtiyan aise rakho ki pooja karte waqt aapka face East (ya North) ho; room saaf aur khaali rakho.'],
    ['Never place the mandir under the stairs or against a toilet wall.', 'मंदिर को सीढ़ियों के नीचे या शौचालय की दीवार से सटाकर कभी न रखें।', 'Mandir ko seedhiyon ke neeche ya toilet ki deewar se lagakar kabhi mat rakho.'],
  ],
  toilet: [
    ['Keep the toilet door closed and the seat lid down.', 'शौचालय का दरवाज़ा बंद और सीट का ढक्कन नीचे रखें।', 'Toilet ka darwaza band aur seat ka lid neeche rakho.'],
    ['Keep a bowl of sea salt (rock salt) in a corner and change it weekly.', 'एक कोने में समुद्री नमक (सेंधा नमक) की कटोरी रखें और हर सप्ताह बदलें।', 'Ek corner mein sea salt (sendha namak) ki katori rakho aur har hafte badlo.'],
    ['Ensure strong ventilation (exhaust fan), bright light and light colours.', 'अच्छा वेंटिलेशन (एग्ज़ॉस्ट फ़ैन), तेज़ रोशनी और हल्के रंग रखें।', 'Accha ventilation (exhaust fan), tez roshni aur light colours rakho.'],
  ],
  bathroom: [
    ['Keep it dry and well ventilated, with light colours.', 'इसे सूखा, हवादार और हल्के रंगों वाला रखें।', 'Isko sookha, hawadaar aur light colours wala rakho.'],
  ],
  study: [
    ['Sit facing North or East while studying or working; keep the desk in the South or West part of the room.', 'पढ़ते या काम करते समय उत्तर या पूर्व की ओर मुँह रखें; मेज़ कमरे के दक्षिण या पश्चिम हिस्से में रखें।', 'Padhte ya kaam karte waqt North ya East face karo; desk kamre ke South ya West hisse mein rakho.'],
  ],
  staircase: [
    ['Keep the staircase well lit and clean; nothing stored and no mandir under it.', 'सीढ़ियों पर अच्छी रोशनी और सफ़ाई रखें; उनके नीचे सामान या मंदिर न रखें।', 'Seedhiyon par acchi roshni aur safai rakho; neeche saamaan ya mandir mat rakho.'],
    ['Balance the weight: keep the South-West of the home heavier with tall furniture or heavy planters.', 'वज़न संतुलित करें: घर के दक्षिण-पश्चिम में ऊँचा फ़र्नीचर या भारी गमले रखकर उसे भारी बनाएँ।', 'Weight balance karo: ghar ke South-West mein ooncha furniture ya bhaari gamle rakhkar use bhaari banao.'],
  ],
  store: [
    ['Move heavy storage to the South and West walls; keep the North-East empty.', 'भारी सामान दक्षिण और पश्चिम दीवारों की ओर ले जाएँ; उत्तर-पूर्व खाली रखें।', 'Bhaari saamaan South aur West walls ki taraf le jao; North-East khaali rakho.'],
  ],
  garage: [
    ['Keep it clean and park vehicles facing North or East.', 'इसे साफ़ रखें और गाड़ियाँ उत्तर या पूर्व की ओर मुँह करके खड़ी करें।', 'Isko saaf rakho aur gaadiyan North ya East face karke park karo.'],
  ],
  balcony: [
    ['Keep it light: small plants and seating, no heavy pots or junk.', 'इसे हल्का रखें: छोटे पौधे और बैठक, भारी गमले या कबाड़ नहीं।', 'Isko halka rakho: chhote plants aur seating, bhaari gamle ya kabaad nahi.'],
  ],
  utility: [
    ['Place the washing machine in the North-West or South-East corner.', 'वॉशिंग मशीन उत्तर-पश्चिम या दक्षिण-पूर्व कोने में रखें।', 'Washing machine North-West ya South-East corner mein rakho.'],
  ],
  ohTank: [
    ['Raise the tank on a platform in the South-West or West of the roof when you can.', 'जब संभव हो, टंकी को छत के दक्षिण-पश्चिम या पश्चिम में ऊँचे चबूतरे पर रखें।', 'Jab ho sake, tanki ko chhat ke South-West ya West mein oonche platform par rakho.'],
    ['Keep the North and East of the roof lighter than the South and West.', 'छत का उत्तर और पूर्व भाग दक्षिण और पश्चिम से हल्का रखें।', 'Chhat ka North aur East hissa South aur West se halka rakho.'],
  ],
  ugTank: [
    ['Keep it covered, clean and leak-free; relocating it to the North-East, North or East is the only full fix.', 'इसे ढका, साफ़ और रिसाव-मुक्त रखें; पूरा समाधान इसे उत्तर-पूर्व, उत्तर या पूर्व में ले जाना ही है।', 'Isko dhaka, saaf aur leak-free rakho; poora solution ise North-East, North ya East mein shift karna hi hai.'],
  ],
  septic: [
    ['Make sure it is fully sealed and maintained; plan to shift it to the North-West or West in any rebuild.', 'सुनिश्चित करें कि यह पूरी तरह बंद और ठीक हो; किसी भी पुनर्निर्माण में इसे उत्तर-पश्चिम या पश्चिम में ले जाएँ।', 'Pakka karo ki yeh poori tarah sealed aur maintained ho; rebuild mein ise North-West ya West mein shift karo.'],
  ],
};

/** Extra remedies for the classic serious doshas. */
const SPECIAL_FIX: Partial<Record<`${RoomType}:${VZone}`, Tr[]>> = {
  'kitchen:NE': [
    ['Keep the North-East corner of the kitchen completely clear and clean, with a pot of water there.', 'रसोई का उत्तर-पूर्व कोना बिल्कुल खाली और साफ़ रखें, वहाँ पानी का एक बर्तन रखें।', 'Kitchen ka North-East corner bilkul khaali aur saaf rakho, wahan paani ka ek bartan rakho.'],
    ['Avoid red in this kitchen; use light yellow or white.', 'इस रसोई में लाल रंग न रखें; हल्का पीला या सफ़ेद रखें।', 'Is kitchen mein red colour avoid karo; light yellow ya white rakho.'],
  ],
  'toilet:NE': [
    ['Use it as little as possible; in a renovation convert it into a bathing-only room or store.', 'इसका कम से कम उपयोग करें; मरम्मत के समय इसे केवल स्नानघर या भंडार में बदल दें।', 'Isko kam se kam use karo; renovation mein ise sirf bathroom ya store bana do.'],
  ],
  'toilet:C': [
    ['A toilet in the Brahmasthan is the most serious placement; plan to relocate it in any renovation.', 'ब्रह्मस्थान में शौचालय सबसे गंभीर स्थिति है; किसी भी मरम्मत में इसे हटाने की योजना बनाएँ।', 'Brahmasthan mein toilet sabse serious placement hai; renovation mein ise shift karne ka plan banao.'],
  ],
  'toilet:SW': [
    ['Use yellow or beige tiles and keep heavy furniture on the South-West wall outside the toilet.', 'पीली या बेज टाइलें लगाएँ और शौचालय के बाहर दक्षिण-पश्चिम दीवार पर भारी फ़र्नीचर रखें।', 'Yellow ya beige tiles lagao aur toilet ke bahar South-West wall par bhaari furniture rakho.'],
  ],
  'entrance:SW': [
    ['A South-West entrance is a major dosh; if possible, use another door for daily entry and keep this one mostly closed.', 'दक्षिण-पश्चिम द्वार बड़ा दोष है; हो सके तो रोज़ आने-जाने के लिए दूसरा दरवाज़ा उपयोग करें और इसे ज़्यादातर बंद रखें।', 'South-West entrance bada dosh hai; ho sake to roz ke liye doosra darwaza use karo aur ise zyada tar band rakho.'],
  ],
  'masterBedroom:NE': [
    ['Shift the couple\'s bedroom to the South-West when you can and use this room for prayer, study or guests.', 'जब संभव हो, दंपति का शयनकक्ष दक्षिण-पश्चिम में ले जाएँ और इस कमरे को पूजा, पढ़ाई या मेहमानों के लिए उपयोग करें।', 'Jab ho sake, couple ka bedroom South-West mein shift karo aur is room ko pooja, padhai ya guests ke liye use karo.'],
  ],
  'staircase:NE': [
    ['Keep the North-East of the home as open as possible elsewhere: no clutter, plenty of light.', 'घर के उत्तर-पूर्व को बाकी जगह जितना हो सके खुला रखें: कोई कबाड़ नहीं, भरपूर रोशनी।', 'Ghar ke North-East ko baaki jagah jitna ho sake open rakho: koi clutter nahi, bharpoor roshni.'],
  ],
  'staircase:C': [
    ['Keep the area around the stairs open and bright, and never store anything under them.', 'सीढ़ियों के आसपास की जगह खुली और रोशन रखें, उनके नीचे कभी कुछ न रखें।', 'Seedhiyon ke aaspaas ki jagah open aur roshan rakho, neeche kabhi kuch mat rakho.'],
  ],
  'ugTank:SW': [
    ['Water below ground in the South-West weakens stability; balance it with heavy objects above ground in the South-West.', 'दक्षिण-पश्चिम में ज़मीन के नीचे पानी स्थिरता कमज़ोर करता है; ऊपर दक्षिण-पश्चिम में भारी चीज़ें रखकर संतुलन बनाएँ।', 'South-West mein zameen ke neeche paani stability kamzor karta hai; upar South-West mein bhaari cheezein rakhkar balance karo.'],
  ],
  'ohTank:NE': [
    ['A heavy tank in the North-East is a major dosh; move it to the South-West of the roof at the next opportunity.', 'उत्तर-पूर्व में भारी टंकी बड़ा दोष है; अगले मौके पर इसे छत के दक्षिण-पश्चिम में ले जाएँ।', 'North-East mein bhaari tanki bada dosh hai; agle mauke par ise chhat ke South-West mein shift karo.'],
  ],
};

const CUT_FIX: Record<Dir8, Tr> = {
  NE: ['Place mirrors on the North and East walls near the missing corner, keep it bright and clean, and add a small water feature.', 'कटे कोने के पास उत्तर और पूर्व दीवारों पर दर्पण लगाएँ, जगह रोशन और साफ़ रखें और छोटा जल-स्रोत (फ़व्वारा) रखें।', 'Missing corner ke paas North aur East walls par mirror lagao, jagah roshan aur saaf rakho aur chhota water feature rakho.'],
  SW: ['Make the remaining South-West heavy: tall wardrobes, heavy planters or stone; use yellow and brown tones there.', 'बचे हुए दक्षिण-पश्चिम को भारी बनाएँ: ऊँची अलमारी, भारी गमले या पत्थर; वहाँ पीले और भूरे रंग रखें।', 'Bache hue South-West ko bhaari banao: oonchi almari, bhaari gamle ya pathar; wahan yellow aur brown colours rakho.'],
  SE: ['Keep a lamp or red light burning in the South-East corner in the evening and use orange or red accents.', 'शाम को दक्षिण-पूर्व कोने में दीया या लाल बत्ती जलाएँ और नारंगी या लाल रंग का उपयोग करें।', 'Shaam ko South-East corner mein diya ya red light jalao aur orange ya red accents use karo.'],
  NW: ['Hang a metal wind chime near the North-West and keep the area airy, with white or cream colours.', 'उत्तर-पश्चिम के पास धातु की विंड चाइम लटकाएँ और जगह हवादार रखें, सफ़ेद या क्रीम रंगों के साथ।', 'North-West ke paas metal wind chime lagao aur jagah hawadaar rakho, white ya cream colours ke saath.'],
  N: ['Add green plants and a mirror on the North wall to strengthen the missing side.', 'कटे हिस्से को मज़बूत करने के लिए उत्तर दीवार पर हरे पौधे और दर्पण लगाएँ।', 'Missing side ko strong karne ke liye North wall par green plants aur mirror lagao.'],
  E: ['Keep the East side open to morning light and add green plants there.', 'पूर्व भाग को सुबह की रोशनी के लिए खुला रखें और वहाँ हरे पौधे लगाएँ।', 'East side ko subah ki roshni ke liye open rakho aur wahan green plants lagao.'],
  S: ['Strengthen the South with red or maroon accents and heavier furniture.', 'दक्षिण को लाल या मैरून रंग और भारी फ़र्नीचर से मज़बूत करें।', 'South ko red ya maroon accents aur bhaari furniture se strong karo.'],
  W: ['Strengthen the West with metal décor and white or grey tones.', 'पश्चिम को धातु की सजावट और सफ़ेद या स्लेटी रंगों से मज़बूत करें।', 'West ko metal decor aur white ya grey colours se strong karo.'],
};
const EXT_FIX: Tr = ['Keep the extended part light and uncluttered, and avoid heavy use of it; a boundary or planter line can visually square the plot.', 'बढ़े हुए हिस्से को हल्का और खाली रखें, उसका भारी उपयोग न करें; दीवार या गमलों की कतार से प्लॉट को चौकोर दिखाया जा सकता है।', 'Extended hissa halka aur khaali rakho, uska bhaari use mat karo; boundary ya gamlon ki line se plot ko square dikhaya ja sakta hai.'];

const TX = {
  why: ['Vastu places the {room} best in the {ideal}. The {zone} governs {governs}.', 'वास्तु में {room} के लिए सबसे अच्छी दिशा {ideal} है। {zone} {governs} से जुड़ी है।', 'Vastu mein {room} ke liye best disha {ideal} hai. {zone} {governs} se judi hai.'] as Tr,
  balance: ['Balance the {zone} with its element ({element}): use {colors}.', '{zone} को उसके तत्व ({element}) से संतुलित करें: {colors} रंग रखें।', '{zone} ko uske element ({element}) se balance karo: {colors} colours use karo.'] as Tr,
  cutTitle: ['Cut (missing corner) in the {zone}', '{zone} में कटा कोना', '{zone} mein cut (missing corner)'] as Tr,
  cutWhy: ['A missing {zone} weakens {governs}.', '{zone} कटा होने से {governs} कमज़ोर होता है।', '{zone} cut hone se {governs} kamzor hota hai.'] as Tr,
  extTitle: ['Extension in the {zone}', '{zone} में बढ़ा हुआ हिस्सा', '{zone} mein extension'] as Tr,
  extWhy: ['Vastu prefers a square or rectangular plot; an extension here tilts the balance away from {governs}.', 'वास्तु में चौकोर या आयताकार प्लॉट श्रेष्ठ है; यहाँ का विस्तार {governs} का संतुलन बिगाड़ता है।', 'Vastu mein square ya rectangle plot best hai; yahan ka extension {governs} ka balance bigaadta hai.'] as Tr,
  extGood: ['North-East extension: this is considered auspicious for {governs}.', 'उत्तर-पूर्व का विस्तार: इसे {governs} के लिए शुभ माना जाता है।', 'North-East extension: ise {governs} ke liye shubh maana jaata hai.'] as Tr,
  extGoodNE: ['Extension in the North-East', 'उत्तर-पूर्व में विस्तार', 'North-East mein extension'] as Tr,
  inZone: ['{room} in the {zone}', '{zone} में {room}', '{zone} mein {room}'] as Tr,
  strength: ['{room} in the {zone}: ideal.', '{zone} में {room}: आदर्श।', '{zone} mein {room}: ideal.'] as Tr,
  strengthOk: ['{room} in the {zone}: acceptable.', '{zone} में {room}: स्वीकार्य।', '{zone} mein {room}: theek hai.'] as Tr,
  noEntrance: ['Add the main entrance to get a complete analysis.', 'पूरे विश्लेषण के लिए मुख्य द्वार जोड़ें।', 'Poore analysis ke liye main entrance add karo.'] as Tr,
  or: [' or ', ' या ', ' ya '] as Tr,
  grades: {
    excellent: ['Excellent Vastu', 'उत्कृष्ट वास्तु', 'Excellent Vastu'] as Tr,
    good: ['Good Vastu, minor fixes', 'अच्छा वास्तु, छोटे सुधार', 'Accha Vastu, chhote sudhaar'] as Tr,
    care: ['Needs care', 'ध्यान देने की ज़रूरत', 'Dhyaan dene ki zaroorat'] as Tr,
    major: ['Significant Vastu dosh', 'गंभीर वास्तु दोष', 'Serious Vastu dosh'] as Tr,
  },
  sev: { high: ['Major dosh', 'बड़ा दोष', 'Bada dosh'] as Tr, medium: ['Dosh', 'दोष', 'Dosh'] as Tr, low: ['Minor', 'मामूली', 'Minor'] as Tr },
  head: { dosh: ['Vastu doshas and remedies', 'वास्तु दोष और उपाय', 'Vastu dosh aur upay'] as Tr, good: ['What is already right', 'जो पहले से सही है', 'Jo pehle se sahi hai'] as Tr,
    score: ['Vastu score: {score}/100 ({grade})', 'वास्तु स्कोर: {score}/100 ({grade})', 'Vastu score: {score}/100 ({grade})'] as Tr,
    none: ['No doshas found in what you entered.', 'आपके दिए विवरण में कोई दोष नहीं मिला।', 'Aapke diye details mein koi dosh nahi mila.'] as Tr,
    note: ['Vastu is traditional guidance. Start with the remedies that need no construction; consult a local Vastu expert before structural changes.', 'वास्तु पारंपरिक मार्गदर्शन है। पहले बिना तोड़-फोड़ वाले उपाय करें; ढाँचे में बदलाव से पहले स्थानीय वास्तु विशेषज्ञ से सलाह लें।', 'Vastu traditional guidance hai. Pehle bina tod-phod wale upay karo; structure badalne se pehle local Vastu expert se salah lo.'] as Tr },
};

export interface VastuDosh {
  id: string;
  severity: 'high' | 'medium' | 'low';
  zone: VZone;
  title: string;
  why: string;
  fixes: string[];
  penalty: number;
}
export interface VastuReport {
  score: number;
  grade: 'excellent' | 'good' | 'care' | 'major';
  gradeLabel: string;
  doshas: VastuDosh[];
  strengths: string[];
  zones: Record<VZone, { rooms: RoomType[]; worst: Verdict | null }>;
  notes: string[];
}

const ORDER: Verdict[] = ['ideal', 'ok', 'neutral', 'avoid', 'severe'];

export function analyzeVastu(input: VastuInput, lang: Lang = 'en'): VastuReport {
  const doshas: VastuDosh[] = [];
  const strengths: string[] = [];
  const zones = Object.fromEntries((['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'C'] as VZone[]).map((z) => [z, { rooms: [] as RoomType[], worst: null as Verdict | null }])) as VastuReport['zones'];
  const zn = (z: VZone) => zoneName(z, lang);
  const balance = (z: VZone) => fmt(L(TX.balance, lang), { zone: zn(z), element: L(ZONE_INFO[z].element, lang), colors: L(ZONE_INFO[z].colors, lang) });

  for (const r of input.rooms) {
    const v = verdictFor(r.type, r.zone);
    const zEntry = zones[r.zone];
    zEntry.rooms.push(r.type);
    if (!zEntry.worst || ORDER.indexOf(v) > ORDER.indexOf(zEntry.worst)) zEntry.worst = v;
    const room = roomName(r.type, lang);
    const rule = VASTU_RULES[r.type];
    if (v === 'ideal') { strengths.push(fmt(L(TX.strength, lang), { room, zone: zn(r.zone) })); continue; }
    if (v === 'ok') { strengths.push(fmt(L(TX.strengthOk, lang), { room, zone: zn(r.zone) })); continue; }
    const base = v === 'severe' ? 14 : v === 'avoid' ? 8 : 3;
    const penalty = Math.round(base * rule.weight * 10) / 10;
    const special = SPECIAL_FIX[`${r.type}:${r.zone}`] ?? [];
    const fixes = [...ROOM_FIX[r.type], ...special].map((t) => L(t, lang));
    if (v !== 'neutral') fixes.push(balance(r.zone));
    doshas.push({
      id: `${r.id}`,
      severity: v === 'severe' ? 'high' : v === 'avoid' ? 'medium' : 'low',
      zone: r.zone,
      title: fmt(L(TX.inZone, lang), { room, zone: zn(r.zone) }),
      why: fmt(L(TX.why, lang), { room, ideal: rule.ideal.map(zn).join(L(TX.or, lang)), zone: zn(r.zone), governs: L(ZONE_INFO[r.zone].governs, lang) }),
      fixes: v === 'neutral' ? fixes.slice(0, 1) : fixes,
      penalty,
    });
  }

  for (const c of input.cuts) {
    const w = CUT_WEIGHT[c];
    doshas.push({
      id: `cut-${c}`, severity: w >= 12 ? 'high' : w >= 6 ? 'medium' : 'low', zone: c,
      title: fmt(L(TX.cutTitle, lang), { zone: zn(c) }),
      why: fmt(L(TX.cutWhy, lang), { zone: zn(c), governs: L(ZONE_INFO[c].governs, lang) }),
      fixes: [L(CUT_FIX[c], lang), balance(c)], penalty: w,
    });
  }
  for (const e of input.extensions) {
    const w = EXT_WEIGHT[e];
    if (w < 0) { strengths.push(fmt(L(TX.extGood, lang), { governs: L(ZONE_INFO.NE.governs, lang) })); continue; }
    doshas.push({
      id: `ext-${e}`, severity: w >= 10 ? 'high' : w >= 5 ? 'medium' : 'low', zone: e,
      title: fmt(L(TX.extTitle, lang), { zone: zn(e) }),
      why: fmt(L(TX.extWhy, lang), { governs: L(ZONE_INFO[e].governs, lang) }),
      fixes: [L(EXT_FIX, lang), balance(e)], penalty: w,
    });
  }

  const bonus = input.extensions.reduce((s, e) => s + Math.max(0, -EXT_WEIGHT[e]), 0);
  const total = doshas.reduce((s, d) => s + d.penalty, 0);
  const score = Math.max(5, Math.min(100, Math.round(100 - total + bonus)));
  const grade: VastuReport['grade'] = score >= 85 ? 'excellent' : score >= 70 ? 'good' : score >= 50 ? 'care' : 'major';
  doshas.sort((a, b) => b.penalty - a.penalty);
  const notes: string[] = [];
  if (!input.rooms.some((r) => r.type === 'entrance')) notes.push(L(TX.noEntrance, lang));
  notes.push(L(TX.head.note, lang));
  return { score, grade, gradeLabel: L(TX.grades[grade], lang), doshas, strengths, zones, notes };
}

export const severityLabel = (s: VastuDosh['severity'], lang: Lang) => L(TX.sev[s], lang);

/** Markdown-ish text for chat answers. */
export function vastuText(r: VastuReport, lang: Lang, maxDoshas = 5): string {
  const lines = [`**${fmt(L(TX.head.score, lang), { score: r.score, grade: r.gradeLabel })}**`, '', `**${L(TX.head.dosh, lang)}**`];
  if (!r.doshas.length) lines.push(`- ${L(TX.head.none, lang)}`);
  for (const d of r.doshas.slice(0, maxDoshas)) {
    lines.push(`- ${d.title} (${severityLabel(d.severity, lang)}): ${d.why}`);
    d.fixes.slice(0, 3).forEach((f) => lines.push(`  - ${f}`));
  }
  if (r.strengths.length) { lines.push('', `**${L(TX.head.good, lang)}**`); r.strengths.slice(0, 5).forEach((s) => lines.push(`- ${s}`)); }
  lines.push('', r.notes[r.notes.length - 1]);
  return lines.join('\n');
}

/** English block for the AI system prompt. */
export function vastuSummary(input: VastuInput): string {
  const r = analyzeVastu(input, 'en');
  const rooms = input.rooms.map((x) => `${ROOM_NAME[x.type][0]}: ${ZONE_NAME[x.zone][0]} (${verdictFor(x.type, x.zone)})`).join('; ');
  return [
    `HOME VASTU (computed by the app; score ${r.score}/100, ${r.gradeLabel})`,
    `Rooms: ${rooms || 'none entered'}`,
    `Cuts: ${input.cuts.join(', ') || 'none'}; extensions: ${input.extensions.join(', ') || 'none'}`,
    `Doshas (worst first): ${r.doshas.slice(0, 8).map((d) => `${d.title} [${d.severity}]`).join('; ') || 'none'}`,
  ].join('\n');
}

// ---------- drawn plans ----------
export type Cell = RoomType | 'empty' | 'outside';
export interface DrawnPlan { cols: number; rows: number; cells: Cell[]; top: Dir8 /* compass direction at the top of the drawing */ }

const DIR_ANGLE: Record<Dir8, number> = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 };
export function zoneOfPoint(x: number, y: number, cols: number, rows: number, top: Dir8): VZone {
  const dx = (x - cols / 2) / cols;
  const dy = (y - rows / 2) / rows;
  if (Math.abs(dx) < 1 / 6 && Math.abs(dy) < 1 / 6) return 'C';
  const drawAngle = (Math.atan2(dx, -dy) * 180) / Math.PI; // clockwise from up
  const compass = (((drawAngle + DIR_ANGLE[top]) % 360) + 360) % 360;
  return DIRS8[Math.round(compass / 45) % 8];
}
/** Zone of a single grid cell (cell centre). */
export const zoneOfCell = (i: number, plan: Pick<DrawnPlan, 'cols' | 'rows' | 'top'>) =>
  zoneOfPoint((i % plan.cols) + 0.5, Math.floor(i / plan.cols) + 0.5, plan.cols, plan.rows, plan.top);

/** Turns a painted grid into rooms (connected areas of one type) and cuts (missing outer regions). */
export function planToInput(plan: DrawnPlan, extensions: Dir8[] = []): VastuInput {
  const { cols, rows, cells } = plan;
  const seen = new Uint8Array(cells.length);
  const rooms: VastuRoom[] = [];
  for (let i = 0; i < cells.length; i++) {
    const t = cells[i];
    if (seen[i] || t === 'empty' || t === 'outside') continue;
    const stack = [i]; seen[i] = 1; let sx = 0, sy = 0, n = 0;
    while (stack.length) {
      const k = stack.pop()!; const x = k % cols, y = Math.floor(k / cols);
      sx += x + 0.5; sy += y + 0.5; n++;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const j = ny * cols + nx;
        if (!seen[j] && cells[j] === t) { seen[j] = 1; stack.push(j); }
      }
    }
    rooms.push({ id: `${t}-${i}`, type: t, zone: zoneOfPoint(sx / n, sy / n, cols, rows, plan.top) });
  }
  // cuts: an outer ninth of the drawing that is mostly 'outside'
  const cuts = new Set<Dir8>();
  for (let ry = 0; ry < 3; ry++) for (let rx = 0; rx < 3; rx++) {
    if (rx === 1 && ry === 1) continue;
    const x0 = Math.floor((rx * cols) / 3), x1 = Math.floor(((rx + 1) * cols) / 3);
    const y0 = Math.floor((ry * rows) / 3), y1 = Math.floor(((ry + 1) * rows) / 3);
    let out = 0, tot = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { tot++; if (cells[y * cols + x] === 'outside') out++; }
    if (tot && out / tot >= 0.5) {
      const z = zoneOfPoint((x0 + x1) / 2, (y0 + y1) / 2, cols, rows, plan.top);
      if (z !== 'C') cuts.add(z);
    }
  }
  return { rooms, cuts: [...cuts], extensions };
}

/** Validates loosely-typed data (e.g. from an AI reading a floor-plan image). */
export function sanitizeVastuInput(raw: unknown): VastuInput {
  const o = (raw ?? {}) as { rooms?: unknown[]; cuts?: unknown[]; extensions?: unknown[] };
  const isZone = (z: unknown): z is VZone => typeof z === 'string' && (VZONES as string[]).includes(z);
  const isDir = (z: unknown): z is Dir8 => typeof z === 'string' && (DIRS8 as string[]).includes(z);
  const rooms: VastuRoom[] = [];
  (Array.isArray(o.rooms) ? o.rooms : []).forEach((r, i) => {
    const x = r as { type?: unknown; zone?: unknown };
    if (typeof x.type === 'string' && (ROOM_TYPES as string[]).includes(x.type) && isZone(x.zone)) rooms.push({ id: `ai-${i}`, type: x.type as RoomType, zone: x.zone });
  });
  return {
    rooms: rooms.slice(0, 40),
    cuts: [...new Set((Array.isArray(o.cuts) ? o.cuts : []).filter(isDir))],
    extensions: [...new Set((Array.isArray(o.extensions) ? o.extensions : []).filter(isDir))],
  };
}

/** Prompt for reading a floor-plan image into rooms and zones. */
export function floorPlanPrompt(top: Dir8): string {
  return `You are a Vastu consultant reading a house floor plan image. The compass direction at the TOP of the image is ${top} (the user confirmed this; ignore any other assumption unless a north arrow in the image clearly disagrees, in which case trust the arrow).
Divide the whole built-up outline into a 3×3 grid (Vastu Purusha Mandala). Report the zone of the CENTRE of each room using compass zones N, NE, E, SE, S, SW, W, NW or C (centre ninth).
Room types allowed: ${ROOM_TYPES.join(', ')}. Use "entrance" for the main door (zone of the door position), "toilet" for any room with a WC, "bathroom" only when there is no WC, "masterBedroom" for the largest bedroom, "bedroom" for others.
Also list "cuts": outer zones (N…NW) where a large part of the rectangle is missing, and "extensions": zones that project out beyond the rectangle.
Reply with JSON only, no prose: {"rooms":[{"type":"kitchen","zone":"SE"}],"cuts":[],"extensions":[],"confidence":"high|medium|low","notes":"one short sentence"}. If the image is not a floor plan, reply {"rooms":[],"cuts":[],"extensions":[],"confidence":"low","notes":"not a floor plan"}.`;
}
