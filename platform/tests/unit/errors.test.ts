import { describe, expect, it } from 'vitest';
import { detailChoices, detailOf, errorCodeOf, errorCodes, failureOf, missingWords, missingWordsOf, sentenceKeyOf, type ErrorCode } from '@/lib/errors';
import { messages } from '@/lib/i18n/messages';

const { ar, en } = messages;

describe('error codes', () => {
  it('recognises the codes the database raises', () => {
    expect(errorCodeOf('FORBIDDEN')).toBe('FORBIDDEN');
    expect(errorCodeOf('LAST_OWNER')).toBe('LAST_OWNER');
    expect(errorCodeOf('  NOT_FOUND  ')).toBe('NOT_FOUND');
  });

  it('never passes database text through to the interface', () => {
    for (const raw of [
      'duplicate key value violates unique constraint "memberships_user_id_org_id_key"',
      'permission denied for table ledger_entries',
      'relation "public.secret" does not exist',
      '',
      null,
      undefined,
    ]) {
      expect(errorCodeOf(raw)).toBe('INTERNAL');
    }
  });

  it('has a sentence in both languages for every code', () => {
    for (const code of errorCodes) {
      expect((ar.errors as Record<string, string>)[code], `ar ${code}`).toBeTruthy();
      expect((en.errors as Record<string, string>)[code], `en ${code}`).toBeTruthy();
    }
  });

  it('recognises the codes of the campaign commands', () => {
    for (const code of ['INVALID_STATE', 'CAMPAIGN_INCOMPLETE', 'TERMS_OUTDATED', 'FILE_TOO_LARGE', 'ALREADY_FUNDED', 'CAMPAIGN_LOCKED', 'TERMS_FROZEN'] as const) {
      expect(errorCodeOf(code), code).toBe(code);
    }
    expect(new Set(errorCodes).size).toBe(errorCodes.length);
  });
});

describe('what a refusal lists as missing', () => {
  const lists = ['CAMPAIGN_INCOMPLETE', 'TERMS_INCOMPLETE', 'SETTLE_BLOCKED'] as const;

  it('is kept for the three codes that carry a list, when every item is a known word', () => {
    expect(detailOf('CAMPAIGN_INCOMPLETE', 'objective,requested_budget,raw_content')).toBe('objective,requested_budget,raw_content');
    expect(detailOf('TERMS_INCOMPLETE', 'commercial_terms,instructions')).toBe('commercial_terms,instructions');
    expect(detailOf('SETTLE_BLOCKED', 'clips_in_review,open_appeals,reserved_balance,earning_window')).toBe('clips_in_review,open_appeals,reserved_balance,earning_window');
    expect(detailOf('TERMS_INCOMPLETE', 'instructions')).toBe('instructions');
    expect(detailOf('CAMPAIGN_INCOMPLETE', ' objective , raw_content ')).toBe('objective,raw_content');
    for (const code of lists) for (const word of missingWords) expect(detailOf(code, word), `${code} ${word}`).toBe(word);
  });

  it('is dropped whole when anything in it is not one of the known words', () => {
    for (const details of [
      'objective,password',
      'Key (id)=(7) already exists.',
      'objective;raw_content',
      'objective,',
      ',',
      '',
      'OBJECTIVE',
      null,
      undefined,
    ]) {
      for (const code of lists) expect(detailOf(code, details), `${code} ${details}`).toBeUndefined();
    }
  });

  it('is never taken from any other refusal, whatever it says', () => {
    for (const code of errorCodes.filter((value) => !(lists as readonly string[]).includes(value))) {
      expect(detailOf(code, 'objective'), code).toBeUndefined();
    }
  });

  it('reaches an action as a code and, for the three lists, the words', () => {
    expect(failureOf({ message: 'SETTLE_BLOCKED', details: 'clips_in_review,open_appeals' })).toEqual({ code: 'SETTLE_BLOCKED', detail: 'clips_in_review,open_appeals' });
    expect(failureOf({ message: 'CAMPAIGN_INCOMPLETE', details: null })).toEqual({ code: 'CAMPAIGN_INCOMPLETE' });
    expect(failureOf({ message: 'FORBIDDEN', details: 'objective' })).toEqual({ code: 'FORBIDDEN' });
    expect(failureOf({ message: 'duplicate key value violates unique constraint "campaigns_code_key"', details: 'Key (code)=(CM-1) already exists.' })).toEqual({
      code: 'INTERNAL',
    });
    for (const error of [null, undefined, {}, { message: null }]) expect(failureOf(error), JSON.stringify(error)).toEqual({ code: 'INTERNAL' });
    expect('detail' in failureOf({ message: 'FORBIDDEN', details: 'objective' })).toBe(false);
  });

  it('is one word that chooses a more exact sentence, for the codes that have such words', () => {
    expect(detailChoices).toEqual({
      CLIP_DUPLICATE: ['own'],
      SUBMISSIONS_CLOSED: ['paused', 'ended', 'closed'],
      ACCOUNT_MISMATCH: ['platform', 'handle'],
      ACCOUNT_TAKEN: ['own'],
      INVALID_STATE: ['not_suspended', 'kind', 'active'],
      PAYOUT_BLOCKED: ['flag', 'clipper', 'suspended_clip'],
    });
    for (const [code, words] of Object.entries(detailChoices) as [ErrorCode, readonly string[]][]) {
      for (const word of words) {
        expect(failureOf({ message: code, details: word })).toEqual({ code, detail: word });
        expect(sentenceKeyOf({ code, detail: word })).toBe(`${code}_${word}`);
      }
      for (const other of ['somebody', 'OWN', 'own,paused', ' own', '', 'objective', null]) {
        expect(failureOf({ message: code, details: other }), `${code} ${other}`).toEqual({ code });
      }
      expect(sentenceKeyOf({ code }), code).toBe(code);
      expect(sentenceKeyOf({ code, detail: 'somebody' }), code).toBe(code);
    }
    expect(failureOf({ message: 'ACCOUNT_IN_USE', details: 'own' })).toEqual({ code: 'ACCOUNT_IN_USE' });
    expect(sentenceKeyOf({ code: 'SETTLE_BLOCKED', detail: 'clips_in_review' })).toBe('SETTLE_BLOCKED');
  });

  it('is the seconds to wait when a limit was met, and only then', () => {
    expect(failureOf({ message: 'RATE_LIMITED', details: '1' })).toEqual({ code: 'RATE_LIMITED', retryAfterSeconds: 1 });
    expect(failureOf({ message: 'RATE_LIMITED', details: '86400' })).toEqual({ code: 'RATE_LIMITED', retryAfterSeconds: 86_400 });
    for (const details of ['0', '-5', '86401', '100000', '1.5', '1e3', ' 60', '60 seconds', '', null, undefined]) {
      expect(failureOf({ message: 'RATE_LIMITED', details }), String(details)).toEqual({ code: 'RATE_LIMITED' });
    }
    expect(failureOf({ message: 'CLIP_DUPLICATE', details: '60' })).toEqual({ code: 'CLIP_DUPLICATE' });
  });

  it('is the wrong field, when the database judged an account name or a platform', () => {
    expect(failureOf({ message: 'VALIDATION_FAILED', details: 'handle' })).toEqual({ code: 'VALIDATION_FAILED', fields: { handle: 'INVALID' } });
    expect(failureOf({ message: 'VALIDATION_FAILED', details: 'platform' })).toEqual({ code: 'VALIDATION_FAILED', fields: { platform: 'INVALID' } });
    for (const details of ['consent_version', 'decision', 'constructor', '', null]) expect(failureOf({ message: 'VALIDATION_FAILED', details }), String(details)).toEqual({ code: 'VALIDATION_FAILED' });
  });

  it('is read back as words, in the order given, unknown ones left out', () => {
    expect(missingWordsOf('objective,requested_budget,raw_content')).toEqual(['objective', 'requested_budget', 'raw_content']);
    expect(missingWordsOf('raw_content, nonsense ,objective')).toEqual(['raw_content', 'objective']);
    for (const detail of [undefined, null, '', 'nothing known here']) expect(missingWordsOf(detail), String(detail)).toEqual([]);
  });

  it('has a text in both languages for each of the words', () => {
    for (const word of missingWords) {
      expect((ar.campaigns.missing as Record<string, string>)[word], `ar ${word}`).toBeTruthy();
      expect((en.campaigns.missing as Record<string, string>)[word], `en ${word}`).toBeTruthy();
    }
  });
});
