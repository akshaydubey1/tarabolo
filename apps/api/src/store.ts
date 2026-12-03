// Data store. Two implementations of one interface:
//   FileStore — a JSON file (or memory) for development and tests. One server only.
//   PgStore   — Postgres (src/pgstore.ts), for production; any number of servers can share it.
// Every method is async so the two are interchangeable. Anything that changes money or synced data is atomic.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { sha256 } from './security';
import type { Currency } from '@tarabolo/core';
import type { Order } from './payments';

export interface User {
  id: string;
  currency: Currency;
  wallet: number;
  premiumUntil: string | null;
  aiCredits: number;
  aiUsage: { date: string; count: number };
  freeConsultUsed: boolean;
  purchases: { id: string; kind: string; productId: string; amount: number; at: string }[];
  email?: string; // encrypted at rest when DATA_KEY is set
  phone?: string; // encrypted at rest when DATA_KEY is set
  market?: string; // ISO country of the market chosen at sign-up
  consent?: { version: string; acceptedAt: string; items: Record<string, boolean> };
  consentLog?: { version: string; at: string; items: Record<string, boolean> }[];
}

export interface ConsultSession {
  id: string;
  userId: string;
  astrologerId: string;
  channel: 'chat' | 'call';
  startedAt: number;
  endedAt: number | null;
  ratePerMinute: number;
  discountPct: number;
  freeMinutes: number;
  messages: { from: 'user' | 'astrologer'; text: string; at: number }[];
  bill?: unknown;
}

export interface Ledger {
  at: string;
  userId: string;
  type: 'topup' | 'consult' | 'subscription' | 'credits' | 'report' | 'refund';
  amount: number; // + into wallet, − out of wallet (or 0 for store purchases)
  platformEarning?: number;
  astrologerId?: string;
  astrologerEarning?: number;
  /** Payment reference from the provider. Unique: the same payment can never be applied twice. */
  ref?: string;
}

export interface SyncDoc { version: number; data: string /* encrypted JSON */; updatedAt: string }
export interface AuditEntry { at: string; userId: string; type: string; ip?: string; detail?: string }
/** A sign-in code: only its hash is stored. */
export interface OtpRecord { codeHash: string; exp: number; tries: number; sentAt: number }
export type Pack = Record<string, string>;
export const TOKEN_TTL_DAYS = 30;

export function newUser(id: string, currency: Currency): User {
  return { id, currency, wallet: 0, premiumUntil: null, aiCredits: 0, aiUsage: { date: '', count: 0 }, freeConsultUsed: false, purchases: [] };
}

export interface DataStore {
  /** Get the user, creating an empty account if there is none. */
  user(id: string, currency?: Currency): Promise<User>;
  /** Atomically read, change and save a user. */
  updateUser(id: string, fn: (u: User) => void, currency?: Currency): Promise<User>;
  /** Apply a payment exactly once: records the ledger entry (its ref must be unique) and changes the user in one step.
   *  Returns applied:false if this ref was already applied. */
  applyPayment(entry: Ledger & { ref: string }, fn: (u: User) => void): Promise<{ applied: boolean; user: User }>;
  record(entry: Ledger): Promise<void>;
  ledgerFor(userId: string): Promise<Ledger[]>;
  session(id: string): Promise<ConsultSession | undefined>;
  putSession(s: ConsultSession): Promise<void>;
  // auth
  userIdForIdentity(key: string): Promise<string | undefined>;
  /** Link an identity to a user unless it is already linked; returns the user it belongs to. */
  linkIdentity(key: string, userId: string): Promise<string>;
  issueToken(token: string, userId: string, now?: Date): Promise<void>;
  userIdForToken(token: string, now?: Date): Promise<string | undefined>;
  revokeToken(token: string): Promise<void>;
  getOtp(key: string): Promise<OtpRecord | undefined>;
  putOtp(key: string, rec: OtpRecord): Promise<void>;
  /** Atomically add one failed try; returns the new count. */
  bumpOtp(key: string): Promise<number>;
  deleteOtp(key: string): Promise<void>;
  // synced app data
  getSync(userId: string): Promise<SyncDoc | undefined>;
  /** Save only if the stored version is still `baseVersion` (optimistic concurrency). */
  putSync(userId: string, doc: SyncDoc, baseVersion: number): Promise<boolean>;
  // audit
  audit(e: AuditEntry): Promise<void>;
  auditFor(userId: string): Promise<AuditEntry[]>;
  deleteUser(id: string): Promise<void>;
  // translation packs (AI-made; reviewed packs live in files in the image)
  loadPacks(): Promise<Record<string, Pack>>;
  mergePack(code: string, entries: Pack): Promise<void>;
  // orders priced by the server and waiting for a verified payment
  putOrder(o: Order): Promise<void>;
  getOrder(id: string): Promise<Order | undefined>;
  /** For health checks. */
  ping(): Promise<boolean>;
  close(): Promise<void>;
}

interface Db {
  users: Record<string, User>; sessions: Record<string, ConsultSession>; ledger: Ledger[];
  identities?: Record<string, string>;
  tokens?: Record<string, { userId: string; at: string; exp: string }>;
  sync?: Record<string, SyncDoc>;
  audit?: AuditEntry[];
  otps?: Record<string, OtpRecord>;
  packs?: Record<string, Pack>;
  orders?: Record<string, Order>;
}

const clone = <T>(x: T): T => structuredClone(x);

/** JSON file (or in-memory when file is null). For development, tests and a single small server. */
export class FileStore implements DataStore {
  private db: Db = { users: {}, sessions: {}, ledger: [] };
  private lastBackup = 0;
  constructor(private file: string | null) {
    if (file && existsSync(file)) {
      try { this.db = JSON.parse(readFileSync(file, 'utf8')); } catch { /* start fresh */ }
    }
  }
  /** Crash-safe save: write a temp file, then atomically rename it over the old one. Hourly rolling backups (48 kept). */
  private save() {
    if (!this.file) return;
    const dir = dirname(this.file);
    mkdirSync(dir, { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.db), { mode: 0o600 });
    renameSync(tmp, this.file);
    if (Date.now() - this.lastBackup > 3_600_000) {
      this.lastBackup = Date.now();
      const bdir = join(dir, 'backups');
      mkdirSync(bdir, { recursive: true });
      copyFileSync(this.file, join(bdir, `${basename(this.file)}.${new Date().toISOString().slice(0, 13)}`));
      const old = readdirSync(bdir).filter((f) => f.startsWith(basename(this.file!))).sort();
      for (const f of old.slice(0, Math.max(0, old.length - 48))) unlinkSync(join(bdir, f));
    }
  }
  private ensure(id: string, currency: Currency) {
    if (!this.db.users[id]) { this.db.users[id] = newUser(id, currency); this.save(); }
    return this.db.users[id];
  }
  async user(id: string, currency: Currency = 'USD') { return clone(this.ensure(id, currency)); }
  async updateUser(id: string, fn: (u: User) => void, currency: Currency = 'USD') {
    const u = clone(this.ensure(id, currency));
    fn(u);
    this.db.users[id] = u;
    this.save();
    return clone(u);
  }
  async applyPayment(entry: Ledger & { ref: string }, fn: (u: User) => void) {
    if (this.db.ledger.some((l) => l.ref === entry.ref)) return { applied: false, user: clone(this.ensure(entry.userId, 'USD')) };
    const u = clone(this.ensure(entry.userId, 'USD'));
    fn(u);
    this.db.users[u.id] = u;
    this.db.ledger.push(entry);
    this.save();
    return { applied: true, user: clone(u) };
  }
  async record(entry: Ledger) { this.db.ledger.push(entry); this.save(); }
  async ledgerFor(userId: string) { return clone(this.db.ledger.filter((l) => l.userId === userId)); }
  async session(id: string) { const s = this.db.sessions[id]; return s ? clone(s) : undefined; }
  async putSession(s: ConsultSession) { this.db.sessions[s.id] = clone(s); this.save(); }
  async userIdForIdentity(key: string) { return this.db.identities?.[key]; }
  async linkIdentity(key: string, userId: string) {
    const ids = (this.db.identities ??= {});
    if (!ids[key]) { ids[key] = userId; this.save(); }
    return ids[key];
  }
  /** Only a hash of the token is stored, so a copy of the database cannot be used to sign in. */
  async issueToken(token: string, userId: string, now = new Date()) {
    const exp = new Date(now.getTime() + TOKEN_TTL_DAYS * 86_400_000).toISOString();
    (this.db.tokens ??= {})[sha256(token)] = { userId, at: now.toISOString(), exp };
    this.save();
  }
  async userIdForToken(token: string, now = new Date()) {
    const t = this.db.tokens?.[sha256(token)];
    if (!t) return undefined;
    if (new Date(t.exp) <= now) { delete this.db.tokens![sha256(token)]; this.save(); return undefined; }
    return t.userId;
  }
  async revokeToken(token: string) { if (this.db.tokens) { delete this.db.tokens[sha256(token)]; this.save(); } }
  async getOtp(key: string) { const o = this.db.otps?.[key]; return o ? { ...o } : undefined; }
  async putOtp(key: string, rec: OtpRecord) { (this.db.otps ??= {})[key] = { ...rec }; this.save(); }
  async bumpOtp(key: string) { const o = this.db.otps?.[key]; if (!o) return 99; o.tries++; this.save(); return o.tries; }
  async deleteOtp(key: string) { if (this.db.otps?.[key]) { delete this.db.otps[key]; this.save(); } }
  async getSync(userId: string) { const d = this.db.sync?.[userId]; return d ? { ...d } : undefined; }
  async putSync(userId: string, doc: SyncDoc, baseVersion: number) {
    const cur = this.db.sync?.[userId]?.version ?? 0;
    if (cur !== baseVersion) return false;
    (this.db.sync ??= {})[userId] = { ...doc };
    this.save();
    return true;
  }
  async audit(e: AuditEntry) { const a = (this.db.audit ??= []); a.push(e); if (a.length > 20_000) a.splice(0, a.length - 20_000); this.save(); }
  async auditFor(userId: string) { return clone((this.db.audit ?? []).filter((x) => x.userId === userId)); }
  async deleteUser(id: string) {
    delete this.db.users[id];
    for (const [k, v] of Object.entries(this.db.identities ?? {})) if (v === id) delete this.db.identities![k];
    for (const [k, v] of Object.entries(this.db.tokens ?? {})) if (v.userId === id) delete this.db.tokens![k];
    for (const [k, v] of Object.entries(this.db.sessions)) if (v.userId === id) delete this.db.sessions[k];
    if (this.db.sync) delete this.db.sync[id];
    this.save();
  }
  async loadPacks() { return clone(this.db.packs ?? {}); }
  async mergePack(code: string, entries: Pack) { const p = (this.db.packs ??= {}); p[code] = { ...(p[code] ?? {}), ...entries }; this.save(); }
  async putOrder(o: Order) { (this.db.orders ??= {})[o.id] = { ...o }; this.save(); }
  async getOrder(id: string) { const o = this.db.orders?.[id]; return o ? { ...o } : undefined; }
  async ping() { return true; }
  async close() { /* nothing */ }
  /** Test helper: change a stored session in place. */
  _session(id: string) { return this.db.sessions[id]; }
}

/** Kept for existing callers: `new Store(file)` is the file store. */
export const Store = FileStore;
export type Store = FileStore;

export function isPremium(u: User, now = new Date()): boolean {
  return !!u.premiumUntil && new Date(u.premiumUntil) > now;
}
