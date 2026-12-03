// iOS / Android: the whole gazetteer is bundled, so search works offline. Each letter's shard
// is a separate module that is only evaluated the first time a query starts with that letter.
import type { PlacesMeta } from '@tarabolo/engine';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const meta: PlacesMeta = require('@tarabolo/geo-data/data/meta.json');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { loadShard } = require('@tarabolo/geo-data/data/native/index.js') as { loadShard: (l: string) => string };

export async function loadMeta(): Promise<PlacesMeta> {
  return meta;
}

export async function loadShardText(letter: string): Promise<string> {
  return loadShard(letter);
}
