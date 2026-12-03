// Proves the database works with the app's own store code: tables, reads/writes, atomic updates,
// apply-once payments, and latency. Cleans up after itself.
//   npm run db:check            (reads DATABASE_URL from the environment, .env.local or .env)
import { randomBytes } from 'node:crypto';
import { PgStore, pgSql } from '../src/pgstore';

const url = process.env.DATABASE_URL;
if (!url) { console.error('DATABASE_URL is not set. Run `neon env pull` (or export it) first.'); process.exit(1); }
const host = new URL(url.replace(/^postgres(ql)?:/, 'http:')).hostname;
const ms = (t: number) => `${(performance.now() - t).toFixed(0)} ms`;
const ok = (label: string, cond: boolean, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}${extra ? `  (${extra})` : ''}`); if (!cond) process.exitCode = 1; };

console.log(`Database: ${host}${host.includes('-pooler') ? ' (pooled)' : host.includes('neon.tech') ? '  ⚠ use the POOLED address for the app' : ''}`);
const sql = await pgSql(url, 10);
const store = new PgStore(sql);
const id = `dbcheck_${randomBytes(4).toString('hex')}`;
try {
  let t = performance.now();
  ok('connect and create tables', await store.ping(), ms(t));
  const v = (await sql.query<{ v: string }>("SELECT current_setting('server_version') AS v")).rows[0].v;
  ok('Postgres version 16 or newer', Number(v.split('.')[0]) >= 16, v);

  t = performance.now();
  await store.user(id, 'INR');
  await Promise.all(Array.from({ length: 10 }, () => store.updateUser(id, (u) => { u.aiCredits += 1; })));
  ok('10 simultaneous updates, none lost', (await store.user(id)).aiCredits === 10, ms(t));

  t = performance.now();
  const entry = { at: new Date().toISOString(), userId: id, type: 'credits' as const, amount: 0, ref: `dbcheck:${id}` };
  const runs = await Promise.all(Array.from({ length: 5 }, () => store.applyPayment(entry, (u) => { u.aiCredits += 20; })));
  ok('same payment sent 5 times is applied once', runs.filter((r) => r.applied).length === 1 && (await store.user(id)).aiCredits === 30, ms(t));

  t = performance.now();
  const doc = { version: 1, data: 'probe', updatedAt: new Date().toISOString() };
  const [a, b] = await Promise.all([store.putSync(id, doc, 0), store.putSync(id, doc, 0)]);
  ok('two simultaneous syncs: exactly one wins', a !== b, ms(t));

  t = performance.now();
  for (let i = 0; i < 5; i++) await store.user(id);
  ok('read latency (average of 5)', true, `${((performance.now() - t) / 5).toFixed(0)} ms per read`);
} catch (e) {
  ok('database check', false, (e as Error).message);
} finally {
  await store.deleteUser(id).catch(() => {});
  await sql.query('DELETE FROM ledger WHERE ref = $1', [`dbcheck:${id}`]).catch(() => {});
  await store.close();
}
console.log(process.exitCode ? '\nSome checks failed.' : '\nDatabase is ready for Tara Bolo.');
