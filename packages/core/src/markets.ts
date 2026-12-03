// Countries (markets) Tara Bolo serves or plans to serve. Launching a new country should be:
//   1. set its entry's status to 'live' (after the checklist in EXPANSION.md),
//   2. add store pricing and payment keys for its priceRegion,
//   3. have a local lawyer review the legal text for its privacyLaw.
// Everything in the app that varies by country reads from here, never from scattered if (country === 'IN') checks.
import type { Region } from './monetization';
import type { CalendarId, Lang } from '@tarabolo/engine';

export type MarketStatus = 'live' | 'beta' | 'planned' | 'restricted';
/** Where a user's personal data is stored. Fixed at sign-up; moving it later is a migration. */
export type DataRegion = 'in' | 'eu' | 'us' | 'sg';
export type PaymentRoute = 'app-store' | 'razorpay' | 'stripe' | 'none';
export type SignInRoute = 'email' | 'sms' | 'whatsapp';

export interface Market {
  code: string;                 // ISO 3166-1 alpha-2
  name: string;
  status: MarketStatus;
  /** Languages offered first (codes from LANGS / EXTRA_LANGS), in order. */
  languages: string[];
  /** Price list the store uses (see monetization.ts); add a Region there before a new currency goes live. */
  priceRegion: Region;
  currency: string;             // ISO 4217, what the person sees in stores
  dataRegion: DataRegion;
  /** Payment for web purchases; in-app purchases in the iOS/Android apps always go through the store. */
  webPayments: PaymentRoute;
  signIn: SignInRoute[];
  /** Data-protection law the privacy text and consent flow must satisfy. */
  privacyLaw: string;
  /** Youngest age allowed to make an account (local law or our policy, whichever is higher). */
  minAge: number;
  /** Marketing messages need an unticked opt-in box (true everywhere today; kept explicit). */
  marketingOptIn: true;
  /** Default reading voice: Vedic-first or Western-first. Users can still change it. */
  defaultMode: 'vedic' | 'western' | 'both';
  /** Default calendars switched on for new users here (ids from engine CALENDARS). */
  calendars: CalendarId[];
  /** Things to settle before launch that are specific to this country. */
  notes: string[];
}

export const MARKETS: Market[] = [
  { code: 'IN', name: 'India', status: 'beta', languages: ['en', 'hi', 'hinglish', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa', 'or'], priceRegion: 'IN', currency: 'INR',
    dataRegion: 'in', webPayments: 'razorpay', signIn: ['sms', 'whatsapp', 'email'], privacyLaw: 'DPDP Act 2023 and DPDP Rules', minAge: 18, marketingOptIn: true,
    defaultMode: 'vedic', calendars: ['gregorian', 'hindu-purnimanta', 'indian-national'],
    notes: ['Grievance Officer name and contact must be published', 'GST registration for digital services', 'SMS sender ID and DLT template registration'] },
  { code: 'US', name: 'United States', status: 'beta', languages: ['en', 'es', 'hi', 'hinglish'], priceRegion: 'US', currency: 'USD',
    dataRegion: 'us', webPayments: 'stripe', signIn: ['email', 'sms'], privacyLaw: 'State privacy laws (CCPA/CPRA and others); COPPA for under-13', minAge: 13, marketingOptIn: true,
    defaultMode: 'both', calendars: ['gregorian', 'hindu-purnimanta'],
    notes: ['"Do not sell or share" notice for California', 'Astrology must be labelled entertainment/guidance in marketing (FTC)'] },
  { code: 'GB', name: 'United Kingdom', status: 'planned', languages: ['en', 'hi', 'pa', 'gu', 'hinglish'], priceRegion: 'UK', currency: 'GBP',
    dataRegion: 'eu', webPayments: 'stripe', signIn: ['email', 'sms'], privacyLaw: 'UK GDPR and Data Protection Act 2018', minAge: 13, marketingOptIn: true,
    defaultMode: 'both', calendars: ['gregorian', 'hindu-purnimanta'],
    notes: ['ICO registration fee', 'Consumer Protection from Unfair Trading: no claims of guaranteed outcomes'] },
  { code: 'AE', name: 'United Arab Emirates', status: 'planned', languages: ['en', 'hi', 'ml', 'hinglish'], priceRegion: 'GLOBAL', currency: 'AED',
    dataRegion: 'sg', webPayments: 'stripe', signIn: ['email', 'whatsapp'], privacyLaw: 'Federal PDPL (Decree-Law 45/2021)', minAge: 18, marketingOptIn: true,
    defaultMode: 'vedic', calendars: ['gregorian', 'hindu-purnimanta', 'islamic'],
    notes: ['Check local rules on fortune-telling content before marketing'] },
  { code: 'SG', name: 'Singapore', status: 'planned', languages: ['en', 'ta', 'zh-Hans', 'hi'], priceRegion: 'GLOBAL', currency: 'SGD',
    dataRegion: 'sg', webPayments: 'stripe', signIn: ['email', 'sms'], privacyLaw: 'PDPA 2012', minAge: 13, marketingOptIn: true,
    defaultMode: 'both', calendars: ['gregorian', 'chinese', 'tamil', 'hindu-purnimanta'], notes: ['Do Not Call registry for SMS marketing'] },
  { code: 'ZA', name: 'South Africa', status: 'planned', languages: ['en', 'af', 'zu', 'xh', 'st', 'nso', 'tn', 'hi'], priceRegion: 'GLOBAL', currency: 'ZAR',
    dataRegion: 'eu', webPayments: 'stripe', signIn: ['email', 'whatsapp'], privacyLaw: 'POPIA', minAge: 18, marketingOptIn: true,
    defaultMode: 'both', calendars: ['gregorian', 'hindu-purnimanta'], notes: ['Register an Information Officer with the Information Regulator'] },
  { code: 'KE', name: 'Kenya', status: 'planned', languages: ['en', 'sw', 'hi', 'gu'], priceRegion: 'GLOBAL', currency: 'KES',
    dataRegion: 'eu', webPayments: 'stripe', signIn: ['email', 'sms', 'whatsapp'], privacyLaw: 'Data Protection Act 2019', minAge: 18, marketingOptIn: true,
    defaultMode: 'both', calendars: ['gregorian', 'hindu-purnimanta'], notes: ['Register with the Office of the Data Protection Commissioner', 'M-Pesa for web payments'] },
  { code: 'PH', name: 'Philippines', status: 'planned', languages: ['en', 'fil', 'ceb', 'ilo'], priceRegion: 'GLOBAL', currency: 'PHP',
    dataRegion: 'sg', webPayments: 'stripe', signIn: ['email', 'sms'], privacyLaw: 'Data Privacy Act 2012', minAge: 18, marketingOptIn: true,
    defaultMode: 'western', calendars: ['gregorian', 'chinese'], notes: ['National Privacy Commission registration', 'VAT on digital services by non-resident providers'] },
  { code: 'TH', name: 'Thailand', status: 'planned', languages: ['th', 'en'], priceRegion: 'GLOBAL', currency: 'THB',
    dataRegion: 'sg', webPayments: 'stripe', signIn: ['email', 'sms'], privacyLaw: 'PDPA 2019', minAge: 20, marketingOptIn: true,
    defaultMode: 'both', calendars: ['gregorian', 'buddhist', 'chinese'], notes: ['Thai-language privacy notice', 'e-Service VAT registration'] },
  { code: 'CN', name: 'China', status: 'restricted', languages: ['zh-Hans', 'en'], priceRegion: 'GLOBAL', currency: 'CNY',
    dataRegion: 'sg', webPayments: 'none', signIn: ['sms'], privacyLaw: 'PIPL (data must stay in China)', minAge: 18, marketingOptIn: true,
    defaultMode: 'western', calendars: ['gregorian', 'chinese'],
    notes: ['Needs a local entity, ICP licence and China-hosted servers', 'Google services and our AI provider are unavailable there', 'Fortune-telling content faces app-store restrictions', 'Do not launch without local partner and counsel'] },
];

const BY_CODE = new Map(MARKETS.map((m) => [m.code, m]));
/** Launch scope: India and the United States. Everyone else is 'planned' (waitlist) until their checklist is done.
 *  Anyone outside a listed country gets this: English, USD prices, US-hosted data, email sign-in. */
export const GLOBAL_MARKET: Market = {
  code: 'XX', name: 'Rest of world', status: 'planned', languages: ['en', 'hi', 'hinglish'], priceRegion: 'GLOBAL', currency: 'USD', dataRegion: 'us',
  webPayments: 'stripe', signIn: ['email'], privacyLaw: 'GDPR-level baseline', minAge: 16, marketingOptIn: true, defaultMode: 'both', calendars: ['gregorian'],
  notes: ['EU/EEA residents: GDPR applies even before an EU launch; store EU users in the eu data region'],
};
const EU = new Set(['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'IS', 'LI', 'NO']);

/** The market for an ISO country code (from the store account, the phone's region or the birth place). */
export function marketFor(country: string | undefined | null): Market {
  const code = (country ?? '').trim().toUpperCase();
  const m = BY_CODE.get(code);
  if (m) return m;
  if (EU.has(code)) return { ...GLOBAL_MARKET, code, name: 'European Union', dataRegion: 'eu', privacyLaw: 'GDPR', minAge: 16 };
  return { ...GLOBAL_MARKET, code: code || 'XX' };
}

/** Can someone in this country sign up today? 'restricted' and 'planned' countries see a waitlist instead. */
export const canSignUp = (m: Market, allowPlanned = false) => m.status === 'live' || m.status === 'beta' || (allowPlanned && m.status === 'planned');

/** First languages to show in the quick switcher for this country (the full list stays in Settings). */
export const quickLanguages = (m: Market, base: readonly Lang[] = ['en', 'hi', 'hinglish']): string[] =>
  [...new Set([...m.languages.filter((l) => (base as readonly string[]).includes(l)), ...base])].slice(0, 3);
