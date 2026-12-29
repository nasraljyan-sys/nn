import { describe, expect, it } from 'vitest';
import { axisEnd, MOST_DAYS, viewsByDay, type CountedReading } from '@/lib/results/days';

const read = (clip: string, views: number, at: string, platform: CountedReading['platform'] = 'tiktok'): CountedReading => ({ clip_id: clip, views, captured_at: at, platform });

describe('approved views by the day they were read', () => {
  it('counts only what a reading has above the clip’s highest before it', () => {
    const series = viewsByDay([
      read('a', 40_000, '2026-12-05T10:00:00Z'),
      read('a', 10_000, '2026-12-03T10:00:00Z'),
      read('a', 35_000, '2026-12-06T10:00:00Z'), // fewer than before: adds nothing (BR-4.4)
      read('b', 7_000, '2026-12-05T12:00:00Z', 'youtube'),
    ]);
    expect(series).toMatchObject({ platforms: ['tiktok', 'youtube'], step: 1, total: 47_000 });
    expect(series?.days.map(({ day, views, total }) => [day, views, total])).toEqual([
      ['2026-12-03', [10_000, 0], 10_000],
      ['2026-12-04', [0, 0], 0],
      ['2026-12-05', [30_000, 7_000], 37_000],
    ]);
  });

  it('takes the day in Riyadh, not in UTC', () => {
    expect(viewsByDay([read('a', 10, '2026-12-03T21:30:00Z')])?.days[0]?.day).toBe('2026-12-04');
  });

  it('draws a long campaign by the week, and loses nothing', () => {
    const start = Date.parse('2026-10-01T09:00:00Z');
    const readings = Array.from({ length: MOST_DAYS + 6 }, (_, i) => read('a', (i + 1) * 100, new Date(start + i * 86_400_000).toISOString()));
    const series = viewsByDay(readings);
    expect(series?.step).toBe(7);
    expect(series?.days).toHaveLength(Math.ceil((MOST_DAYS + 6) / 7));
    expect(series?.days[0]).toMatchObject({ day: '2026-10-01', last: '2026-10-07', total: 700 });
    expect(series?.days.at(-1)?.last).toBe('2026-11-20');
    expect(series?.total).toBe((MOST_DAYS + 6) * 100);
  });

  it('has nothing to draw without a reading above zero', () => {
    expect(viewsByDay([])).toBeNull();
    expect(viewsByDay([read('a', 0, '2026-12-03T10:00:00Z')])).toBeNull();
  });

  it('ends the axis at a round number at or above the highest column', () => {
    expect([1, 37_000, 96_400, 100, 0].map(axisEnd)).toEqual([1, 40_000, 100_000, 100, 1]);
  });
});
