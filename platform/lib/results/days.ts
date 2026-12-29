import type { Platform } from '@/lib/campaigns/types';
import { platforms as order } from '@/lib/campaigns/vocabulary';
import { riyadhDayOf } from '@/lib/dates';

/** One approved reading of one clip, as the person may read it. */
export interface CountedReading {
  clip_id: string;
  platform: Platform;
  views: number;
  captured_at: string;
}

export interface DayColumn {
  /** The first day of the column, `YYYY-MM-DD` in Riyadh; its last one too, unless it is a week. */
  day: string;
  last: string;
  /** What the readings of these days added, in the order of `DaySeries.platforms`. */
  views: number[];
  total: number;
}
export interface DaySeries {
  platforms: Platform[];
  days: DayColumn[];
  /** Days in one column: a long campaign is drawn by the week. */
  step: 1 | 7;
  total: number;
}

const DAY = 86_400_000;
/** More days than this are drawn by the week. */
export const MOST_DAYS = 45;
const atNoon = (day: string) => Date.parse(`${day}T09:00:00Z`);

/**
 * Approved views by the day they were read. A clip is worth its highest reading so far
 * (BR-4.4), so a reading adds only what it has above the ones before it, and all the columns
 * together are the total the report states. Null when there is nothing to draw.
 */
export function viewsByDay(readings: CountedReading[]): DaySeries | null {
  const sorted = [...readings].sort((a, b) => Date.parse(a.captured_at) - Date.parse(b.captured_at));
  const highest = new Map<string, number>();
  const added: { day: string; platform: Platform; views: number }[] = [];
  for (const { clip_id: clip, platform, views, captured_at: at } of sorted) {
    const before = highest.get(clip) ?? 0;
    if (views <= before) continue;
    highest.set(clip, views);
    added.push({ day: riyadhDayOf(at), platform, views: views - before });
  }
  const first = added[0]?.day;
  const last = added.at(-1)?.day;
  if (first === undefined || last === undefined) return null;

  const platforms = order.filter((platform) => added.some((x) => x.platform === platform));
  const length = Math.round((atNoon(last) - atNoon(first)) / DAY) + 1;
  const step = length > MOST_DAYS ? 7 : 1;
  const dayAt = (index: number) => riyadhDayOf(new Date(atNoon(first) + index * DAY));
  const days: DayColumn[] = Array.from({ length: Math.ceil(length / step) }, (_, i) => ({
    day: dayAt(i * step),
    last: dayAt(Math.min(i * step + step, length) - 1),
    views: platforms.map(() => 0),
    total: 0,
  }));
  for (const { day, platform, views } of added) {
    const column = days[Math.floor(Math.round((atNoon(day) - atNoon(first)) / DAY) / step)];
    const at = platforms.indexOf(platform);
    if (!column) continue;
    column.views[at] = (column.views[at] ?? 0) + views;
    column.total += views;
  }
  return { platforms, days, step, total: days.reduce((sum, { total }) => sum + total, 0) };
}

/** The end of the axis: a round number at or above the highest column. */
export function axisEnd(highest: number): number {
  if (highest <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(highest));
  return ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8].find((m) => m * power >= highest) ?? 10) * power;
}
