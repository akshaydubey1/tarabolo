// Web: browsers only show notifications while the page is open, and not inside embedded views
// (such as a Claude artifact). Show today's digest once a day when allowed; otherwise the in-app card is used.
import { CalendarId, CalendarPlace, Lang, calendarDigest } from '@tarabolo/engine';

export type NotifyStatus = 'scheduled' | 'denied' | 'unsupported' | 'off';
let timer: ReturnType<typeof setTimeout> | null = null;

export async function scheduleCalendarNotifications(opts: { enabled: boolean; ids: CalendarId[]; time: string; place: CalendarPlace; lang: Lang; ask: boolean }): Promise<NotifyStatus> {
  if (timer) { clearTimeout(timer); timer = null; }
  if (!opts.enabled || !opts.ids.length) return 'off';
  const embedded = (() => { try { return window.top !== window.self; } catch { return true; } })();
  if (embedded || typeof Notification === 'undefined') return 'unsupported';
  let perm = Notification.permission;
  if (perm === 'default' && opts.ask) perm = await Notification.requestPermission();
  if (perm !== 'granted') return 'denied';
  const [hh, mm] = opts.time.split(':').map(Number);
  const arm = () => {
    const now = new Date();
    let next = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm);
    if (next <= now) next = new Date(next.getTime() + 86400000);
    timer = setTimeout(() => {
      const { title, body } = calendarDigest(opts.ids, new Date(), opts.place, opts.lang);
      try { new Notification(title || 'Tara Bolo', { body }); } catch { /* ignore */ }
      arm();
    }, Math.min(next.getTime() - now.getTime(), 2 ** 31 - 1));
  };
  arm();
  return 'scheduled';
}
