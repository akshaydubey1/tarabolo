// One switchboard for every revenue model. Flip `enabled` or change prices without touching UI code.

export type Region = 'US' | 'IN' | 'UK' | 'GLOBAL';
export type Currency = 'USD' | 'INR' | 'GBP';

export interface Price { amount: number; currency: Currency }

export interface Plan {
  id: string;
  name: string;
  interval: 'month' | 'year' | 'lifetime';
  prices: Record<Region, Price>;
  trialDays?: number;
  badge?: string;
}

export interface CreditPack { id: string; credits: number; prices: Record<Region, Price>; bonus?: number }
export interface WalletPack { id: string; prices: Record<Region, Price>; bonusPct?: number }
export interface ReportProduct { id: string; name: string; description: string; prices: Record<Region, Price>; tradition: 'western' | 'vedic' | 'both' }

export interface MonetizationConfig {
  models: {
    subscription: boolean;
    wallet: boolean;
    aiCredits: boolean;
    reports: boolean;
    lifetime: boolean;
    ads: boolean;
  };
  free: {
    aiQuestionsPerDay: number;
    profiles: number;
    firstConsultFreeMinutes: number;
  };
  premium: {
    aiQuestionsPerDay: number; // Infinity = unlimited
    profiles: number;
    consultDiscountPct: number;
    perks: string[];
  };
  marketplace: {
    platformCommissionPct: number;
    minBalanceMinutes: number;
    refundIfDroppedWithinSec: number;
  };
  ads: { rewardedAdGivesAiQuestions: number };
  plans: Plan[];
  creditPacks: CreditPack[];
  walletPacks: WalletPack[];
  reports: ReportProduct[];
}

const p = (usd: number, inr: number, gbp: number): Record<Region, Price> => ({
  US: { amount: usd, currency: 'USD' },
  GLOBAL: { amount: usd, currency: 'USD' },
  IN: { amount: inr, currency: 'INR' },
  UK: { amount: gbp, currency: 'GBP' },
});

export const DEFAULT_MONETIZATION: MonetizationConfig = {
  models: { subscription: true, wallet: true, aiCredits: true, reports: true, lifetime: false, ads: false },
  free: { aiQuestionsPerDay: 3, profiles: 5, firstConsultFreeMinutes: 5 },
  premium: {
    aiQuestionsPerDay: Number.POSITIVE_INFINITY,
    profiles: 50,
    consultDiscountPct: 10,
    perks: [
      'Unlimited AI astrologer questions',
      'Deep daily, weekly and yearly readings',
      'Full Dasha timeline with Pratyantar',
      'Unlimited friend & family charts',
      '10% off every live consultation',
      'No ads, ever',
    ],
  },
  marketplace: { platformCommissionPct: 25, minBalanceMinutes: 5, refundIfDroppedWithinSec: 120 },
  ads: { rewardedAdGivesAiQuestions: 1 },
  plans: [
    { id: 'premium_month', name: 'Premium Monthly', interval: 'month', prices: p(7.99, 199, 6.49), trialDays: 7 },
    { id: 'premium_year', name: 'Premium Yearly', interval: 'year', prices: p(49.99, 1499, 39.99), trialDays: 7, badge: 'Save 48%' },
    { id: 'premium_lifetime', name: 'Lifetime', interval: 'lifetime', prices: p(99.99, 4999, 79.99), badge: 'One-time' },
  ],
  creditPacks: [
    { id: 'ai_20', credits: 20, prices: p(2.99, 99, 2.49) },
    { id: 'ai_60', credits: 60, prices: p(6.99, 249, 5.99), bonus: 10 },
  ],
  walletPacks: [
    { id: 'w_5', prices: p(5, 100, 5) },
    { id: 'w_10', prices: p(10, 250, 10), bonusPct: 5 },
    { id: 'w_25', prices: p(25, 500, 20), bonusPct: 10 },
    { id: 'w_50', prices: p(50, 1000, 40), bonusPct: 15 },
  ],
  reports: [
    { id: 'year_ahead', name: 'Year Ahead 2027', description: 'Month-by-month transits and dasha shifts for the coming year.', prices: p(9.99, 299, 7.99), tradition: 'both' },
    { id: 'love', name: 'Love & Relationships', description: 'Your 7th house, Venus, and what you need in a partner.', prices: p(9.99, 299, 7.99), tradition: 'both' },
    { id: 'career', name: 'Career & Money', description: '10th and 2nd houses, best periods for change, and your strengths.', prices: p(9.99, 299, 7.99), tradition: 'both' },
    { id: 'kundli_milan', name: 'Kundli Milan PDF', description: 'Full 36-guna match with Manglik analysis, ready to share with family.', prices: p(7.99, 199, 5.99), tradition: 'vedic' },
  ],
};

export function formatPrice(price: Price): string {
  const sym = price.currency === 'INR' ? '₹' : price.currency === 'GBP' ? '£' : '$';
  const n = price.currency === 'INR' ? price.amount.toLocaleString('en-IN') : price.amount.toFixed(2);
  return `${sym}${n}`;
}

export function enabledPlans(cfg: MonetizationConfig): Plan[] {
  if (!cfg.models.subscription) return [];
  return cfg.plans.filter((pl) => pl.interval !== 'lifetime' || cfg.models.lifetime);
}

export interface Entitlements {
  premium: boolean;
  aiQuestionsPerDay: number;
  profiles: number;
  consultDiscountPct: number;
  showAds: boolean;
}

export function entitlementsFor(cfg: MonetizationConfig, premium: boolean): Entitlements {
  return premium
    ? { premium: true, aiQuestionsPerDay: cfg.premium.aiQuestionsPerDay, profiles: cfg.premium.profiles, consultDiscountPct: cfg.premium.consultDiscountPct, showAds: false }
    : { premium: false, aiQuestionsPerDay: cfg.free.aiQuestionsPerDay, profiles: cfg.free.profiles, consultDiscountPct: 0, showAds: cfg.models.ads };
}
