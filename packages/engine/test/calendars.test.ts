import { describe, expect, it } from 'vitest';
import { calendarDay, calendarDigest, easterSunday, hinduLunar, upcomingObservances, CalendarId } from '../src';

const delhi = { latitude: 28.61, longitude: 77.21, utcOffsetMinutes: 330, timeZone: 'Asia/Kolkata' };
const day = (iso: string) => new Date(`${iso}T06:30:00Z`);
const fests = (id: CalendarId, iso: string) => calendarDay(id, day(iso), delhi, 'en').festivals;

describe('world calendars', () => {
  it('finds 2026 Hindu festivals on their published dates (Delhi)', () => {
    expect(fests('hindu-purnimanta', '2026-11-08')).toContain('Diwali (Lakshmi Puja)');
    expect(fests('hindu-purnimanta', '2026-11-09')).not.toContain('Diwali (Lakshmi Puja)');
    expect(fests('hindu-amanta', '2026-02-15')).toContain('Maha Shivaratri');
    expect(fests('hindu-amanta', '2026-09-04')).toContain('Krishna Janmashtami');
    expect(fests('hindu-amanta', '2026-09-14')).toContain('Ganesh Chaturthi');
    expect(fests('hindu-amanta', '2026-10-20')).toContain('Dussehra (Vijayadashami)');
    expect(fests('hindu-amanta', '2026-03-03')).toContain('Holika Dahan');
    expect(fests('hindu-amanta', '2026-01-14').join()).toContain('Makar Sankranti');
  });
  it('names the month and Vikram Samvat year in both systems, in Hindi too', () => {
    const h = hinduLunar(day('2026-12-02'), delhi.latitude, delhi.longitude, delhi.utcOffsetMinutes);
    expect(h).toMatchObject({ amantaMonth: 7, purnimantaMonth: 8, paksha: 'Krishna', vikramYear: 2083 });
    expect(calendarDay('hindu-purnimanta', day('2026-12-02'), delhi, 'hi').date).toContain('मार्गशीर्ष कृष्ण');
    expect(hinduLunar(day('2026-06-01'), delhi.latitude, delhi.longitude, delhi.utcOffsetMinutes).adhik).toBe(true); // Adhik Jyeshtha 2026
  });
  it('handles world calendars and their festivals', () => {
    expect(fests('islamic', '2026-03-20')).toContain('Eid al-Fitr');
    expect(fests('hebrew', '2026-09-12')).toContain('Rosh Hashanah');
    expect(fests('chinese', '2026-02-17')).toContain('Lunar New Year (Spring Festival)');
    expect(fests('persian', '2026-03-21')).toContain('Nowruz (Persian New Year)');
    expect(fests('gregorian', '2026-04-05')).toContain('Easter Sunday');
    expect(fests('tamil', '2026-04-14')).toContain('Puthandu (Tamil New Year)');
    expect(easterSunday(2027)).toEqual({ m: 3, d: 28 });
  });
  it('lists upcoming observances and builds a notification digest', () => {
    const up = upcomingObservances(['hindu-purnimanta', 'islamic', 'gregorian'], day('2026-12-20'), 10, delhi, 'en');
    expect(up.some((d) => d.items.some((i) => i.name === 'Christmas'))).toBe(true);
    const dg = calendarDigest(['gregorian', 'hindu-purnimanta'], day('2026-12-25'), delhi, 'en');
    expect(dg.title).toContain('Christmas');
    expect(dg.body).toContain('Gregorian');
  });
});
