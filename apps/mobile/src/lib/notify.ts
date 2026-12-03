// Daily "today in your calendars" notifications on iOS/Android. Each day's text is computed ahead,
// so the next 30 days are scheduled as dated notifications and refreshed whenever the app opens.
import * as Notifications from 'expo-notifications';
import { CalendarId, CalendarPlace, Lang, calendarDigest } from '@tarabolo/engine';

export type NotifyStatus = 'scheduled' | 'denied' | 'unsupported' | 'off';
const DAYS = 30;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export async function scheduleCalendarNotifications(opts: { enabled: boolean; ids: CalendarId[]; time: string; place: CalendarPlace; lang: Lang; ask: boolean }): Promise<NotifyStatus> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!opts.enabled || !opts.ids.length) return 'off';
    let perm = await Notifications.getPermissionsAsync();
    if (!perm.granted && opts.ask) perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return 'denied';
    const [hh, mm] = opts.time.split(':').map(Number);
    const now = new Date();
    for (let k = 0; k < DAYS; k++) {
      const when = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k, hh, mm);
      if (when <= now) continue;
      const { title, body } = calendarDigest(opts.ids, when, opts.place, opts.lang);
      await Notifications.scheduleNotificationAsync({
        content: { title: title || 'Tara Bolo', body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
      });
    }
    return 'scheduled';
  } catch {
    return 'unsupported';
  }
}
