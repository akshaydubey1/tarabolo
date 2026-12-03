// Web: fetch only the shard for the first letter typed (≈0.3–0.6 MB gzipped), from /places/ next to the app.
import type { PlacesMeta } from '@tarabolo/engine';

function base(): string {
  // Captured in public/index.html before the router changes the URL, so subpath hosting works.
  const b = (globalThis as unknown as { __AV_BASE__?: string }).__AV_BASE__;
  return b ?? '/';
}

let metaPromise: Promise<PlacesMeta> | null = null;
export function loadMeta(): Promise<PlacesMeta> {
  if (!metaPromise) {
    metaPromise = fetch(`${base()}places/meta.json`).then((r) => {
      if (!r.ok) throw new Error(`places meta ${r.status}`);
      return r.json();
    });
    metaPromise.catch(() => { metaPromise = null; });
  }
  return metaPromise;
}

export async function loadShardText(letter: string): Promise<string> {
  const r = await fetch(`${base()}places/shards/${letter}.txt`);
  if (!r.ok) throw new Error(`places shard ${r.status}`);
  return r.text();
}
