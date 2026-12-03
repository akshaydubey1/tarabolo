import { CalendarPlace, zoneOffsetMinutes } from '@tarabolo/engine';
import type { Profile, Settings } from './types';

/** Where calendars are reckoned: the chosen city, else the active profile's birth place, else Delhi. */
export function calendarPlaceFor(settings: Settings, active: Profile | null, at = new Date()): CalendarPlace & { label: string } {
  const p = settings.calendarPlace ?? (active ? { label: active.birth.placeName ?? '', latitude: active.birth.latitude, longitude: active.birth.longitude, timeZone: active.birth.timeZone ?? 'Asia/Kolkata' }
    : { label: 'New Delhi, India', latitude: 28.61, longitude: 77.21, timeZone: 'Asia/Kolkata' });
  let off = 330;
  try { off = zoneOffsetMinutes(p.timeZone, at); } catch { /* keep IST */ }
  return { ...p, utcOffsetMinutes: off };
}
