import { riyadhDayOf, todayInRiyadh } from '@/lib/dates';
import type { Locale } from '@/lib/i18n/routing';

/**
 * A moment taken apart for dense lists, where rows stand under their day or give the day and
 * the hour a line each. Riyadh's days and hours, Latin digits, as in lib/format.ts.
 */
const tag = (locale: Locale) => (locale === 'ar' ? 'ar-u-nu-latn-ca-gregory' : 'en-GB');

/** "24 December"; the year only when it is not this one. */
export function shortDay(value: string, locale: Locale, now: Date = new Date()): string {
  const day = riyadhDayOf(value);
  const thisYear = day.slice(0, 4) === todayInRiyadh(now).slice(0, 4);
  return new Intl.DateTimeFormat(tag(locale), { day: 'numeric', month: locale === 'ar' ? 'long' : 'short', ...(thisYear ? {} : { year: 'numeric' }), timeZone: 'Asia/Riyadh' }).format(new Date(value));
}

/** "22:03". */
export function clock(value: string): string {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Riyadh' }).format(new Date(value));
}

/** "Today" or "Yesterday", in the reader's language; null for any other day. */
export function nearDay(value: string, locale: Locale, now: Date = new Date()): string | null {
  const days = Math.round((Date.parse(todayInRiyadh(now)) - Date.parse(riyadhDayOf(value))) / 86_400_000);
  if (days !== 0 && days !== 1) return null;
  const word = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(-days, 'day');
  return word.charAt(0).toLocaleUpperCase(locale) + word.slice(1);
}

/** Rows that come newest first, cut where the day changes. */
export function byDay<Row>(rows: readonly Row[], momentOf: (row: Row) => string): { day: string; at: string; rows: Row[] }[] {
  const groups: { day: string; at: string; rows: Row[] }[] = [];
  for (const row of rows) {
    const at = momentOf(row);
    const day = riyadhDayOf(at);
    const last = groups.at(-1);
    if (last?.day === day) last.rows.push(row);
    else groups.push({ day, at, rows: [row] });
  }
  return groups;
}
