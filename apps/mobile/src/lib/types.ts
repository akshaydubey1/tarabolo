import type { AstroMode, Ayanamsa, BirthInput, CalendarId, Dir8, DrawnPlan, HouseSystem, Lang, VastuInput } from '@tarabolo/engine';
import type { Currency, MonetizationConfig, Region } from '@tarabolo/core';

export interface AboutDetails {
  gender?: 'female' | 'male' | 'other' | 'na';
  relationship?: 'single' | 'dating' | 'engaged' | 'married' | 'separated' | 'na';
  occupation?: string;
  focus?: ('career' | 'love' | 'money' | 'health' | 'family' | 'education' | 'spiritual' | 'travel')[];
  currentCity?: string;
}

export interface Profile {
  id: string;
  name: string;
  relation: 'me' | 'partner' | 'friend' | 'family';
  birth: BirthInput;
  /** Optional details the person chose to share; used only to tailor readings. */
  about?: AboutDetails;
}

export interface Settings {
  mode: AstroMode;
  houseSystem: HouseSystem;
  ayanamsa: Ayanamsa;
  region: Region;
  apiUrl: string; // empty = run fully on-device
  chartStyle: 'north' | 'south';
  language: Lang;
  languageChosen: boolean;
  calendars: CalendarId[];
  calNotify: boolean;
  extraLang: string | null; // an AI-translated language code from Settings → More languages; null = built-in language
  calNotifyTime: string; // HH:mm local
  calendarPlace: { label: string; latitude: number; longitude: number; timeZone: string } | null; // null = active profile's birth place
}

export interface LedgerEntry {
  at: string;
  type: 'topup' | 'consult' | 'subscription' | 'credits' | 'report' | 'refund';
  label: string;
  amount: number;
  currency: Currency;
}

export interface Account {
  premiumUntil: string | null;
  premiumPlan: string | null;
  wallet: number;
  currency: Currency;
  aiCredits: number;
  aiUsage: { date: string; count: number };
  freeConsultUsed: boolean;
  reports: string[];
  ledger: LedgerEntry[];
}

export interface ConsultState {
  id: string;
  astrologerId: string;
  startedAt: number;
  endedAt: number | null;
  ratePerMinute: number;
  discountPct: number;
  freeMinutes: number;
  messages: { from: 'user' | 'astrologer'; text: string; at: number }[];
  remote?: boolean;
}

export type ModelToggles = MonetizationConfig['models'];

export interface ChatEntry {
  role: 'user' | 'assistant';
  content: string;
  source?: 'server' | 'claude' | 'offline';
  at: number;
}

/** One home for Vastu analysis. `source` decides which of the two descriptions is analysed. */
export interface VastuHome {
  source: 'typed' | 'drawn';
  typed: VastuInput;
  plan: DrawnPlan;
  extensions: Dir8[];
  image: string | null; // downscaled data URL / file URI of the uploaded map (used as tracing background)
  imageTop: Dir8;       // compass direction at the top of the uploaded image
  updatedAt: number;
}

export interface AuthState {
  method: 'email' | 'phone' | 'google' | 'apple';
  identifier: string; // email or phone
  userId: string;
  token: string | null; // server session token; null in on-device demo mode
  signedInAt: string;
  demo: boolean; // true when no server verified the code (published demo)
}
