import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import { brandShows, clipShows } from '@/lib/clips/vocabulary';
import { fieldErrors } from '@/lib/validation/auth';
import {
  accountAddInput,
  accountCheckInput,
  accountIdInput,
  clientOpinionInput,
  clipDecisionInput,
  clipIdInput,
  clipResubmitInput,
  clipShowParam,
  clipSubmitInput,
} from '@/lib/validation/clips';

const ID = '11111111-2222-4333-8444-555555555555';
const ID2 = '99999999-2222-4333-8444-555555555555';

/** The names of the wrong fields, or the value that came out. */
function read(schema: z.ZodType, input: Record<string, unknown>): unknown {
  const result = schema.safeParse(input);
  return result.success ? result.data : Object.keys(fieldErrors(result.error)).sort();
}

describe('submitting a clip', () => {
  const form = { campaign_id: ID, social_account_id: ID2, url: '  https://youtu.be/Zx9-Kq_7TbA\n' };

  it('takes the two ids and the link as typed, without judging the link', () => {
    expect(read(clipSubmitInput, form)).toEqual({ campaignId: ID, accountId: ID2, url: 'https://youtu.be/Zx9-Kq_7TbA' });
    expect(read(clipSubmitInput, { ...form, url: 'not a link' })).toMatchObject({ url: 'not a link' });
    expect(read(clipSubmitInput, { ...form, url: 'a'.repeat(500) })).toMatchObject({ url: 'a'.repeat(500) });
  });

  it('names every wrong field at once', () => {
    expect(read(clipSubmitInput, { campaign_id: null, social_account_id: 'x', url: '  ' })).toEqual(['campaign_id', 'social_account_id', 'url']);
    expect(read(clipSubmitInput, { ...form, url: 'a'.repeat(501) })).toEqual(['url']);
    expect(read(clipSubmitInput, { ...form, campaign_id: ID.replace('4333', '4ABC') })).toEqual(['campaign_id']);
  });
});

describe('one clip', () => {
  it('BR-3.6 is resubmitted with an optional note', () => {
    expect(read(clipIdInput, { clip_id: ID })).toEqual({ clipId: ID });
    expect(read(clipIdInput, { clip_id: '' })).toEqual(['clip_id']);
    expect(read(clipResubmitInput, { clip_id: ID, resubmit_note: ' Sound fixed ' })).toEqual({ clipId: ID, note: 'Sound fixed' });
    for (const blank of [null, '', '   ']) expect(read(clipResubmitInput, { clip_id: ID, resubmit_note: blank })).toEqual({ clipId: ID, note: null });
    expect(read(clipResubmitInput, { clip_id: ID, resubmit_note: 'a'.repeat(1001) })).toEqual(['resubmit_note']);
  });
});

describe('BR-3.5 a decision, and the client\'s opinion', () => {
  const form = { clip_id: ID, decision: 'reject', reason_code: 'R1', review_note: ' Not the campaign ' };

  it('needs a reason and an explanation unless it is an acceptance', () => {
    expect(read(clipDecisionInput, form)).toEqual({ clipId: ID, decision: 'reject', reasonCode: 'R1', note: 'Not the campaign' });
    expect(read(clipDecisionInput, { ...form, decision: 'request_changes', reason_code: 'F12' })).toMatchObject({ decision: 'request_changes', reasonCode: 'F12' });
    for (const decision of ['request_changes', 'reject']) {
      expect(read(clipDecisionInput, { ...form, decision, reason_code: null, review_note: 'ab' }), decision).toEqual(['reason_code', 'review_note']);
      expect(read(clipDecisionInput, { ...form, decision, review_note: 'a'.repeat(1001) }), decision).toEqual(['review_note']);
      expect(read(clipDecisionInput, { ...form, decision, review_note: 'abc' }), decision).toMatchObject({ note: 'abc' });
    }
  });

  it('accepts with an optional note, and ignores a reason', () => {
    expect(read(clipDecisionInput, { ...form, decision: 'approve', reason_code: 'nonsense', review_note: '' })).toEqual({ clipId: ID, decision: 'approve', reasonCode: null, note: null });
    expect(read(clipDecisionInput, { ...form, decision: 'approve', review_note: 'ok' })).toMatchObject({ reasonCode: null, note: 'ok' });
    expect(read(clipDecisionInput, { ...form, decision: 'approve', review_note: 'a'.repeat(1001) })).toEqual(['review_note']);
  });

  it('never tidies a reason code', () => {
    for (const code of [' R1', 'r1', 'R', 'R123', 'R1\n', '', ['R1', 'R2']]) expect(read(clipDecisionInput, { ...form, reason_code: code }), String(code)).toEqual(['reason_code']);
  });

  it('knows only the decisions of its side', () => {
    for (const decision of ['suspend', 'APPROVE', '', null]) expect(read(clipDecisionInput, { ...form, decision }), String(decision)).toEqual(['decision']);
    expect(read(clientOpinionInput, { ...form, decision: 'request_changes' })).toEqual(['decision']);
    expect(read(clientOpinionInput, form)).toEqual({ clipId: ID, decision: 'reject', reasonCode: 'R1', note: 'Not the campaign' });
    expect(read(clientOpinionInput, { clip_id: ID, decision: 'approve', reason_code: null, review_note: null })).toEqual({ clipId: ID, decision: 'approve', reasonCode: null, note: null });
    expect(read(clipDecisionInput, { ...form, clip_id: 'x' })).toEqual(['clip_id']);
  });
});

describe('BR-3.3 a social account', () => {
  const form = { platform: 'tiktok', handle: ' @Rayan.Clips ', account_consent: 'on' };

  it('is added with a platform, a name and the ticked consent; the name is left to the database', () => {
    expect(read(accountAddInput, form)).toEqual({ platform: 'tiktok', handle: '@Rayan.Clips' });
    expect(read(accountAddInput, { ...form, handle: 'https://www.tiktok.com/@rayan.clips' })).toMatchObject({ handle: 'https://www.tiktok.com/@rayan.clips' });
    expect(read(accountAddInput, { ...form, handle: 'a'.repeat(200) })).toMatchObject({ handle: 'a'.repeat(200) });
    for (const handle of ['', 'two words', 'a'.repeat(201)]) expect(read(accountAddInput, { ...form, handle }), handle).toEqual(['handle']);
    for (const consent of [null, '', 'off', 'yes']) expect(read(accountAddInput, { ...form, account_consent: consent }), String(consent)).toEqual(['account_consent']);
    expect(read(accountAddInput, { platform: 'facebook', handle: null, account_consent: null })).toEqual(['account_consent', 'handle', 'platform']);
    expect(read(accountIdInput, { account_id: ID })).toEqual({ accountId: ID });
    expect(read(accountIdInput, { account_id: null })).toEqual(['account_id']);
  });

  it('is checked by hand: not passing needs a note', () => {
    expect(read(accountCheckInput, { account_id: ID, verdict: 'verified', reason: null })).toEqual({ accountId: ID, verified: true, note: null });
    expect(read(accountCheckInput, { account_id: ID, verdict: 'refused', reason: ' The code is not there ' })).toEqual({ accountId: ID, verified: false, note: 'The code is not there' });
    expect(read(accountCheckInput, { account_id: ID, verdict: 'refused', reason: 'no' })).toEqual(['reason']);
    expect(read(accountCheckInput, { account_id: ID, verdict: 'refused', reason: 'a'.repeat(500) })).toMatchObject({ verified: false });
    for (const verdict of ['verified', 'refused']) expect(read(accountCheckInput, { account_id: ID, verdict, reason: 'a'.repeat(501) }), verdict).toEqual(['reason']);
    expect(read(accountCheckInput, { account_id: 'x', verdict: 'maybe', reason: null })).toEqual(['account_id', 'verdict']);
  });
});

describe('the filter of a list', () => {
  it('is one of the words of that list, or nothing', () => {
    expect(clipShowParam('waiting', clipShows)).toBe('waiting');
    expect(clipShowParam(['rejected', 'all'], clipShows)).toBe('rejected');
    expect(clipShowParam('awaiting', brandShows)).toBe('awaiting');
    for (const value of ['awaiting', 'suspended', '', undefined]) expect(clipShowParam(value, clipShows), String(value)).toBeUndefined();
  });
});
