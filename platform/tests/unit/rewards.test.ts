import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isTime, riyadhMomentIso } from '@/lib/dates';
import { failureOf } from '@/lib/errors';
import { messages } from '@/lib/i18n/messages';
import { clipRewardDetailOf, listedHoldOf, queuedFlagOf, queuedReadingOf, rewardTotalsOf } from '@/lib/rewards/narrow';
import { caseOffer, flagOffer, readingOffer } from '@/lib/rewards/offers';
import * as words from '@/lib/rewards/vocabulary';
import { flagRaiseInput, parseViewCount, readingInput, readingRejectInput, reverseInput } from '@/lib/validation/rewards';

const id = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';

describe('a view count as typed', () => {
  it('takes whole numbers, grouped or not, in either kind of digits', () => {
    expect(['0', '12500', '12,500', ' 1,234,567 ', '\u0661\u0662\u0665\u0660\u0660', '1000000000000'].map(parseViewCount)).toEqual([0, 12500, 12500, 1234567, 12500, 1e12]);
  });
  it('refuses whatever could mean another number', () => {
    for (const typed of ['', '-5', '12.5', '12.500', '12,5', '1,2500', '12 500', '1e5', '0x10', '12500 views', '1000000000001', '99999999999999']) expect(parseViewCount(typed), typed).toBeNull();
  });
});

describe('a reading', () => {
  beforeEach(() => void vi.useFakeTimers({ now: new Date('2026-12-23T12:00:00Z') }));
  afterEach(() => void vi.useRealTimers());
  const good = { clip_id: id, views: '12,500', captured_day: '2026-12-23', captured_time: '14:59', proof: `${id}/${other}` };
  const wrongIn = (part: object) => Object.fromEntries((readingInput.safeParse({ ...good, ...part }).error?.issues ?? []).map((issue) => [String(issue.path[0]), 1]));

  it('names its moment in Riyadh time', () => {
    expect(readingInput.parse(good)).toEqual({ clipId: id, views: 12500, capturedAt: '2026-12-23T14:59:00+03:00', path: `${id}/${other}` });
    expect(riyadhMomentIso('2026-01-01', '00:05')).toBe('2026-01-01T00:05:00+03:00');
    expect(['24:00', '9:30', '12:60', '12:30:01', 5].filter(isTime)).toEqual([]);
    expect(() => riyadhMomentIso('2026-02-30', '10:00')).toThrow(RangeError);
  });
  it('is refused in the field that is wrong', () => {
    expect(wrongIn({ captured_time: '15:01' })).toEqual({ captured_day: 1 }); // a minute from now
    expect(wrongIn({ captured_day: '2026-02-30', views: 'x', proof: '' })).toEqual({ captured_day: 1, views: 1, proof: 1 });
    expect(wrongIn({ proof: `${other}/${id}` })).toEqual({ proof: 1 });
    expect(wrongIn({ clip_id: '../x' })).toMatchObject({ clip_id: 1 });
  });
  it('needs a reason to be rejected, as every flag and reversal does', () => {
    expect(readingRejectInput.safeParse({ snapshot_id: id, reason: ' a ' }).success).toBe(false);
    expect(flagRaiseInput.safeParse({ clip_id: id, signal: 'guess', severity: 'low', reason: 'enough' }).success).toBe(false);
    expect(reverseInput.safeParse({ flag_id: id, reason_code: "X1'; --", review_note: 'enough' }).success).toBe(false);
    expect(reverseInput.parse({ flag_id: id, reason_code: 'X1', review_note: ' enough ' })).toEqual({ flagId: id, reasonCode: 'X1', note: 'enough' });
  });
});

describe('what is offered', () => {
  const waiting = { status: 'recorded', can_decide: true, recorded_by_me: false } as const;
  it('approves only another’s waiting reading of a clip that runs; the recorder may still reject', () => {
    expect(readingOffer(waiting, 'approved', true)).toEqual({ approve: true, reject: true, why: null });
    expect(readingOffer({ ...waiting, can_decide: false, recorded_by_me: true }, 'approved', true)).toEqual({ approve: false, reject: true, why: 'own_entry' });
    expect(readingOffer(waiting, 'suspended', true)).toMatchObject({ approve: false, why: 'suspended' });
    expect(readingOffer(waiting, 'reversed', true)).toMatchObject({ approve: false, why: 'clip_over' });
    expect(readingOffer(waiting, 'approved', false)).toMatchObject({ approve: false, reject: false });
    expect(readingOffer({ ...waiting, status: 'approved' }, 'approved', true)).toMatchObject({ approve: false, reject: false });
  });

  const can = { record: true, raise: true, manage: true, dual_control: true };
  const flag = { status: 'open', raised_by_me: false, reversal_id: null } as const;
  const scene = (status: string, flags: object[], who = can) => ({ clip: { status }, flags, can: who }) as unknown as Parameters<typeof caseOffer>[0];
  it('walks a flagged clip through its steps in order', () => {
    expect(caseOffer(scene('approved', []))).toEqual({ record: true, raise: true, suspend: false, reinstate: false });
    expect(caseOffer(scene('approved', [flag]))).toMatchObject({ suspend: true, reinstate: false });
    expect(flagOffer(flag, scene('approved', [flag]))).toMatchObject({ decide: true, confirm: false, why: 'not_suspended' });
    expect(flagOffer(flag, scene('suspended', [flag]))).toMatchObject({ confirm: true, why: null, reverse: false });
    const confirmed = { ...flag, status: 'confirmed' } as const;
    expect(flagOffer(confirmed, scene('suspended', [confirmed]))).toMatchObject({ decide: false, reverse: true });
    expect(flagOffer(confirmed, scene('suspended', [confirmed, flag]))).toMatchObject({ reverse: false });
    expect(caseOffer(scene('suspended', [confirmed]))).toMatchObject({ reinstate: true, suspend: false });
    expect(caseOffer(scene('reversed', [confirmed]))).toEqual({ record: false, raise: false, suspend: false, reinstate: false });
  });
  it('leaves confirming and reversing to someone other than who raised it', () => {
    const mine = { ...flag, raised_by_me: true };
    expect(flagOffer(mine, scene('suspended', [mine]))).toMatchObject({ decide: true, confirm: false, why: 'own_flag' });
    expect(flagOffer({ ...mine, status: 'confirmed' }, scene('suspended', []))).toMatchObject({ reverse: false });
    expect(flagOffer(mine, scene('suspended', [mine], { ...can, dual_control: false }))).toMatchObject({ confirm: true });
    expect(flagOffer(flag, scene('suspended', [flag], { ...can, manage: false }))).toEqual({ decide: false, confirm: false, why: null, reverse: false });
  });
});

describe('answers and texts', () => {
  it('reads an answer that lacks what it needs as nothing', () => {
    for (const read of [clipRewardDetailOf, listedHoldOf, queuedFlagOf, queuedReadingOf, rewardTotalsOf]) for (const answer of [null, [], {}, 'x', { clip: {} }]) expect(read(answer)).toBeNull();
    const totals = { reserved: 0, held: 7500, released: 0, reversed: 0, uncovered: 0, is_simulated: true };
    expect(rewardTotalsOf(totals)).toEqual(totals);
    expect(rewardTotalsOf({ ...totals, held: 75.5 })).toBeNull();
    expect(rewardTotalsOf({ ...totals, held: '7500' })).toBeNull();
  });
  it('has a text in both languages for every word', () => {
    for (const texts of [messages.ar.rewards, messages.en.rewards]) {
      const has = (group: object, list: readonly string[]) => list.forEach((key) => expect((group as Record<string, string>)[key], key).toBeTruthy());
      has(texts.reading, words.readingStatuses);
      has(texts.source, words.readingSources);
      has(texts.flag, words.flagStatuses);
      has(texts.severity, words.flagSeverities);
      has(texts.signal, words.flagSignals);
      has(texts.hold, words.holdStatuses);
      has(texts.blocked, words.holdBlocks);
    }
  });
  it('says which step is missing when a flag cannot be confirmed yet, and nothing of other details', () => {
    expect(failureOf({ message: 'INVALID_STATE', details: 'not_suspended' })).toEqual({ code: 'INVALID_STATE', detail: 'not_suspended' });
    expect(failureOf({ message: 'INVALID_STATE', details: 'clip' })).toEqual({ code: 'INVALID_STATE' });
    expect(failureOf({ message: 'SETTLE_BLOCKED', details: 'readings_waiting,suspended_clips' }).detail).toBe('readings_waiting,suspended_clips');
  });
});
