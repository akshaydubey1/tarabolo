// The same contract for every store. Postgres runs against TEST_DATABASE_URL when set (real server), else PGlite.
import { afterAll, describe, expect, it } from 'vitest';
import { PGlite } from '@electric-sql/pglite';
import { FileStore } from '../src/store';
import type { DataStore } from '../src/store';
import { PgStore, pgSql, strictTls } from '../src/pgstore';
import type { Sql } from '../src/pgstore';

async function freshPg(): Promise<{ store: PgStore; label: string }> {
  const url = process.env.TEST_DATABASE_URL;
  let sql: Sql;
  if (url) {
    sql = await pgSql(url, 10);
    for (const t of ['users', 'identities', 'tokens', 'otps', 'sessions', 'ledger', 'sync', 'audit', 'packs', 'orders']) await sql.query(`DROP TABLE IF EXISTS ${t}`);
  } else {
    const db = new PGlite();
    sql = {
      query: (async (t: string, p?: unknown[]) => db.query(t, p)) as Sql['query'],
      tx: (fn) => db.transaction((tx) => fn((async (t: string, p?: unknown[]) => tx.query(t, p)) as Sql['query'])),
      end: () => db.close(),
    };
  }
  return { store: new PgStore(sql), label: url ? 'postgres (server)' : 'postgres (pglite)' };
}

const made: DataStore[] = [];
afterAll(async () => { for (const s of made) await s.close(); });

const cases: [string, () => Promise<DataStore>][] = [
  ['file', async () => new FileStore(null)],
  ['postgres', async () => (await freshPg()).store],
];

describe.each(cases)('%s store', (_name, make) => {
  const get = async () => { const s = await make(); made.push(s); return s; };

  it('creates users and applies concurrent updates without losing any', async () => {
    const s = await get();
    expect((await s.user('u1', 'INR')).currency).toBe('INR');
    await Promise.all(Array.from({ length: 25 }, () => s.updateUser('u1', (u) => { u.aiCredits += 1; })));
    expect((await s.user('u1')).aiCredits).toBe(25);
  });

  it('applies a payment exactly once, even when the same webhook arrives many times at once', async () => {
    const s = await get();
    const entry = { at: new Date().toISOString(), userId: 'u2', type: 'credits' as const, amount: 0, platformEarning: 99, ref: 'rzp:pay_1' };
    const results = await Promise.all(Array.from({ length: 8 }, () => s.applyPayment(entry, (u) => { u.aiCredits += 10; })));
    expect(results.filter((r) => r.applied)).toHaveLength(1);
    expect((await s.user('u2')).aiCredits).toBe(10);
    expect(await s.ledgerFor('u2')).toHaveLength(1);
  });

  it('links an identity to only one account when two sign-ins race', async () => {
    const s = await get();
    const owners = await Promise.all(['a', 'b', 'c'].map((x) => s.linkIdentity('email-hash', `u_${x}`)));
    expect(new Set(owners).size).toBe(1);
    expect(await s.userIdForIdentity('email-hash')).toBe(owners[0]);
  });

  it('sync: only one of two simultaneous saves wins', async () => {
    const s = await get();
    const doc = (v: number, d: string) => ({ version: v, data: d, updatedAt: new Date().toISOString() });
    const [a, b] = await Promise.all([s.putSync('u3', doc(1, 'phone'), 0), s.putSync('u3', doc(1, 'laptop'), 0)]);
    expect([a, b].filter(Boolean)).toHaveLength(1);
    expect(await s.putSync('u3', doc(2, 'next'), 1)).toBe(true);
    expect(await s.putSync('u3', doc(2, 'stale'), 1)).toBe(false);
    expect((await s.getSync('u3'))?.data).toBe('next');
  });

  it('sign-in codes, tokens and deletion', async () => {
    const s = await get();
    await s.putOtp('k', { codeHash: 'h', exp: Date.now() + 60_000, tries: 0, sentAt: Date.now() });
    expect(await s.bumpOtp('k')).toBe(1);
    expect(await s.bumpOtp('k')).toBe(2);
    expect((await s.getOtp('k'))?.tries).toBe(2);
    await s.deleteOtp('k');
    expect(await s.getOtp('k')).toBeUndefined();
    await s.issueToken('tok', 'u4', new Date('2026-01-01'));
    expect(await s.userIdForToken('tok', new Date('2026-01-10'))).toBe('u4');
    expect(await s.userIdForToken('tok', new Date('2026-03-10'))).toBeUndefined();
    await s.issueToken('tok2', 'u4');
    await s.linkIdentity('id4', 'u4');
    await s.putSync('u4', { version: 1, data: 'x', updatedAt: new Date().toISOString() }, 0);
    await s.record({ at: new Date().toISOString(), userId: 'u4', type: 'report', amount: 0, ref: 'r4' });
    await s.deleteUser('u4');
    expect(await s.userIdForToken('tok2')).toBeUndefined();
    expect(await s.userIdForIdentity('id4')).toBeUndefined();
    expect(await s.getSync('u4')).toBeUndefined();
    expect(await s.ledgerFor('u4')).toHaveLength(1); // invoices are kept
  });

  it('translation packs merge, orders and sessions round-trip', async () => {
    const s = await get();
    await s.mergePack('ta', { Today: 'இன்று' });
    await s.mergePack('ta', { Chart: 'ஜாதகம்' });
    expect((await s.loadPacks()).ta).toEqual({ Today: 'இன்று', Chart: 'ஜாதகம்' });
    const o = { id: 'ord_1', userId: 'u5', kind: 'credits' as const, productId: 'c10', amount: 99, currency: 'INR', provider: 'razorpay' as const, status: 'pending' as const, createdAt: new Date().toISOString() };
    await s.putOrder(o);
    await s.putOrder({ ...o, status: 'paid' });
    expect((await s.getOrder('ord_1'))?.status).toBe('paid');
    const sess = { id: 's1', userId: 'u5', astrologerId: 'a1', channel: 'chat' as const, startedAt: 1, endedAt: null, ratePerMinute: 10, discountPct: 0, freeMinutes: 0, messages: [] };
    await s.putSession(sess);
    expect((await s.session('s1'))?.astrologerId).toBe('a1');
    expect(await s.ping()).toBe(true);
  });
});

describe('database TLS', () => {
  it('pins certificate checking to verify-full', () => {
    expect(strictTls('postgresql://u:p@h.neon.tech/db?sslmode=require')).toBe('postgresql://u:p@h.neon.tech/db?sslmode=verify-full');
    expect(strictTls('postgresql://u:p@h/db?channel_binding=require&sslmode=require')).toBe('postgresql://u:p@h/db?channel_binding=require&sslmode=verify-full');
    expect(strictTls('postgresql://tb@127.0.0.1:5432/db')).toBe('postgresql://tb@127.0.0.1:5432/db');
  });
});
