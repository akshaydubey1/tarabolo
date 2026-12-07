// Birth details typed into the website's free-Kundli form, kept on this device so the app's
// setup can start already filled in (the visitor usually signs in first). Web only.
export interface BirthDraft { name?: string; date?: string; time?: string; timeUnknown?: boolean; place?: string }
const KEY = 'tb-birth-draft';

export function readBirthDraft(): BirthDraft | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const q = new URLSearchParams(window.location.search);
    if (q.get('name') || q.get('date')) {
      const d: BirthDraft = { name: q.get('name') ?? '', date: q.get('date') ?? '', time: q.get('time') ?? '', timeUnknown: q.get('timeUnknown') === '1', place: q.get('place') ?? '' };
      window.localStorage.setItem(KEY, JSON.stringify(d));
      return d;
    }
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as BirthDraft) : null;
  } catch { return null; }
}
export function clearBirthDraft() { try { window.localStorage?.removeItem(KEY); } catch { /* ignore */ } }
