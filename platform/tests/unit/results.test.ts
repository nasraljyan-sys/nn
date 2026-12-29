import { describe, expect, it } from 'vitest';
import { failureOf } from '@/lib/errors';
import { messages } from '@/lib/i18n/messages';
import { viewColumns } from '@/lib/results/columns';
import { clipFigureOf, clipperRewardOf, performanceOf, totalFigureOf } from '@/lib/results/narrow';
import * as words from '@/lib/results/vocabulary';
import { appealDecisionInput, appealInput } from '@/lib/validation/appeals';

const id = '11111111-1111-4111-8111-111111111111';
const figure = { views: 12_500, source: 'manual', captured_at: '2026-12-23T10:00:00Z' };

describe('a view count that reaches a page', () => {
  it('is not read without where it came from and when', () => {
    const row = { clip_id: id, figure, earned: 0, is_simulated: true };
    expect(clipFigureOf(row)?.figure).toEqual(figure);
    for (const missing of ['views', 'source', 'captured_at']) expect(clipFigureOf({ ...row, figure: { ...figure, [missing]: undefined } })?.figure, missing).toBeNull();
    expect(clipFigureOf({ ...row, figure: { ...figure, source: 'guess' } })?.figure).toBeNull();
  });
  it('is not read in a reward either, while a fixed reward has none', () => {
    const reward = { hold_id: id, clip_id: id, platform: 'tiktok', campaign_title_ar: 'x', amount: 500, status: 'held', release_at: 'a', created_at: 'b', is_simulated: true };
    expect(clipperRewardOf({ ...reward, views: null })?.figure).toBeNull();
    expect(clipperRewardOf({ ...reward, ...figure })?.figure).toEqual(figure);
    expect(clipperRewardOf({ ...reward, views: 5 })).toBeNull();
  });
  it('of many clips says the source they share, or that they do not', () => {
    expect(totalFigureOf({ views: 0, clips: 0, source: null, oldest_at: null, latest_at: null })).toMatchObject({ views: 0, source: null });
    expect(totalFigureOf({ views: 9, clips: 2, source: 'mixed', oldest_at: 'a', latest_at: 'b' })?.source).toBe('mixed');
  });
  it('of a client’s campaigns comes with whether the money is simulated', () => {
    const answer = { campaigns: 1, views: { views: 0, clips: 0 }, budget: 1, spent: 0, reserved: 0, remaining: 1, cost_per_1000: null, is_simulated: true, platforms: [], top: [] };
    expect(performanceOf(answer)).not.toBeNull();
    expect(performanceOf({ ...answer, is_simulated: undefined })).toBeNull();
  });
});

describe('columns of clips', () => {
  const of = (...views: number[]) => viewColumns(views.map((count) => ({ label: 'x', views: count })));
  it('are written whole while small, and in thousands, rounded down, when not', () => {
    expect(of(9_999, 0)).toMatchObject({ thousands: false, columns: [{ display: '9,999' }, { display: '0' }] });
    expect(of(212_499, 1_499, 12_000, 99, 9_990, 1_250_000).columns.map((column) => column.display)).toEqual(['212', '1.4', '12', '0', '9.9', '1,250']);
    expect(of(58_990, 42_600, 31_000).columns.map((column) => column.display)).toEqual(['58.9', '42.6', '31']);
    expect(of()).toEqual({ thousands: false, columns: [] });
  });
  it('keep the exact count for their height, and highlight the tallest once', () => {
    const { columns } = viewColumns([20_000, 20_000].map((views) => ({ label: 'x', views })), { highlight: true });
    expect(columns.map((column) => [column.value, column.highlight])).toEqual([[20_000, true], [20_000, false]]);
  });
});

describe('an appeal', () => {
  it('needs words, and its decision one of two outcomes and a reason', () => {
    expect(appealInput.safeParse({ clip_id: id, body: '  قصير  ' }).success).toBe(false);
    expect(appealInput.parse({ clip_id: id, body: ' نشرته من الحلقة المعتمدة ' })).toEqual({ clipId: id, body: 'نشرته من الحلقة المعتمدة' });
    expect(appealDecisionInput.safeParse({ appeal_id: id, outcome: 'open', reason: 'enough' }).success).toBe(false);
    expect(appealDecisionInput.safeParse({ appeal_id: id, outcome: 'upheld', reason: ' ' }).success).toBe(false);
    expect(failureOf({ message: 'VALIDATION_FAILED', details: 'body' })).toEqual({ code: 'VALIDATION_FAILED', fields: { body: 'INVALID' } });
  });
  it('has a word for each state, filter and cause in both languages', () => {
    for (const { appeals, results } of [messages.ar, messages.en]) {
      for (const status of words.appealStatuses) expect(appeals.status[status]).toBeTruthy();
      for (const against of words.appealAgainst) expect(appeals.admin.against[against]).toBeTruthy();
      for (const show of words.appealShows) expect(appeals.admin.show[show]).toBeTruthy();
      for (const show of words.rewardShows) expect(results.earnings.show[show]).toBeTruthy();
    }
  });
});
