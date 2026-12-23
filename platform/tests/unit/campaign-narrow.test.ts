import { describe, expect, it } from 'vitest';
import {
  activityKeyOf,
  applicationAnswersOf,
  applicationOf,
  audienceRuleOf,
  campaignRowOf,
  clipperCampaignOf,
  clipperTermsOf,
  contentItemOf,
  feeModelOf,
  fundingOf,
  oneOf,
  requirementsOf,
  termsVersionOf,
  timelineEntryOf,
  timelineKindOf,
  uploadRulesOf,
} from '@/lib/campaigns/narrow';
import { campaignStatuses, timelineKinds } from '@/lib/campaigns/vocabulary';

// What the database answers is looked at, never trusted: a value that is not what was
// expected reads as null, or as the neutral word, and never reaches a screen as it came.

const ID = '11111111-2222-4333-8444-555555555555';
type RowOf<F extends (row: never) => unknown> = Parameters<F>[0];

describe('one of a list', () => {
  it('answers the value when the list holds it, null otherwise', () => {
    expect(oneOf(campaignStatuses, 'active')).toBe('active');
    for (const value of ['archived', 'ACTIVE', '', null, undefined, 3, ['active']]) expect(oneOf(campaignStatuses, value), String(value)).toBeNull();
  });
});

describe('the fee model', () => {
  it('reads its three shapes', () => {
    expect(feeModelOf({ type: 'percent', percent: 15 })).toEqual({ type: 'percent', percent: 15 });
    expect(feeModelOf({ type: 'percent', percent: 12.5 })).toEqual({ type: 'percent', percent: 12.5 });
    expect(feeModelOf({ type: 'fixed', amount: 250_000 })).toEqual({ type: 'fixed', amount: 250_000 });
    expect(feeModelOf({ type: 'percent_min', percent: 10, minimum: 350_000 })).toEqual({ type: 'percent_min', percent: 10, minimum: 350_000 });
    expect(feeModelOf({ type: 'percent', percent: 0 })).toEqual({ type: 'percent', percent: 0 });
    expect(feeModelOf({ type: 'fixed', amount: 0 })).toEqual({ type: 'fixed', amount: 0 });
  });

  it('reads a figure that was stored as text: the object is kept as it was sent', () => {
    expect(feeModelOf({ type: 'percent', percent: '15' })).toEqual({ type: 'percent', percent: 15 });
    expect(feeModelOf({ type: 'fixed', amount: '2500' })).toEqual({ type: 'fixed', amount: 2500 });
  });

  it('keeps only the figures its type uses', () => {
    expect(feeModelOf({ type: 'percent', percent: 15, amount: 7, minimum: 9, note: 'x' })).toEqual({ type: 'percent', percent: 15 });
    expect(feeModelOf({ type: 'fixed', amount: 7, percent: 15 })).toEqual({ type: 'fixed', amount: 7 });
  });

  it('reads anything else as no fee model', () => {
    for (const value of [
      null,
      undefined,
      'percent',
      15,
      [],
      {},
      { type: 'share', percent: 15 },
      { type: 'percent' },
      { type: 'percent', percent: 101 },
      { type: 'percent', percent: -1 },
      { type: 'percent', percent: 'a lot' },
      { type: 'fixed' },
      { type: 'fixed', amount: 2500.5 },
      { type: 'fixed', amount: -1 },
      { type: 'percent_min', percent: 10 },
      { type: 'percent_min', minimum: 5 },
      { type: 'percent_min', percent: 10, minimum: 0.5 },
    ]) {
      expect(feeModelOf(value), JSON.stringify(value)).toBeNull();
    }
  });
});

describe('the audience condition', () => {
  it('is a text, and anything that is not a text is none', () => {
    expect(audienceRuleOf('Mostly viewers in the Gulf')).toBe('Mostly viewers in the Gulf');
    for (const value of ['', null, undefined, 5, true, { min: 60 }, ['x']]) expect(audienceRuleOf(value), JSON.stringify(value)).toBeNull();
  });
});

describe('the requirements of a version', () => {
  it('keeps what is certainly there', () => {
    expect(requirementsOf({ hashtags: ['clipmode', 'ad'], disclosure: true })).toEqual({ hashtags: ['clipmode', 'ad'], disclosure: true });
    expect(requirementsOf({ disclosure: true })).toEqual({ hashtags: [], disclosure: true });
    expect(requirementsOf({ hashtags: ['a', 5, '', null, 'b'], disclosure: 'yes', extra: 1 })).toEqual({ hashtags: ['a', 'b'], disclosure: false });
    for (const value of [null, undefined, 'x', [], {}]) expect(requirementsOf(value), JSON.stringify(value)).toEqual({ hashtags: [], disclosure: false });
  });
});

describe('a campaign row', () => {
  const row = {
    id: ID,
    status: 'completed',
    title_ar: 'x',
    rewards_budget: 2_000_000,
    fee_model: { type: 'percent', percent: 15 },
    audience_rule: 'Gulf viewers',
    completion_reason: 'budget_exhausted',
  } as unknown as RowOf<typeof campaignRowOf>;

  it('narrows the three loose columns and passes every other one through', () => {
    const campaign = campaignRowOf(row);
    expect(campaign.fee_model).toEqual({ type: 'percent', percent: 15 });
    expect(campaign.audience_rule).toBe('Gulf viewers');
    expect(campaign.completion_reason).toBe('budget_exhausted');
    expect(campaign).toMatchObject({ id: ID, status: 'completed', title_ar: 'x', rewards_budget: 2_000_000 });
  });

  it('reads what it does not know as null', () => {
    const campaign = campaignRowOf({ ...row, fee_model: 'fifteen percent', audience_rule: { min: 60 }, completion_reason: 'because' } as unknown as typeof row);
    expect(campaign.fee_model).toBeNull();
    expect(campaign.audience_rule).toBeNull();
    expect(campaign.completion_reason).toBeNull();
    expect(campaignRowOf({ ...row, fee_model: null, audience_rule: null, completion_reason: null } as unknown as typeof row)).toMatchObject({
      fee_model: null,
      audience_rule: null,
      completion_reason: null,
    });
  });

  it('does the same for the clipper\u2019s view of it', () => {
    const view = { id: ID, status: 'active', audience_rule: 'Gulf viewers' } as unknown as RowOf<typeof clipperCampaignOf>;
    expect(clipperCampaignOf(view)).toMatchObject({ id: ID, status: 'active', audience_rule: 'Gulf viewers' });
    expect(clipperCampaignOf({ ...view, audience_rule: 7 } as unknown as typeof view).audience_rule).toBeNull();
  });
});

describe('a version of the instructions', () => {
  const version = { version: 2, body_ar: 'Arabic text', body_en: null, requirements: { hashtags: ['ad'], disclosure: true }, change_note: 'Raised the rate', published_at: '2026-12-22T10:00:00Z' };

  it('carries its six fields, the requirements checked', () => {
    expect(termsVersionOf({ ...version, terms: { rewards_budget: 1 }, campaign_id: ID } as typeof version)).toEqual(version);
    expect(termsVersionOf({ ...version, requirements: null }).requirements).toEqual({ hashtags: [], disclosure: false });
  });

  it('carries the campaign too, for a clipper', () => {
    const row = { ...version, campaign_id: ID } as RowOf<typeof clipperTermsOf>;
    expect(clipperTermsOf(row)).toEqual({ ...version, campaign_id: ID });
  });
});

describe('a content item', () => {
  const file = {
    id: ID,
    kind: 'raw',
    title: 'Episode 12',
    url: null,
    file_id: ID,
    mime: 'video/mp4',
    size_bytes: 104_857_600,
    visible_to_clippers: true,
    created_at: '2026-12-22T10:00:00Z',
    added_by_name: 'Sara',
    added_by_side: 'brand',
  };

  it('is read column by column', () => {
    expect(contentItemOf(file)).toEqual(file);
    expect(contentItemOf({ ...file, url: 'https://example.com/v', file_id: null, mime: null, size_bytes: null, title: null, added_by_side: 'agency' })).toEqual({
      ...file,
      url: 'https://example.com/v',
      file_id: null,
      mime: null,
      size_bytes: null,
      title: null,
      added_by_side: 'agency',
    });
  });

  it('reads a column that is not what was expected as null', () => {
    const item = contentItemOf({ ...file, title: '', size_bytes: '104857600', visible_to_clippers: 'true', added_by_name: null, added_by_side: 'system' });
    expect(item).toMatchObject({ title: null, size_bytes: null, visible_to_clippers: false, added_by_name: null, added_by_side: null });
    expect(contentItemOf({ ...file, added_by_side: 'clipper' })?.added_by_side).toBeNull();
  });

  it('is not an item at all without an id, a known kind or its moment', () => {
    for (const change of [{ id: null }, { id: '' }, { kind: 'video' }, { kind: null }, { created_at: null }]) expect(contentItemOf({ ...file, ...change }), JSON.stringify(change)).toBeNull();
    for (const value of [null, undefined, 'x', []]) expect(contentItemOf(value), String(value)).toBeNull();
  });
});

describe('a step of the history', () => {
  const step = {
    at: '2026-12-22T10:00:00Z',
    kind: 'state',
    from_status: 'in_review',
    to_status: 'approved',
    reason: null,
    actor_name: 'Noura',
    actor_side: 'agency',
    on_behalf: null,
    subject: null,
    content_kind: null,
    terms_version: null,
    amount: null,
    simulated: null,
  };

  it('is read column by column', () => {
    expect(timelineEntryOf(step)).toEqual(step);
    expect(timelineEntryOf({ ...step, kind: 'funding_confirmed', from_status: null, to_status: null, amount: 2_345_000, simulated: true })).toMatchObject({
      kind: 'funding_confirmed',
      amount: 2_345_000,
      simulated: true,
    });
    expect(timelineEntryOf({ ...step, kind: 'content_added', subject: 'Episode 12', content_kind: 'raw', actor_side: 'brand' })).toMatchObject({
      subject: 'Episode 12',
      content_kind: 'raw',
      actor_side: 'brand',
    });
    expect(timelineEntryOf({ ...step, kind: 'instructions_published', terms_version: 3, reason: 'Raised the rate' })).toMatchObject({ terms_version: 3, reason: 'Raised the rate' });
  });

  it('knows every step the database names, and calls any other "other"', () => {
    for (const kind of timelineKinds) expect(timelineKindOf(kind), kind).toBe(kind);
    for (const value of ['clip_submitted', 'STATE', '', null, undefined, 4]) expect(timelineKindOf(value), String(value)).toBe('other');
    expect(timelineEntryOf({ ...step, kind: 'clip_submitted' })?.kind).toBe('other');
  });

  it('reads a column that is not what was expected as null', () => {
    const entry = timelineEntryOf({
      ...step,
      from_status: 'archived',
      to_status: 7,
      reason: '',
      actor_name: '',
      actor_side: 'clipper',
      on_behalf: 'true',
      content_kind: 'video',
      terms_version: '3',
      amount: 12.5,
      simulated: 1,
    });
    expect(entry).toEqual({ ...step, from_status: null, to_status: null, actor_name: null, actor_side: null });
  });

  it('is not a step at all without its moment', () => {
    for (const value of [{ ...step, at: null }, { ...step, at: '' }, {}, null, 'x', []]) expect(timelineEntryOf(value), JSON.stringify(value)).toBeNull();
  });

  it('gives a draft the agency opened for the client its own sentence', () => {
    expect(activityKeyOf({ kind: 'created', on_behalf: true })).toBe('created_on_behalf');
    expect(activityKeyOf({ kind: 'created', on_behalf: false })).toBe('created');
    expect(activityKeyOf({ kind: 'created', on_behalf: null })).toBe('created');
    expect(activityKeyOf({ kind: 'state', on_behalf: true })).toBe('state');
    for (const kind of timelineKinds) expect(activityKeyOf({ kind, on_behalf: null }), kind).toBe(kind);
  });
});

describe('where the funding stands', () => {
  const due = { rewards: 2_000_000, fee: 300_000, vat: 45_000, total: 2_345_000, vat_base: 'fee_only', vat_rate: 15 };
  const answer = { due, funded: false, received: 1_000_000, client_balance: 1_000_000, budget_balance: 0, refundable: 0, simulated: true };

  it('is read as the database answers it', () => {
    expect(fundingOf(answer)).toEqual(answer);
    expect(fundingOf({ ...answer, due: null })).toEqual({ ...answer, due: null });
    expect(fundingOf({ ...answer, due: { ...due, vat: 0, total: 2_300_000, vat_base: 'undecided' } })?.due).toMatchObject({ vat: 0, vat_base: 'undecided' });
    expect(fundingOf({ ...answer, due: { ...due, vat_rate: '15' } })?.due?.vat_rate).toBe(15);
    expect(fundingOf({ ...answer, extra: 'ignored' })).toEqual(answer);
  });

  it('is null for a refusal and for anything that is not the answer expected', () => {
    for (const value of [
      null,
      undefined,
      'FORBIDDEN',
      [],
      {},
      { ok: false, code: 'FORBIDDEN' },
      { ...answer, funded: 'yes' },
      { ...answer, simulated: null },
      { ...answer, received: '1000000' },
      { ...answer, client_balance: 10.5 },
      { ...answer, budget_balance: null },
      { ...answer, refundable: undefined },
      { ...answer, due: 'soon' },
      { ...answer, due: { ...due, total: null } },
      { ...answer, due: { ...due, vat_base: 'half' } },
      { ...answer, due: { ...due, vat_rate: 'fifteen' } },
    ]) {
      expect(fundingOf(value), JSON.stringify(value)).toBeNull();
    }
  });
});

describe('the upload rules', () => {
  const rules = { types: ['video/mp4', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp', 'application/pdf'], limits_mb: { video: 200, image: 10, document: 20 }, max_items: 20 };

  it('are read as the database answers them', () => {
    expect(uploadRulesOf(rules)).toEqual(rules);
    expect(uploadRulesOf({ ...rules, types: ['video/mp4', 7, null] })?.types).toEqual(['video/mp4']);
  });

  it('are null without a valid session or a readable answer', () => {
    for (const value of [null, undefined, {}, [], { ...rules, types: 'video/mp4' }, { ...rules, limits_mb: null }, { ...rules, limits_mb: { video: 200, image: 10 } }, { ...rules, max_items: '20' }]) {
      expect(uploadRulesOf(value), JSON.stringify(value)).toBeNull();
    }
  });
});

describe('a clipper\u2019s application', () => {
  const application = {
    id: ID,
    user_id: ID,
    display_name: 'Clips by M',
    full_name: 'Mohammed A',
    email: 'm@example.com',
    country: 'SA',
    city: null,
    bio: null,
    answers: { accounts: [{ platform: 'tiktok', handle: 'm.clips' }] },
    sample_links: ['https://example.com/1'],
    status: 'pending',
    decision_note: null,
    created_at: '2026-12-20T10:00:00Z',
    decided_at: null,
  };

  it('is read column by column', () => {
    expect(applicationOf(application)).toEqual(application);
    expect(applicationOf({ ...application, status: 'rejected', decision_note: 'Samples are not yours', decided_at: '2026-12-21T10:00:00Z' })).toMatchObject({
      status: 'rejected',
      decision_note: 'Samples are not yours',
      decided_at: '2026-12-21T10:00:00Z',
    });
  });

  it('keeps only the accounts on platforms we know, and only the links that are text', () => {
    expect(applicationAnswersOf({ accounts: [{ platform: 'tiktok', handle: 'a' }, { platform: 'facebook', handle: 'b' }, { platform: 'x' }, 'c', null] })).toEqual({
      accounts: [{ platform: 'tiktok', handle: 'a' }],
    });
    for (const value of [null, undefined, 'x', [], {}, { accounts: 'a' }]) expect(applicationAnswersOf(value), JSON.stringify(value)).toEqual({ accounts: [] });
    expect(applicationOf({ ...application, sample_links: ['https://example.com/1', 5, null], answers: null })).toMatchObject({
      sample_links: ['https://example.com/1'],
      answers: { accounts: [] },
    });
    expect(applicationOf({ ...application, sample_links: null })?.sample_links).toEqual([]);
  });

  it('is not an application at all without its id, its owner, a known status or its moment', () => {
    for (const change of [{ id: null }, { user_id: '' }, { status: 'waiting' }, { created_at: null }]) expect(applicationOf({ ...application, ...change }), JSON.stringify(change)).toBeNull();
    for (const value of [null, 'x', []]) expect(applicationOf(value), String(value)).toBeNull();
  });
});
