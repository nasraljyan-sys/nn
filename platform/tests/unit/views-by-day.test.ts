import { describe, expect, it } from 'vitest';
import { axisEnd, MOST_DAYS, viewsByDay, type DayViews } from '@/lib/results/days';
import { dayViewsOf } from '@/lib/results/narrow';

const add = (day: string, views: number, platform: DayViews['platform'] = 'tiktok'): DayViews => ({ day, views, platform });

/** What each reading adds, and to which day, is the database's: supabase/tests/open-campaigns.test.ts. */
describe('approved views by the day they were read', () => {
  it('have a column for every day between the first and the last, whatever order they come in', () => {
    const series = viewsByDay([add('2026-12-05', 7_000, 'youtube'), add('2026-12-05', 30_000), add('2026-12-03', 10_000)]);
    expect(series).toMatchObject({ platforms: ['tiktok', 'youtube'], step: 1, total: 47_000 });
    expect(series?.days.map(({ day, views, total }) => [day, views, total])).toEqual([
      ['2026-12-03', [10_000, 0], 10_000],
      ['2026-12-04', [0, 0], 0],
      ['2026-12-05', [30_000, 7_000], 37_000],
    ]);
  });

  it('are drawn by the week for a long campaign, and lose nothing', () => {
    const start = Date.parse('2026-10-01T09:00:00Z');
    const series = viewsByDay(Array.from({ length: MOST_DAYS + 6 }, (_, i) => add(new Date(start + i * 86_400_000).toISOString().slice(0, 10), 100)));
    expect(series?.step).toBe(7);
    expect(series?.days).toHaveLength(Math.ceil((MOST_DAYS + 6) / 7));
    expect(series?.days[0]).toMatchObject({ day: '2026-10-01', last: '2026-10-07', total: 700 });
    expect(series?.days.at(-1)?.last).toBe('2026-11-20');
    expect(series?.total).toBe((MOST_DAYS + 6) * 100);
  });

  it('are nothing to draw without a view', () => {
    expect(viewsByDay([])).toBeNull();
    expect(viewsByDay([add('2026-12-03', 0)])).toBeNull();
  });

  it('are read value by value: a row of another shape is left out', () => {
    expect(dayViewsOf(add('2026-12-03', 5))).toEqual(add('2026-12-03', 5));
    for (const other of [null, 'x', { day: '2026-12-03', platform: 'myspace', views: 5 }, { day: '2026-12-03', platform: 'tiktok', views: 1.5 }]) expect(dayViewsOf(other)).toBeNull();
  });

  it('end the axis at a round number at or above the highest column', () => {
    expect([1, 37_000, 96_400, 100, 0].map(axisEnd)).toEqual([1, 40_000, 100_000, 100, 1]);
  });
});
