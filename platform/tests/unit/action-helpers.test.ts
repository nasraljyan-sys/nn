import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { fail, fieldsOf, parse, typed } from '@/lib/action-helpers';
import { failureOf } from '@/lib/errors';
import { campaignDraftInput, draftFields, joinInput, termsFields, termsInput } from '@/lib/validation/campaigns';

const ID = '11111111-2222-4333-8444-555555555555';

function formOf(entries: [string, string | File][]): FormData {
  const form = new FormData();
  for (const [name, value] of entries) form.append(name, value);
  return form;
}

describe('a refusal', () => {
  it('is a code, with whatever the form needs beside it', () => {
    expect(fail('FORBIDDEN')).toEqual({ ok: false, code: 'FORBIDDEN' });
    expect(fail('VALIDATION_FAILED', { fields: { title_ar: 'TOO_SHORT' }, values: { title_ar: '' } })).toEqual({
      ok: false,
      code: 'VALIDATION_FAILED',
      fields: { title_ar: 'TOO_SHORT' },
      values: { title_ar: '' },
    });
    expect(fail('RATE_LIMITED', { retryAfterSeconds: 30 })).toEqual({ ok: false, code: 'RATE_LIMITED', retryAfterSeconds: 30 });
  });

  it('takes what was made of a database error, its list of missing things included', () => {
    expect(fail(failureOf({ message: 'CAMPAIGN_INCOMPLETE', details: 'objective,raw_content' }))).toEqual({
      ok: false,
      code: 'CAMPAIGN_INCOMPLETE',
      detail: 'objective,raw_content',
    });
    const plain = fail(failureOf({ message: 'INVALID_STATE', details: 'campaign is active' }));
    expect(plain).toEqual({ ok: false, code: 'INVALID_STATE' });
    expect('detail' in plain).toBe(false);
    expect(fail(failureOf({ message: 'new row violates row-level security policy' }))).toEqual({ ok: false, code: 'INTERNAL' });
    expect(fail(failureOf({ message: 'TERMS_INCOMPLETE', details: 'instructions' }), { values: { a: 'b' } })).toEqual({
      ok: false,
      code: 'TERMS_INCOMPLETE',
      detail: 'instructions',
      values: { a: 'b' },
    });
  });
});

describe('what was typed', () => {
  it('is carried back as text, lists joined, files and framework fields left out', () => {
    const form = formOf([
      ['title_ar', ' Launch week '],
      ['platforms', 'tiktok'],
      ['platforms', 'x'],
      ['$ACTION_ID_abc', 'internal'],
      ['$ACTION_REF_1', ''],
      ['upload', new File(['data'], 'clip.mp4', { type: 'video/mp4' })],
      ['objective', ''],
    ]);
    expect(typed(form)).toEqual({ title_ar: ' Launch week ', platforms: 'tiktok,x', objective: '' });
  });
});

describe('the fields of a form', () => {
  const form = formOf([
    ['title_ar', 'Launch week'],
    ['platforms', 'tiktok'],
    ['platforms', 'x'],
    ['objective', ''],
    ['extra', 'not asked for'],
    ['upload', new File(['data'], 'clip.mp4')],
  ]);

  it('are one value, every value of a repeated name, or null when the form does not carry the name', () => {
    const fields = fieldsOf(form, ['title_ar', 'platforms', 'objective', 'category']);
    expect(fields).toEqual({ title_ar: 'Launch week', platforms: ['tiktok', 'x'], objective: '', category: null });
    expect(Object.keys(fields)).toEqual(['title_ar', 'platforms', 'objective', 'category']);
  });

  it('are only the names asked for', () => {
    expect('extra' in fieldsOf(form, ['title_ar'])).toBe(false);
    expect(fieldsOf(form, [])).toEqual({});
  });

  it('hand a file on as it came; the schemas read it as an empty field', () => {
    expect(fieldsOf(form, ['upload']).upload).toBeInstanceOf(File);
    const result = parse(z.object({ note: z.preprocess((value) => (typeof value === 'string' ? value : ''), z.string()) }), form, { note: fieldsOf(form, ['upload']).upload });
    expect(result).toEqual({ data: { note: '' } });
  });
});

describe('checking a form', () => {
  it('answers the checked data', () => {
    const form = formOf([
      ['campaign_id', ID],
      ['terms_version', '2'],
      ['accept_terms', 'on'],
    ]);
    expect(parse(joinInput, form, fieldsOf(form, ['campaign_id', 'terms_version', 'accept_terms']))).toEqual({
      data: { campaign_id: ID, terms_version: 2, accept_terms: true },
    });
  });

  it('answers a refusal that names each wrong field and carries back what was typed', () => {
    const form = formOf([
      ['campaign_id', ID],
      ['terms_version', 'latest'],
    ]);
    expect(parse(joinInput, form, fieldsOf(form, ['campaign_id', 'terms_version', 'accept_terms']))).toEqual({
      failure: {
        ok: false,
        code: 'VALIDATION_FAILED',
        fields: { terms_version: 'INVALID', accept_terms: 'INVALID' },
        values: { campaign_id: ID, terms_version: 'latest' },
      },
    });
  });

  it('reads a draft as a browser posts it: ticked boxes under one name, empty fields as empty text', () => {
    const form = formOf([
      ['org_id', ID],
      ['panel', 'brand'],
      ['title_ar', 'Launch week'],
      ['title_en', ''],
      ['objective', 'Reach new viewers'],
      ['audience_note', ''],
      ['category', ''],
      ['platforms', 'youtube'],
      ['platforms', 'tiktok'],
      ['requested_budget', '5,000'],
    ]);
    const result = parse(campaignDraftInput, form, fieldsOf(form, ['org_id', 'panel', ...draftFields]));
    expect(result).toEqual({
      data: {
        org_id: ID,
        panel: 'brand',
        title_ar: 'Launch week',
        title_en: null,
        objective: 'Reach new viewers',
        audience_note: null,
        category: null,
        platforms: ['tiktok', 'youtube'],
        requested_budget: 500_000,
      },
    });
    const none = formOf([
      ['org_id', ID],
      ['panel', 'brand'],
      ['title_ar', 'Launch week'],
    ]);
    const refused = parse(campaignDraftInput, none, fieldsOf(none, ['org_id', 'panel', ...draftFields]));
    expect('failure' in refused && refused.failure.fields).toEqual({ platforms: 'TOO_SHORT' });
  });

  it('reads the terms as a browser posts them: an unticked box and an unused price are simply not there', () => {
    const form = formOf([
      ['campaign_id', ID],
      ['pricing_model', 'fixed'],
      ['fixed_reward', '75'],
      ['rewards_budget', '20,000'],
      ['fee_type', 'fixed'],
      ['fee_fixed', '2,500'],
      ['min_views', '0'],
      ['clip_cap', ''],
      ['clipper_cap', ''],
      ['starts_on', '2999-01-01'],
      ['ends_on', '2999-02-01'],
      ['review_reserve_pct', '0'],
      ['close_submissions_pct', '90'],
      ['earning_window_days', '30'],
      ['hold_days', '3'],
      ['audience_rule', ''],
    ]);
    const result = parse(termsInput, form, fieldsOf(form, termsFields));
    expect(result).toEqual({
      data: {
        campaign_id: ID,
        pricing_model: 'fixed',
        rate_per_1000: null,
        fixed_reward: 7500,
        rewards_budget: 2_000_000,
        fee_type: 'fixed',
        fee_percent: null,
        fee_fixed: 250_000,
        fee_minimum: null,
        min_views: 0,
        clip_cap: null,
        clipper_cap: null,
        starts_on: '2999-01-01',
        ends_on: '2999-02-01',
        review_reserve_pct: 0,
        close_submissions_pct: 90,
        earning_window_days: 30,
        hold_days: 3,
        client_can_review: false,
        audience_rule: null,
      },
    });
  });
});
