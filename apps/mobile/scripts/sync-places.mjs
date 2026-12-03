// Copies the gazetteer shards into public/places so the web build can fetch them by letter.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const data = dirname(require.resolve('@tarabolo/geo-data/data/meta.json'));
const dest = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'places');
rmSync(dest, { recursive: true, force: true });
mkdirSync(join(dest, 'shards'), { recursive: true });
cpSync(join(data, 'meta.json'), join(dest, 'meta.json'));
cpSync(join(data, 'shards'), join(dest, 'shards'), { recursive: true });
console.log('places synced →', dest);
