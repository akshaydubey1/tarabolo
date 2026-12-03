// Human astrologer marketplace: listings and per-minute wallet billing.
import type { Currency } from './monetization';

export interface Astrologer {
  id: string;
  name: string;
  avatar: string; // emoji placeholder; real build uses uploaded photos
  skills: ('Vedic' | 'KP' | 'Western' | 'Tarot' | 'Numerology' | 'Vastu' | 'Nadi' | 'Lal Kitab')[];
  languages: string[];
  experienceYears: number;
  rating: number;
  reviews: number;
  rate: { INR: number; USD: number; GBP: number }; // per minute
  online: boolean;
  bio: string;
  specialties: string[];
  verified: boolean;
}

// Fictional demo profiles.
export const ASTROLOGERS: Astrologer[] = [
  { id: 'a1', name: 'Acharya Devansh', avatar: '🕉️', skills: ['Vedic', 'KP'], languages: ['Hindi', 'English'], experienceYears: 18, rating: 4.9, reviews: 12840, rate: { INR: 45, USD: 0.6, GBP: 0.5 }, online: true, verified: true, bio: 'Parashari and KP specialist. Calm, practical guidance on career timing and marriage.', specialties: ['Career', 'Marriage timing', 'Dasha analysis'] },
  { id: 'a2', name: 'Meera Iyer', avatar: '🌺', skills: ['Vedic', 'Nadi'], languages: ['Tamil', 'English', 'Hindi'], experienceYears: 12, rating: 4.8, reviews: 8421, rate: { INR: 35, USD: 0.5, GBP: 0.4 }, online: true, verified: true, bio: 'Trained in Nadi tradition. Gentle, detailed readings on family and health of relationships.', specialties: ['Family', 'Relationships', 'Muhurat'] },
  { id: 'a3', name: 'Sophie Laurent', avatar: '🌙', skills: ['Western', 'Tarot'], languages: ['English', 'French'], experienceYears: 9, rating: 4.7, reviews: 3120, rate: { INR: 60, USD: 0.9, GBP: 0.75 }, online: false, verified: true, bio: 'Evolutionary astrologer and tarot reader. Focus on transits, purpose and creative blocks.', specialties: ['Life purpose', 'Transits', 'Tarot spreads'] },
  { id: 'a4', name: 'Pandit Raghav Shastri', avatar: '🔱', skills: ['Vedic', 'Vastu', 'Lal Kitab'], languages: ['Hindi', 'Sanskrit', 'English'], experienceYears: 25, rating: 4.9, reviews: 20113, rate: { INR: 99, USD: 1.2, GBP: 1.0 }, online: true, verified: true, bio: 'Fourth-generation jyotishi. Kundli Milan, Vastu for new homes and business muhurat.', specialties: ['Kundli Milan', 'Vastu', 'Business'] },
  { id: 'a5', name: 'Ananya Rao', avatar: '✨', skills: ['Numerology', 'Tarot'], languages: ['English', 'Telugu', 'Kannada'], experienceYears: 6, rating: 4.6, reviews: 1987, rate: { INR: 20, USD: 0.3, GBP: 0.25 }, online: true, verified: true, bio: 'Numerology and tarot for quick clarity on decisions. Warm, direct, no fear talk.', specialties: ['Name numerology', 'Decisions', 'Love'] },
  { id: 'a6', name: 'Dr. Vikram Sethi', avatar: '📜', skills: ['Vedic', 'Western'], languages: ['English', 'Punjabi', 'Hindi'], experienceYears: 15, rating: 4.8, reviews: 5402, rate: { INR: 75, USD: 1.0, GBP: 0.8 }, online: false, verified: true, bio: 'Bridges Vedic and Western methods. Popular with diaspora clients in the US, UK and Canada.', specialties: ['Relocation', 'Career change', 'Both systems'] },
];

export interface BillInput {
  ratePerMinute: number;
  seconds: number;
  discountPct?: number;
  freeMinutes?: number;
  commissionPct: number;
  refundIfDroppedWithinSec?: number;
  droppedByPlatform?: boolean;
}

export interface Bill {
  billableMinutes: number;
  freeMinutesUsed: number;
  gross: number;
  discount: number;
  charged: number;
  platformEarning: number;
  astrologerEarning: number;
  refunded: boolean;
}

const round2 = (x: number) => Math.round(x * 100) / 100;

/** Per-minute billing, rounded up to the next started minute, with free minutes and member discount. */
export function billSession(i: BillInput): Bill {
  if (i.droppedByPlatform && i.seconds <= (i.refundIfDroppedWithinSec ?? 0)) {
    return { billableMinutes: 0, freeMinutesUsed: 0, gross: 0, discount: 0, charged: 0, platformEarning: 0, astrologerEarning: 0, refunded: true };
  }
  const started = Math.max(0, Math.ceil(i.seconds / 60));
  const freeMinutesUsed = Math.min(started, i.freeMinutes ?? 0);
  const billableMinutes = started - freeMinutesUsed;
  const gross = round2(billableMinutes * i.ratePerMinute);
  const discount = round2(gross * ((i.discountPct ?? 0) / 100));
  const charged = round2(gross - discount);
  const platformEarning = round2(charged * (i.commissionPct / 100));
  return { billableMinutes, freeMinutesUsed, gross, discount, charged, platformEarning, astrologerEarning: round2(charged - platformEarning), refunded: false };
}

/** How many minutes a wallet can afford (used to enforce the minimum balance before a session). */
export function affordableMinutes(balance: number, ratePerMinute: number, discountPct = 0): number {
  const effective = ratePerMinute * (1 - discountPct / 100);
  return effective <= 0 ? Infinity : Math.floor(balance / effective);
}

export function rateFor(a: Astrologer, currency: Currency): number {
  return a.rate[currency];
}

const SIMULATED_REPLIES = [
  'Thank you for sharing. Let me look at your chart for a moment.',
  'I can see your Moon placement clearly. This period is asking you to slow down and be deliberate.',
  'Your current dasha supports steady effort. The results build over the next few months rather than overnight.',
  'From the chart, communication is your strongest tool right now. Say what you need clearly.',
  'I would not make the final decision this week; the Moon moves into a better position in a few days.',
  'There is nothing to fear here. These are normal cycles, and your chart shows resilience.',
];

const SIMULATED_REPLIES_HI = [
  'बताने के लिए धन्यवाद। मैं एक क्षण आपकी कुंडली देखता हूँ।',
  'आपकी चंद्र स्थिति साफ़ दिख रही है। यह समय धीरे और सोच-समझकर चलने को कह रहा है।',
  'आपकी वर्तमान दशा लगातार मेहनत का साथ देती है। परिणाम कुछ महीनों में धीरे-धीरे आएँगे।',
  'कुंडली के अनुसार अभी संवाद आपकी सबसे बड़ी ताकत है। जो चाहिए, साफ़ कहें।',
  'इस सप्ताह अंतिम फ़ैसला न लें; कुछ दिनों में चंद्रमा बेहतर स्थिति में आएगा।',
  'डरने की कोई बात नहीं है। ये सामान्य चक्र हैं और आपकी कुंडली में मज़बूती दिखती है।',
];
const SIMULATED_REPLIES_HL = [
  'Batane ke liye thank you. Main ek minute aapki kundli dekhta hoon.',
  'Aapki Moon position clear dikh rahi hai. Yeh time dheere aur soch-samajh kar chalne ko keh raha hai.',
  'Aapki current dasha steady mehnat ko support karti hai. Results kuch mahino mein dheere-dheere aayenge.',
  'Kundli ke hisaab se abhi communication aapki sabse badi strength hai. Jo chahiye, clearly bolo.',
  'Is hafte final decision mat lo; kuch dinon mein Chandra better position mein aayega.',
  'Darne ki koi baat nahi hai. Yeh normal cycles hain aur aapki kundli mein strength dikhti hai.',
];

/** Demo-only: canned astrologer replies so the billed chat flow can be tested end-to-end. */
export function simulatedAstrologerReply(turn: number, lang: 'en' | 'hi' | 'hinglish' = 'en'): string {
  const list = lang === 'hi' ? SIMULATED_REPLIES_HI : lang === 'hinglish' ? SIMULATED_REPLIES_HL : SIMULATED_REPLIES;
  return list[turn % list.length];
}
