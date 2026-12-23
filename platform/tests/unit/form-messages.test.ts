import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import { useFormMessages } from '@/components/auth/use-form-messages';
import type { ActionFailure } from '@/lib/errors';
import { messages } from '@/lib/i18n/messages';
import { renderWithTexts } from './with-texts';

type State = Parameters<typeof useFormMessages>[0];
interface Told {
  form: string | null;
  fields: Record<string, string | null>;
  values: Record<string, string>;
  words: string[];
}

/** A form reduced to what the hook tells it, written out so that a test can read it. */
function Probe({ state, names }: { state: State; names: string[] }) {
  const { formError, fieldError, valueOf, detailWords } = useFormMessages(state);
  const told: Told = {
    form: formError,
    fields: Object.fromEntries(names.map((name) => [name, fieldError(name) ?? null])),
    values: Object.fromEntries(names.map((name) => [name, valueOf(name, 'fallback')])),
    words: detailWords,
  };
  return createElement('script', { type: 'application/json', dangerouslySetInnerHTML: { __html: JSON.stringify(told) } });
}

function told(state: State, names: string[] = [], locale: 'ar' | 'en' = 'en'): Told {
  const html = renderWithTexts(locale, createElement(Probe, { state, names }));
  return JSON.parse(html.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '')) as Told;
}

const failure = (change: Partial<ActionFailure>): ActionFailure => ({ ok: false, code: 'VALIDATION_FAILED', ...change });
const { en, ar } = messages;

describe('what a form is told after an action', () => {
  it('nothing, before anything was sent and after a success', () => {
    for (const state of [null, { ok: true as const }]) {
      expect(told(state, ['title_ar'])).toEqual({ form: null, fields: { title_ar: null }, values: { title_ar: 'fallback' }, words: [] });
    }
  });

  it('the sentence of the code, for a refusal that names no field', () => {
    expect(told(failure({ code: 'INVALID_STATE' })).form).toBe(en.errors.INVALID_STATE);
    expect(told(failure({ code: 'INVALID_STATE' }), [], 'ar').form).toBe(ar.errors.INVALID_STATE);
    expect(told(failure({ code: 'VALIDATION_FAILED' })).form).toBe(en.errors.VALIDATION_FAILED);
    expect(told(failure({ code: 'VALIDATION_FAILED', fields: {} })).form).toBe(en.errors.VALIDATION_FAILED);
  });

  it('the sentence of each field the refusal names, and no general sentence beside them', () => {
    const result = told(failure({ fields: { title_ar: 'TOO_SHORT', ends_on: 'INVALID' } }), ['title_ar', 'ends_on', 'objective']);
    expect(result.form).toBeNull();
    expect(result.fields).toEqual({ title_ar: en.fieldErrors.title_ar, ends_on: en.fieldErrors.ends_on, objective: null });
    expect(told(failure({ fields: { rewards_budget: 'INVALID' } }), ['rewards_budget'], 'ar').fields.rewards_budget).toBe(ar.fieldErrors.rewards_budget);
  });

  it('still knows the fields of the older forms', () => {
    const result = told(failure({ fields: { email: 'INVALID', full_name: 'TOO_SHORT', platforms: 'TOO_SHORT' } }), ['email', 'full_name', 'platforms']);
    expect(result.fields).toEqual({ email: en.fieldErrors.email, full_name: en.fieldErrors.full_name, platforms: en.fieldErrors.platforms });
  });

  it('the general sentence for a named field nobody wrote a sentence for, so that it is never left unmarked', () => {
    const result = told(failure({ fields: { terms_version: 'INVALID', campaignId: 'INVALID' } }), ['terms_version', 'campaignId', 'path']);
    expect(result.fields).toEqual({ terms_version: en.fieldErrors.invalid, campaignId: en.fieldErrors.invalid, path: null });
    expect(told(failure({ fields: { terms_version: 'INVALID' } }), ['terms_version'], 'ar').fields.terms_version).toBe(ar.fieldErrors.invalid);
  });

  it('what was typed, so that an error does not empty the form', () => {
    const result = told(failure({ fields: { title_ar: 'TOO_LONG' }, values: { title_ar: 'Launch week', objective: '' } }), ['title_ar', 'objective', 'category']);
    expect(result.values).toEqual({ title_ar: 'Launch week', objective: '', category: 'fallback' });
  });

  it('the things a refusal lists as missing, as words that have a text each', () => {
    const result = told(failure({ code: 'CAMPAIGN_INCOMPLETE', detail: 'objective,raw_content' }));
    expect(result.form).toBe(en.errors.CAMPAIGN_INCOMPLETE);
    expect(result.words).toEqual(['objective', 'raw_content']);
    expect(told(failure({ code: 'SETTLE_BLOCKED', detail: 'clips_in_review,something else' })).words).toEqual(['clips_in_review']);
    expect(told(failure({ code: 'FORBIDDEN' })).words).toEqual([]);
  });

  it('the exact sentence of a refusal whose detail is known, and the general one otherwise', () => {
    expect(told(failure({ code: 'SUBMISSIONS_CLOSED', detail: 'paused' })).form).toBe(en.errors.SUBMISSIONS_CLOSED_paused);
    expect(told(failure({ code: 'CLIP_DUPLICATE', detail: 'own' }), [], 'ar').form).toBe(ar.errors.CLIP_DUPLICATE_own);
    expect(told(failure({ code: 'SUBMISSIONS_CLOSED' })).form).toBe(en.errors.SUBMISSIONS_CLOSED);
    expect(told(failure({ code: 'SUBMISSIONS_CLOSED', detail: 'something else' })).form).toBe(en.errors.SUBMISSIONS_CLOSED);
    expect(told(failure({ code: 'SUBMISSIONS_CLOSED', detail: 'paused' })).words).toEqual([]);
  });

  it('how long to wait, when too many attempts were made', () => {
    expect(told(failure({ code: 'RATE_LIMITED', retryAfterSeconds: 125 })).form).toBe(en.errors.RATE_LIMITED.replace('{minutes}', '3'));
  });
});
