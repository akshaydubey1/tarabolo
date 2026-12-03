// App state: profiles, settings, account (wallet, premium, credits) and the monetization switchboard.
// Everything persists on-device. When Settings.apiUrl is set, purchases and AI go through the server.
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { computeChart, NatalChart } from '@tarabolo/engine';
import {
  ASTROLOGERS, Currency, DEFAULT_MONETIZATION, MonetizationConfig, Region, affordableMinutes, billSession,
  entitlementsFor, simulatedAstrologerReply,
} from '@tarabolo/core';
import type { Account, AuthState, ChatEntry, VastuHome, ConsultState, LedgerEntry, ModelToggles, Profile, Settings } from './types';
import { remote, setAuthToken } from './remote';
import { configureTranslator, loadLanguage } from './translator';
import { RELEASE, RELEASE_API_URL } from './release';
import { getSecureToken, setSecureToken, TOKEN_IN_APP_STORAGE } from './secureToken';
import { merge, snapshot, SyncData } from './sync';
import type { ConsentRecord } from '@tarabolo/core';

const KEY = 'tarabolo/v1';
const LEGACY_KEY = 'astroverse/v1'; // data saved before the rename
const CURRENCY: Record<Region, Currency> = { US: 'USD', GLOBAL: 'USD', IN: 'INR', UK: 'GBP' };

const DEFAULT_SETTINGS: Settings = {
  mode: 'both', houseSystem: 'placidus', ayanamsa: 'lahiri', region: 'US', apiUrl: RELEASE ? RELEASE_API_URL : '', chartStyle: 'north',
  language: 'en', languageChosen: false,
  calendars: ['gregorian', 'hindu-purnimanta'], calNotify: false, calNotifyTime: '07:00', calendarPlace: null, extraLang: null,
};
const newAccount = (currency: Currency): Account => ({
  premiumUntil: null, premiumPlan: null, wallet: 0, currency, aiCredits: 0,
  aiUsage: { date: '', count: 0 }, freeConsultUsed: false, reports: [], ledger: [],
});

const today = () => new Date().toISOString().slice(0, 10);
export const uid = () => Math.random().toString(36).slice(2, 10);

interface Persisted {
  profiles: Profile[];
  activeId: string | null;
  partnerId: string | null;
  settings: Settings;
  account: Account;
  models: ModelToggles;
  chats?: Record<string, ChatEntry[]>;
  vastu?: VastuHome | null;
  auth?: AuthState | null;
  consent?: ConsentRecord | null;
  syncVersion?: number;
}

export class AppError extends Error {
  constructor(public code: string, message: string) { super(message); }
}

interface Ctx {
  ready: boolean;
  profiles: Profile[];
  active: Profile | null;
  activeChart: NatalChart | null;
  partnerId: string | null;
  settings: Settings;
  account: Account;
  config: MonetizationConfig;
  isPremium: boolean;
  entitlements: ReturnType<typeof entitlementsFor>;
  aiRemaining: number; // Infinity for premium
  chartFor: (p: Profile) => NatalChart;
  saveProfile: (p: Profile) => void;
  deleteProfile: (id: string) => void;
  setActive: (id: string) => void;
  setPartner: (id: string | null) => void;
  updateSettings: (s: Partial<Settings>) => void;
  setModels: (m: Partial<ModelToggles>) => void;
  // purchases
  subscribe: (planId: string) => Promise<void>;
  cancelPremium: () => void;
  buyCredits: (packId: string) => Promise<void>;
  buyReport: (reportId: string) => Promise<void>;
  topUp: (packId: string) => Promise<number>;
  // AI quota
  consumeAiQuestion: () => void;
  // consultations
  consult: ConsultState | null;
  startConsult: (astrologerId: string) => Promise<ConsultState>;
  sendConsultMessage: (text: string) => Promise<void>;
  endConsult: () => Promise<ReturnType<typeof billSession>>;
  resetAll: () => Promise<void>;
  // AI chat history per profile
  chatFor: (profileId: string) => ChatEntry[];
  setChat: (profileId: string, entries: ChatEntry[]) => void;
  // Vastu (one home)
  vastu: VastuHome | null;
  setVastu: (v: VastuHome | null) => void;
  // sign-in and consent
  auth: AuthState | null;
  consent: ConsentRecord | null;
  signIn: (a: AuthState) => void;
  setConsent: (c: ConsentRecord) => void;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  /** Everything this app holds about the user, as JSON (from the server when signed in there). */
  exportMyData: () => Promise<string>;
  syncState: 'off' | 'syncing' | 'synced' | 'error';
}

const AppCtx = createContext<Ctx | null>(null);

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp outside provider');
  return c;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  useEffect(() => { configureTranslator(settings); if (settings.extraLang) void loadLanguage(settings.extraLang); }, [settings.apiUrl, settings.region, settings.extraLang]); // eslint-disable-line react-hooks/exhaustive-deps
  const [account, setAccount] = useState<Account>(newAccount('USD'));
  const [models, setModelsState] = useState<ModelToggles>(DEFAULT_MONETIZATION.models);
  const [consult, setConsult] = useState<ConsultState | null>(null);
  const [chats, setChats] = useState<Record<string, ChatEntry[]>>({});
  const [vastu, setVastu] = useState<VastuHome | null>(null);
  const [auth, setAuth] = useState<AuthState | null>(null);
  const [consent, setConsentState] = useState<ConsentRecord | null>(null);
  const chartCache = useRef(new Map<string, NatalChart>());
  const syncVersion = useRef(0);
  const syncReady = useRef(false);
  const [syncState, setSyncState] = useState<'off' | 'syncing' | 'synced' | 'error'>('off');

  useEffect(() => {
    (async () => {
      try {
        const raw = (await AsyncStorage.getItem(KEY)) ?? (await AsyncStorage.getItem(LEGACY_KEY));
        if (raw) {
          const p: Persisted = JSON.parse(raw);
          setProfiles(p.profiles ?? []);
          setActiveId(p.activeId ?? null);
          setPartnerId(p.partnerId ?? null);
          setSettings({ ...DEFAULT_SETTINGS, ...p.settings, ...(RELEASE ? { apiUrl: RELEASE_API_URL } : {}) });
          setAccount({ ...newAccount('USD'), ...p.account });
          setModelsState({ ...DEFAULT_MONETIZATION.models, ...p.models });
          setChats(p.chats ?? {});
          setVastu(p.vastu ?? null);
          const token = p.auth ? (p.auth.token ?? (await getSecureToken())) : null;
          setAuth(p.auth ? { ...p.auth, token } : null);
          setConsentState(p.consent ?? null);
          setAuthToken(token);
          syncVersion.current = p.syncVersion ?? 0;
        }
      } catch {
        // Storage unavailable (private mode etc.): run in memory.
      }
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const data: Persisted = { profiles, activeId, partnerId, settings, account, models, chats,
      vastu: vastu && vastu.image && vastu.image.length > 1_500_000 ? { ...vastu, image: null } : vastu,
      auth: auth && !TOKEN_IN_APP_STORAGE ? { ...auth, token: null } : auth, consent, syncVersion: syncVersion.current };
    AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {});
  }, [ready, profiles, activeId, partnerId, settings, account, models, chats, vastu, auth, consent]);

  // ---- Sync with the account on the server (only when connected to a Tara Bolo server and signed in there)
  const local = (): SyncData => snapshot({ profiles, activeId, partnerId, settings, chats, vastu, consent });
  const apply = (d: SyncData) => {
    setProfiles(d.profiles); setActiveId(d.activeId); setPartnerId(d.partnerId); setChats(d.chats); setVastu(d.vastu);
    if (d.consent) setConsentState(d.consent);
    setSettings((cur) => ({ ...DEFAULT_SETTINGS, ...d.settings, apiUrl: cur.apiUrl } as Settings));
  };
  useEffect(() => {
    syncReady.current = false;
    if (!ready || !settings.apiUrl || !auth?.token) { setSyncState('off'); return; }
    let alive = true;
    setSyncState('syncing');
    remote(settings).get('/api/sync').then((r) => {
      if (!alive) return;
      syncVersion.current = r.version ?? 0;
      if (r.data) apply(merge(local(), r.data));
      syncReady.current = true; setSyncState('synced');
    }).catch(() => alive && setSyncState('error'));
    return () => { alive = false; };
  }, [ready, settings.apiUrl, auth?.token]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!syncReady.current || !settings.apiUrl || !auth?.token) return;
    const h = setTimeout(async () => {
      const push = (data: SyncData) => remote(settings).put('/api/sync', { baseVersion: syncVersion.current, data });
      try {
        setSyncState('syncing');
        const r = await push(local());
        syncVersion.current = r.version; setSyncState('synced');
      } catch (e) {
        const err = e as Error & { status?: number; body?: { version: number; data: SyncData } };
        if (err.status === 409 && err.body) {
          // someone else (another device) saved first: merge both and save again
          const merged = merge(local(), err.body.data);
          syncVersion.current = err.body.version; apply(merged);
          try { const r2 = await push(snapshot(merged)); syncVersion.current = r2.version; setSyncState('synced'); } catch { setSyncState('error'); }
        } else setSyncState('error');
      }
    }, 2500);
    return () => clearTimeout(h);
  }, [profiles, activeId, partnerId, chats, vastu, consent, settings.language, settings.mode, settings.extraLang]); // eslint-disable-line react-hooks/exhaustive-deps

  const config: MonetizationConfig = useMemo(() => ({ ...DEFAULT_MONETIZATION, models }), [models]);
  const isPremium = !!account.premiumUntil && new Date(account.premiumUntil) > new Date();
  const entitlements = entitlementsFor(config, isPremium);
  const usedToday = account.aiUsage.date === today() ? account.aiUsage.count : 0;
  const aiRemaining = Number.isFinite(entitlements.aiQuestionsPerDay)
    ? Math.max(0, entitlements.aiQuestionsPerDay - usedToday) + (config.models.aiCredits ? account.aiCredits : 0)
    : Infinity;

  const chartFor = useCallback((p: Profile) => {
    const key = JSON.stringify([p.birth, settings.houseSystem, settings.ayanamsa]);
    let c = chartCache.current.get(key);
    if (!c) {
      c = computeChart(p.birth, { houseSystem: settings.houseSystem, ayanamsa: settings.ayanamsa });
      chartCache.current.set(key, c);
    }
    return c;
  }, [settings.houseSystem, settings.ayanamsa]);

  const active = profiles.find((p) => p.id === activeId) ?? profiles[0] ?? null;
  const activeChart = useMemo(() => (active ? chartFor(active) : null), [active, chartFor]);

  const log = (e: Omit<LedgerEntry, 'at' | 'currency'>) => setAccount((a) => ({ ...a, ledger: [{ ...e, at: new Date().toISOString(), currency: a.currency }, ...a.ledger].slice(0, 100) }));

  const saveProfile = (p: Profile) => {
    const exists = profiles.some((x) => x.id === p.id);
    if (!exists && profiles.length >= entitlements.profiles) {
      throw new AppError('profile_limit', String(entitlements.profiles));
    }
    setProfiles((list) => (list.some((x) => x.id === p.id) ? list.map((x) => (x.id === p.id ? p : x)) : [...list, p]));
    if (!activeId || p.relation === 'me') setActiveId((cur) => cur ?? p.id);
  };

  const ctx: Ctx = {
    ready, profiles, active, activeChart, partnerId, settings, account, config, isPremium, entitlements, aiRemaining, chartFor,
    saveProfile,
    deleteProfile: (id) => {
      setProfiles((l) => l.filter((x) => x.id !== id));
      if (activeId === id) setActiveId(null);
      if (partnerId === id) setPartnerId(null);
    },
    setActive: setActiveId,
    setPartner: setPartnerId,
    updateSettings: (s) => {
      setSettings((cur) => ({ ...cur, ...s }));
      if (s.region) setAccount((a) => (a.wallet === 0 ? { ...a, currency: CURRENCY[s.region!] } : a));
    },
    setModels: (m) => setModelsState((cur) => ({ ...cur, ...m })),

    subscribe: async (planId) => {
      const plan = config.plans.find((p) => p.id === planId);
      if (!plan) throw new AppError('unknown_plan', 'Plan not found');
      if (settings.apiUrl) await remote(settings).post('/api/subscribe', { planId });
      const price = plan.prices[settings.region];
      setAccount((a) => {
        const base = a.premiumUntil && new Date(a.premiumUntil) > new Date() ? new Date(a.premiumUntil) : new Date();
        if (plan.interval === 'lifetime') base.setFullYear(base.getFullYear() + 100);
        else if (plan.interval === 'year') base.setFullYear(base.getFullYear() + 1);
        else base.setMonth(base.getMonth() + 1);
        return { ...a, premiumUntil: base.toISOString(), premiumPlan: plan.name };
      });
      log({ type: 'subscription', label: plan.name, amount: -price.amount });
    },
    cancelPremium: () => setAccount((a) => ({ ...a, premiumUntil: null, premiumPlan: null })),
    buyCredits: async (packId) => {
      const pack = config.creditPacks.find((p) => p.id === packId)!;
      if (settings.apiUrl) await remote(settings).post('/api/credits', { packId });
      setAccount((a) => ({ ...a, aiCredits: a.aiCredits + pack.credits + (pack.bonus ?? 0) }));
      log({ type: 'credits', label: `${pack.credits + (pack.bonus ?? 0)} AI questions`, amount: -pack.prices[settings.region].amount });
    },
    buyReport: async (reportId) => {
      const r = config.reports.find((x) => x.id === reportId)!;
      if (settings.apiUrl) await remote(settings).post('/api/reports/buy', { reportId });
      setAccount((a) => ({ ...a, reports: [...new Set([...a.reports, reportId])] }));
      log({ type: 'report', label: r.name, amount: -r.prices[settings.region].amount });
    },
    topUp: async (packId) => {
      const pack = config.walletPacks.find((p) => p.id === packId)!;
      const price = pack.prices[settings.region];
      if (settings.apiUrl) await remote(settings).post('/api/wallet/topup', { packId });
      const credit = Math.round(price.amount * (1 + (pack.bonusPct ?? 0) / 100) * 100) / 100;
      setAccount((a) => ({ ...a, currency: price.currency, wallet: Math.round((a.wallet + credit) * 100) / 100 }));
      log({ type: 'topup', label: 'Wallet top-up', amount: credit });
      return credit;
    },
    consumeAiQuestion: () => {
      setAccount((a) => {
        const used = a.aiUsage.date === today() ? a.aiUsage.count : 0;
        const free = entitlementsFor(config, isPremium).aiQuestionsPerDay;
        if (used < free) return { ...a, aiUsage: { date: today(), count: used + 1 } };
        return { ...a, aiCredits: Math.max(0, a.aiCredits - 1) };
      });
    },

    consult,
    startConsult: async (astrologerId) => {
      const a = ASTROLOGERS.find((x) => x.id === astrologerId);
      if (!a) throw new AppError('unknown', 'Astrologer not found');
      if (!a.online) throw new AppError('offline', a.name);
      const rate = a.rate[account.currency];
      const freeMinutes = account.freeConsultUsed ? 0 : config.free.firstConsultFreeMinutes;
      if (freeMinutes === 0 && affordableMinutes(account.wallet, rate, entitlements.consultDiscountPct) < config.marketplace.minBalanceMinutes) {
        throw new AppError('low_balance', String(config.marketplace.minBalanceMinutes));
      }
      const s: ConsultState = {
        id: uid(), astrologerId, startedAt: Date.now(), endedAt: null, ratePerMinute: rate,
        discountPct: entitlements.consultDiscountPct, freeMinutes,
        messages: [{ from: 'astrologer', text: '__greeting__', at: Date.now() }],
      };
      setConsult(s);
      if (freeMinutes > 0) setAccount((x) => ({ ...x, freeConsultUsed: true }));
      return s;
    },
    sendConsultMessage: async (text) => {
      if (!consult || consult.endedAt) return;
      const turn = consult.messages.filter((m) => m.from === 'user').length;
      const withUser = { ...consult, messages: [...consult.messages, { from: 'user' as const, text, at: Date.now() }] };
      setConsult(withUser);
      await new Promise((r) => setTimeout(r, 1200));
      setConsult((c) => (c ? { ...c, messages: [...c.messages, { from: 'astrologer', text: simulatedAstrologerReply(turn, settings.language), at: Date.now() }] } : c));
    },
    endConsult: async () => {
      if (!consult) throw new AppError('none', 'No session');
      const end = Date.now();
      const bill = billSession({
        ratePerMinute: consult.ratePerMinute, seconds: (end - consult.startedAt) / 1000, discountPct: consult.discountPct,
        freeMinutes: consult.freeMinutes, commissionPct: config.marketplace.platformCommissionPct,
      });
      setConsult({ ...consult, endedAt: end });
      setAccount((a) => ({ ...a, wallet: Math.round(Math.max(0, a.wallet - bill.charged) * 100) / 100 }));
      const astro = ASTROLOGERS.find((x) => x.id === consult.astrologerId);
      log({ type: 'consult', label: `Consult · ${astro?.name ?? ''} · ${bill.billableMinutes + bill.freeMinutesUsed} min`, amount: -bill.charged });
      return bill;
    },
    resetAll: async () => {
      await AsyncStorage.multiRemove([KEY, LEGACY_KEY]).catch(() => {});
      setProfiles([]); setActiveId(null); setPartnerId(null); setSettings(DEFAULT_SETTINGS);
      setAccount(newAccount('USD')); setModelsState(DEFAULT_MONETIZATION.models); setConsult(null); setChats({}); setVastu(null); setAuth(null); setConsentState(null); setAuthToken(null); void setSecureToken(null); syncVersion.current = 0;
    },
    chatFor: (id) => chats[id] ?? [],
    setChat: (id, entries) => setChats((c) => ({ ...c, [id]: entries.slice(-60) })),
    vastu, setVastu,
    auth, consent,
    signIn: (a) => { setAuth(a); setAuthToken(a.token); void setSecureToken(a.token); },
    setConsent: (c) => {
      setConsentState(c);
      if (settings.apiUrl && auth?.token) remote(settings).post('/api/auth/consent', { version: c.version, items: c.items }).catch(() => {});
    },
    signOut: async () => {
      if (settings.apiUrl && auth?.token) await remote(settings).post('/api/auth/signout', {}).catch(() => {});
      setAuth(null); setAuthToken(null); void setSecureToken(null); syncReady.current = false; syncVersion.current = 0;
    },
    exportMyData: async () => {
      if (settings.apiUrl && auth?.token) {
        try { return JSON.stringify(await remote(settings).get('/api/account/export'), null, 2); } catch { /* fall back to this device */ }
      }
      return JSON.stringify({ exportedAt: new Date().toISOString(), source: 'this device', account: { ...account }, auth: auth ? { method: auth.method, identifier: auth.identifier, signedInAt: auth.signedInAt } : null, ...local() }, null, 2);
    },
    syncState,
    deleteAccount: async () => {
      if (settings.apiUrl && auth?.token) await remote(settings).del('/api/account').catch(() => {});
      await ctx.resetAll();
    },
  };

  return <AppCtx.Provider value={ctx}>{children}</AppCtx.Provider>;
}
