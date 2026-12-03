// Backup and sync of app data with the user's account on the server (encrypted there at rest).
// Merge rule: nothing is lost — profiles are combined by id, each person's chat keeps the longer/newer history,
// the newer Vastu home and consent win, and this device's settings win.
import type { ConsentRecord } from '@tarabolo/core';
import type { ChatEntry, Profile, Settings, VastuHome } from './types';

export interface SyncData {
  profiles: Profile[];
  activeId: string | null;
  partnerId: string | null;
  settings: Partial<Settings>;
  chats: Record<string, ChatEntry[]>;
  vastu: VastuHome | null;
  consent: ConsentRecord | null;
}

export function snapshot(d: SyncData): SyncData {
  const { apiUrl: _a, ...settings } = d.settings as Settings;
  const vastu = d.vastu && d.vastu.image && d.vastu.image.length > 400_000 ? { ...d.vastu, image: null } : d.vastu;
  return { ...d, settings, vastu };
}

const lastAt = (c: ChatEntry[] | undefined) => (c?.length ? c[c.length - 1].at : 0);

export function merge(local: SyncData, server: Partial<SyncData> | null): SyncData {
  if (!server) return local;
  const byId = new Map<string, Profile>();
  for (const p of server.profiles ?? []) byId.set(p.id, p);
  for (const p of local.profiles) byId.set(p.id, p); // this device wins for the same person
  const chats: Record<string, ChatEntry[]> = { ...(server.chats ?? {}) };
  for (const [id, c] of Object.entries(local.chats)) if (lastAt(c) >= lastAt(chats[id])) chats[id] = c;
  const sv = server.vastu ?? null, lv = local.vastu;
  const vastu = !lv ? sv : !sv ? lv : (lv.updatedAt >= sv.updatedAt ? lv : sv);
  const sc = server.consent ?? null, lc = local.consent;
  const consent = !lc ? sc : !sc ? lc : (lc.acceptedAt >= sc.acceptedAt ? lc : sc);
  const profiles = [...byId.values()];
  const activeId = local.activeId && byId.has(local.activeId) ? local.activeId : server.activeId ?? profiles[0]?.id ?? null;
  return { profiles, activeId, partnerId: local.partnerId ?? server.partnerId ?? null, settings: { ...(server.settings ?? {}), ...local.settings }, chats, vastu, consent };
}
