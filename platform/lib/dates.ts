/**
 * Days, as people choose them in a form. A chosen day is a day in Riyadh, whatever the
 * server's or the browser's own time zone is: it starts at 00:00:00 and ends at 23:59:59
 * Riyadh time. Riyadh keeps UTC+3 all year, so the offset is written out.
 *
 * Pure: no server import, usable from a client component.
 */

const RIYADH_OFFSET = '+03:00';
const RIYADH_OFFSET_MS = 3 * 60 * 60 * 1000;
const dayPattern = /^(\d{4})-(\d{2})-(\d{2})$/;

/** `YYYY-MM-DD` naming a day that exists (2026-02-30 does not). */
export function isDay(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = dayPattern.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (year < 1) return false;
  const date = new Date(0);
  // setUTCFullYear, not Date.UTC: the latter reads the years 0–99 as 1900–1999.
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function checked(day: string): string {
  if (!isDay(day)) throw new RangeError('not a day');
  return day;
}

/** The first moment of a Riyadh day, as the database takes it. */
export function dayStartIso(day: string): string {
  return `${checked(day)}T00:00:00${RIYADH_OFFSET}`;
}

/** The last second of a Riyadh day. */
export function dayEndIso(day: string): string {
  return `${checked(day)}T23:59:59${RIYADH_OFFSET}`;
}

/** `HH:MM`, on a 24-hour clock. */
export function isTime(value: unknown): value is string {
  return typeof value === 'string' && /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(value);
}

/** A time of a Riyadh day, as the database takes it. */
export function riyadhMomentIso(day: string, time: string): string {
  if (!isTime(time)) throw new RangeError('not a time');
  return `${checked(day)}T${time}:00${RIYADH_OFFSET}`;
}

/** The Riyadh day a moment falls on. */
export function riyadhDayOf(value: string | Date): string {
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) throw new RangeError('not a moment');
  return new Date(time + RIYADH_OFFSET_MS).toISOString().slice(0, 10);
}

/** Today, in Riyadh. */
export function todayInRiyadh(now: Date = new Date()): string {
  return riyadhDayOf(now);
}
