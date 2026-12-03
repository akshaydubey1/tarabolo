// Postgres data store for production. Works with any Postgres: Neon, Supabase, Cloud SQL, Amazon RDS, Azure.
// Set DATABASE_URL (use the provider's pooled connection string). Tables are created on first start.
// Personal fields are encrypted by the app before they get here (DATA_KEY), so a database dump alone reveals little.
import { sha256 } from './security';
import { newUser } from './store';
import type { AuditEntry, ConsultSession, DataStore, Ledger, OtpRecord, Pack, SyncDoc, User } from './store';
import { TOKEN_TTL_DAYS } from './store';
import type { Currency } from '@tarabolo/core';
import type { Order } from './payments';

type Query = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<{ rows: T[] }>;
/** The small slice of a Postgres client this store needs; adapters exist for `pg` and (in tests) PGlite. */
export interface Sql { query: Query; tx<T>(fn: (q: Query) => Promise<T>): Promise<T>; end(): Promise<void> }

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (id text PRIMARY KEY, data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS identities (key text PRIMARY KEY, user_id text NOT NULL);
CREATE INDEX IF NOT EXISTS identities_user ON identities(user_id);
CREATE TABLE IF NOT EXISTS tokens (hash text PRIMARY KEY, user_id text NOT NULL, at timestamptz NOT NULL, exp timestamptz NOT NULL);
CREATE INDEX IF NOT EXISTS tokens_user ON tokens(user_id);
CREATE TABLE IF NOT EXISTS otps (key text PRIMARY KEY, data jsonb NOT NULL, exp timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (id text PRIMARY KEY, user_id text NOT NULL, data jsonb NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS ledger (id bigserial PRIMARY KEY, user_id text NOT NULL, at timestamptz NOT NULL, ref text, data jsonb NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS ledger_ref ON ledger(ref) WHERE ref IS NOT NULL;
CREATE INDEX IF NOT EXISTS ledger_user ON ledger(user_id, at);
CREATE TABLE IF NOT EXISTS sync (user_id text PRIMARY KEY, version int NOT NULL, data text NOT NULL, updated_at timestamptz NOT NULL);
CREATE TABLE IF NOT EXISTS audit (id bigserial PRIMARY KEY, user_id text NOT NULL, at timestamptz NOT NULL, data jsonb NOT NULL);
CREATE INDEX IF NOT EXISTS audit_user ON audit(user_id, at);
CREATE TABLE IF NOT EXISTS packs (code text PRIMARY KEY, data jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS orders (id text PRIMARY KEY, user_id text NOT NULL, data jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
`;

export class PgStore implements DataStore {
  private ready: Promise<void>;
  constructor(private sql: Sql) {
    // An advisory lock makes concurrent first starts safe when several instances boot at once.
    this.ready = sql.tx(async (q) => { await q('SELECT pg_advisory_xact_lock(727274)'); for (const s of SCHEMA.split(';').map((x) => x.trim()).filter(Boolean)) await q(s); });
  }
  private async q<T = Record<string, unknown>>(text: string, params?: unknown[]) { await this.ready; return (await this.sql.query<T>(text, params)).rows; }
  private async tx<T>(fn: (q: Query) => Promise<T>) { await this.ready; return this.sql.tx(fn); }

  private static async lockUser(q: Query, id: string, currency: Currency): Promise<User> {
    await q('INSERT INTO users (id, data) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING', [id, JSON.stringify(newUser(id, currency))]);
    const { rows } = await q<{ data: User }>('SELECT data FROM users WHERE id = $1 FOR UPDATE', [id]);
    return rows[0].data;
  }
  private static save(q: Query, u: User) { return q('UPDATE users SET data = $2, updated_at = now() WHERE id = $1', [u.id, JSON.stringify(u)]); }

  async user(id: string, currency: Currency = 'USD') {
    const rows = await this.q<{ data: User }>('SELECT data FROM users WHERE id = $1', [id]);
    if (rows[0]) return rows[0].data;
    await this.q('INSERT INTO users (id, data) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING', [id, JSON.stringify(newUser(id, currency))]);
    return (await this.q<{ data: User }>('SELECT data FROM users WHERE id = $1', [id]))[0].data;
  }
  async updateUser(id: string, fn: (u: User) => void, currency: Currency = 'USD') {
    return this.tx(async (q) => { const u = await PgStore.lockUser(q, id, currency); fn(u); await PgStore.save(q, u); return u; });
  }
  async applyPayment(entry: Ledger & { ref: string }, fn: (u: User) => void) {
    return this.tx(async (q) => {
      const ins = await q('INSERT INTO ledger (user_id, at, ref, data) VALUES ($1, $2, $3, $4) ON CONFLICT (ref) WHERE ref IS NOT NULL DO NOTHING RETURNING id',
        [entry.userId, entry.at, entry.ref, JSON.stringify(entry)]);
      const u = await PgStore.lockUser(q, entry.userId, 'USD');
      if (!ins.rows.length) return { applied: false, user: u };
      fn(u);
      await PgStore.save(q, u);
      return { applied: true, user: u };
    });
  }
  async record(e: Ledger) {
    await this.q('INSERT INTO ledger (user_id, at, ref, data) VALUES ($1, $2, $3, $4) ON CONFLICT (ref) WHERE ref IS NOT NULL DO NOTHING', [e.userId, e.at, e.ref ?? null, JSON.stringify(e)]);
  }
  async ledgerFor(userId: string) { return (await this.q<{ data: Ledger }>('SELECT data FROM ledger WHERE user_id = $1 ORDER BY id', [userId])).map((r) => r.data); }
  async session(id: string) { return (await this.q<{ data: ConsultSession }>('SELECT data FROM sessions WHERE id = $1', [id]))[0]?.data; }
  async putSession(s: ConsultSession) {
    await this.q('INSERT INTO sessions (id, user_id, data) VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET data = excluded.data', [s.id, s.userId, JSON.stringify(s)]);
  }
  async userIdForIdentity(key: string) { return (await this.q<{ user_id: string }>('SELECT user_id FROM identities WHERE key = $1', [key]))[0]?.user_id; }
  async linkIdentity(key: string, userId: string) {
    await this.q('INSERT INTO identities (key, user_id) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING', [key, userId]);
    return (await this.userIdForIdentity(key))!;
  }
  async issueToken(token: string, userId: string, now = new Date()) {
    const exp = new Date(now.getTime() + TOKEN_TTL_DAYS * 86_400_000);
    await this.q('INSERT INTO tokens (hash, user_id, at, exp) VALUES ($1, $2, $3, $4) ON CONFLICT (hash) DO NOTHING', [sha256(token), userId, now.toISOString(), exp.toISOString()]);
  }
  async userIdForToken(token: string, now = new Date()) {
    const r = (await this.q<{ user_id: string; exp: string | Date }>('SELECT user_id, exp FROM tokens WHERE hash = $1', [sha256(token)]))[0];
    if (!r) return undefined;
    if (new Date(r.exp) <= now) { await this.revokeToken(token); return undefined; }
    return r.user_id;
  }
  async revokeToken(token: string) { await this.q('DELETE FROM tokens WHERE hash = $1', [sha256(token)]); }
  async getOtp(key: string) {
    // expired codes are cleared lazily
    await this.q('DELETE FROM otps WHERE exp < now() - interval \'1 hour\'');
    return (await this.q<{ data: OtpRecord }>('SELECT data FROM otps WHERE key = $1', [key]))[0]?.data;
  }
  async putOtp(key: string, rec: OtpRecord) {
    await this.q('INSERT INTO otps (key, data, exp) VALUES ($1, $2, $3) ON CONFLICT (key) DO UPDATE SET data = excluded.data, exp = excluded.exp', [key, JSON.stringify(rec), new Date(rec.exp).toISOString()]);
  }
  async bumpOtp(key: string) {
    const r = await this.q<{ tries: number }>(`UPDATE otps SET data = jsonb_set(data, '{tries}', to_jsonb((data->>'tries')::int + 1)) WHERE key = $1 RETURNING (data->>'tries')::int AS tries`, [key]);
    return r[0]?.tries ?? 99;
  }
  async deleteOtp(key: string) { await this.q('DELETE FROM otps WHERE key = $1', [key]); }
  async getSync(userId: string) {
    const r = (await this.q<{ version: number; data: string; updated_at: string | Date }>('SELECT version, data, updated_at FROM sync WHERE user_id = $1', [userId]))[0];
    return r ? { version: r.version, data: r.data, updatedAt: new Date(r.updated_at).toISOString() } : undefined;
  }
  async putSync(userId: string, doc: SyncDoc, baseVersion: number) {
    const rows = baseVersion === 0
      ? await this.q('INSERT INTO sync (user_id, version, data, updated_at) VALUES ($1, $2, $3, $4) ON CONFLICT (user_id) DO NOTHING RETURNING version', [userId, doc.version, doc.data, doc.updatedAt])
      : await this.q('UPDATE sync SET version = $2, data = $3, updated_at = $4 WHERE user_id = $1 AND version = $5 RETURNING version', [userId, doc.version, doc.data, doc.updatedAt, baseVersion]);
    return rows.length === 1;
  }
  async audit(e: AuditEntry) { await this.q('INSERT INTO audit (user_id, at, data) VALUES ($1, $2, $3)', [e.userId, e.at, JSON.stringify(e)]); }
  async auditFor(userId: string) { return (await this.q<{ data: AuditEntry }>('SELECT data FROM audit WHERE user_id = $1 ORDER BY id', [userId])).map((r) => r.data); }
  async deleteUser(id: string) {
    // Ledger and audit entries are kept: invoices and security records have legal retention periods.
    await this.tx(async (q) => {
      for (const t of ['users WHERE id', 'identities WHERE user_id', 'tokens WHERE user_id', 'sessions WHERE user_id', 'sync WHERE user_id']) await q(`DELETE FROM ${t} = $1`, [id]);
    });
  }
  async loadPacks() {
    const out: Record<string, Pack> = {};
    for (const r of await this.q<{ code: string; data: Pack }>('SELECT code, data FROM packs')) out[r.code] = r.data;
    return out;
  }
  async mergePack(code: string, entries: Pack) {
    await this.q('INSERT INTO packs (code, data) VALUES ($1, $2) ON CONFLICT (code) DO UPDATE SET data = packs.data || excluded.data', [code, JSON.stringify(entries)]);
  }
  async putOrder(o: Order) {
    await this.q('INSERT INTO orders (id, user_id, data) VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET data = excluded.data', [o.id, o.userId, JSON.stringify(o)]);
  }
  async getOrder(id: string) { return (await this.q<{ data: Order }>('SELECT data FROM orders WHERE id = $1', [id]))[0]?.data; }
  async ping() { try { await this.q('SELECT 1'); return true; } catch { return false; } }
  async close() { await this.sql.end(); }
}

/** Adapter for the `pg` driver (production). */
/** Keep full certificate checking: 'require'/'prefer'/'verify-ca' become 'verify-full' explicitly, so a future
 *  pg release that loosens those modes cannot weaken the connection. */
export function strictTls(url: string) {
  return url.replace(/([?&]sslmode=)(require|prefer|verify-ca)\b/, '$1verify-full');
}

export async function pgSql(connectionString: string, max = Number(process.env.DB_POOL ?? 5)): Promise<Sql> {
  connectionString = strictTls(connectionString);
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString, max, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 10_000 });
  pool.on('error', () => { /* a dropped idle connection is replaced on next use */ });
  const query: Query = async (text, params) => { const r = await pool.query(text, params as unknown[]); return { rows: r.rows }; };
  return {
    query,
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const out = await fn(async (text, params) => ({ rows: (await client.query(text, params as unknown[])).rows }));
        await client.query('COMMIT');
        return out;
      } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    },
    end: () => pool.end(),
  };
}
