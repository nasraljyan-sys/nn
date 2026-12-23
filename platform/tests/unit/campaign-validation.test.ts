import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';
import { fieldErrors } from '@/lib/validation/auth';
import {
  MAX_AMOUNT,
  applicationDecisionInput,
  assetIdInput,
  assetLinkInput,
  assetVisibilityInput,
  campaignDraftInput,
  campaignDraftUpdateInput,
  campaignIdInput,
  changesPayload,
  choiceParam,
  clientInput,
  clientStatusInput,
  clientUpdateInput,
  clipperIdInput,
  clipperSuspendInput,
  fundingRecordInput,
  instructionsFirstInput,
  instructionsNextInput,
  isUuid,
  joinInput,
  pageParam,
  participantRemovalInput,
  platformParam,
  reasonInput,
  requirementsPayload,
  statusParam,
  termsFields,
  termsInput,
  termsPayload,
  uploadAttachInput,
  uploadPrepareInput,
} from '@/lib/validation/campaigns';
import { platforms as sitePlatforms } from '@/lib/validation/site';
import { acceptedTypes, platforms } from '@/lib/campaigns/vocabulary';

const ID = '11111111-2222-4333-8444-555555555555';
const OTHER = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
// The seeded rows carry ids that are not RFC 4122 versions; the database takes them, so the forms do.
const SEEDED = '00000000-0000-0000-0000-000000000001';

const chars = (count: number) => 'x'.repeat(count);

/** The names of the fields a schema refuses, as a form would be told them. Empty when it accepts. */
function wrong(schema: z.ZodType, input: unknown): string[] {
  const result = schema.safeParse(input);
  return result.success ? [] : Object.keys(fieldErrors(result.error)).sort();
}

/** A form without some of its fields, as when a control is not on the page. */
function without<T extends Record<string, unknown>, K extends keyof T>(form: T, ...names: K[]): Omit<T, K> {
  return Object.fromEntries(Object.entries(form).filter(([name]) => !(names as string[]).includes(name))) as Omit<T, K>;
}

function parsed<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const result = schema.safeParse(input);
  if (!result.success) throw new Error(`refused: ${JSON.stringify(result.error.issues)}`);
  return result.data;
}

// The schemas ask what day it is in Riyadh: the clock is held still so that "today" is known.
beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-23T09:00:00Z') });
});
afterEach(() => {
  vi.useRealTimers();
});
const TODAY = '2026-12-23';

describe('ids', () => {
  it('takes an id as the database writes one, and nothing else', () => {
    for (const value of [ID, OTHER, SEEDED]) expect(isUuid(value), value).toBe(true);
    for (const value of [OTHER.toUpperCase(), `{${ID}}`, ID.slice(1), `${ID}0`, ID.replaceAll('-', ''), ` ${ID}`, 'new', '', null, undefined, 7, [ID]]) {
      expect(isUuid(value), String(value)).toBe(false);
    }
  });

  it('is asked of every schema that carries one', () => {
    expect(parsed(campaignIdInput, { campaign_id: ` ${SEEDED} ` })).toEqual({ campaign_id: SEEDED });
    expect(wrong(campaignIdInput, { campaign_id: 'abc' })).toEqual(['campaign_id']);
    expect(wrong(campaignIdInput, { campaign_id: null })).toEqual(['campaign_id']);
    expect(wrong(campaignIdInput, {})).toEqual(['campaign_id']);
    expect(wrong(assetIdInput, { asset_id: OTHER.toUpperCase() })).toEqual(['asset_id']);
    expect(parsed(assetIdInput, { asset_id: ID })).toEqual({ asset_id: ID });
    expect(parsed(clipperIdInput, { clipper_id: ID })).toEqual({ clipper_id: ID });
    expect(wrong(clipperIdInput, { clipper_id: '' })).toEqual(['clipper_id']);
  });
});

describe('a campaign draft', () => {
  const draft = {
    org_id: ID,
    title_ar: '  Launch week  ',
    title_en: '',
    objective: '',
    audience_note: '',
    category: '',
    platforms: ['x', 'tiktok'],
    requested_budget: '',
    panel: 'brand',
  };

  it('accepts a title and a platform, and reads every empty optional field as null', () => {
    expect(parsed(campaignDraftInput, draft)).toEqual({
      org_id: ID,
      title_ar: 'Launch week',
      title_en: null,
      objective: null,
      audience_note: null,
      category: null,
      platforms: ['tiktok', 'x'],
      requested_budget: null,
      panel: 'brand',
    });
  });

  it('reads a field the form does not carry as an empty one', () => {
    const rest = without(draft, 'title_en', 'objective', 'audience_note', 'category', 'requested_budget');
    const result = parsed(campaignDraftInput, { ...rest, title_en: null });
    expect(result.title_en).toBeNull();
    expect(result.objective).toBeNull();
    expect(result.requested_budget).toBeNull();
  });

  it('keeps what was typed, trimmed, and turns riyals into halalas', () => {
    const result = parsed(campaignDraftInput, {
      ...draft,
      title_en: ' Launch week ',
      objective: 'Reach new viewers',
      audience_note: 'Gamers',
      category: 'Gaming',
      requested_budget: '5,000.50',
      panel: 'admin',
    });
    expect(result).toMatchObject({
      title_en: 'Launch week',
      objective: 'Reach new viewers',
      audience_note: 'Gamers',
      category: 'Gaming',
      requested_budget: 500_050,
      panel: 'admin',
    });
  });

  it('takes the platforms however the form sends them, and lists them once each in one order', () => {
    expect(parsed(campaignDraftInput, { ...draft, platforms: 'youtube' }).platforms).toEqual(['youtube']);
    expect(parsed(campaignDraftInput, { ...draft, platforms: 'x,tiktok , instagram' }).platforms).toEqual(['tiktok', 'instagram', 'x']);
    expect(parsed(campaignDraftInput, { ...draft, platforms: ['snapchat', 'snapchat', 'youtube'] }).platforms).toEqual(['youtube', 'snapchat']);
    expect(parsed(campaignDraftInput, { ...draft, platforms: [...platforms] }).platforms).toEqual([...platforms]);
  });

  it('knows the same five platforms as the site forms', () => {
    expect([...platforms]).toEqual([...sitePlatforms]);
  });

  it('names each field that is one step over its limit', () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ org_id: 'somewhere' }, 'org_id'],
      [{ org_id: null }, 'org_id'],
      [{ title_ar: '' }, 'title_ar'],
      [{ title_ar: '   ' }, 'title_ar'],
      [{ title_ar: null }, 'title_ar'],
      [{ title_ar: chars(161) }, 'title_ar'],
      [{ title_en: chars(161) }, 'title_en'],
      [{ objective: chars(2001) }, 'objective'],
      [{ audience_note: chars(1001) }, 'audience_note'],
      [{ category: chars(61) }, 'category'],
      [{ platforms: [] }, 'platforms'],
      [{ platforms: '' }, 'platforms'],
      [{ platforms: null }, 'platforms'],
      [{ platforms: ['tiktok', 'facebook'] }, 'platforms'],
      [{ requested_budget: '0' }, 'requested_budget'],
      [{ requested_budget: '0.001' }, 'requested_budget'],
      [{ requested_budget: '-5' }, 'requested_budget'],
      [{ requested_budget: 'a lot' }, 'requested_budget'],
      [{ requested_budget: '1000000000.01' }, 'requested_budget'],
      [{ panel: 'clipper' }, 'panel'],
      [{ panel: null }, 'panel'],
    ];
    for (const [change, field] of cases) expect(wrong(campaignDraftInput, { ...draft, ...change }), JSON.stringify(change).slice(0, 60)).toEqual([field]);
  });

  it('accepts each field exactly at its limit', () => {
    const result = parsed(campaignDraftInput, {
      ...draft,
      title_ar: chars(160),
      title_en: chars(160),
      objective: chars(2000),
      audience_note: chars(1000),
      category: chars(60),
      requested_budget: '1,000,000,000.00',
    });
    expect(result.requested_budget).toBe(MAX_AMOUNT);
    expect(MAX_AMOUNT).toBe(100_000_000_000);
    expect(parsed(campaignDraftInput, { ...draft, requested_budget: '0.01' }).requested_budget).toBe(1);
  });

  it('reads amounts typed in Arabic-Indic digits', () => {
    expect(parsed(campaignDraftInput, { ...draft, requested_budget: '\u0665\u0660\u0660' }).requested_budget).toBe(50_000);
  });

  it('names every wrong field at once', () => {
    expect(wrong(campaignDraftInput, {})).toEqual(['org_id', 'panel', 'platforms', 'title_ar']);
  });

  it('an update carries the campaign instead of the client and the panel', () => {
    const fields = without(draft, 'org_id', 'panel');
    const result = parsed(campaignDraftUpdateInput, { ...fields, campaign_id: ID, org_id: OTHER, panel: 'admin' });
    expect(Object.keys(result).sort()).toEqual(['audience_note', 'campaign_id', 'category', 'objective', 'platforms', 'requested_budget', 'title_ar', 'title_en']);
    expect(wrong(campaignDraftUpdateInput, fields)).toEqual(['campaign_id']);
    expect(wrong(campaignDraftUpdateInput, { ...fields, campaign_id: ID, title_ar: '' })).toEqual(['title_ar']);
  });
});

describe('a reason', () => {
  it('is 3 to 1,000 characters once trimmed', () => {
    expect(parsed(reasonInput, { campaign_id: ID, reason: '  Wrong dates  ' })).toEqual({ campaign_id: ID, reason: 'Wrong dates' });
    expect(parsed(reasonInput, { campaign_id: ID, reason: 'abc' }).reason).toBe('abc');
    expect(parsed(reasonInput, { campaign_id: ID, reason: chars(1000) }).reason).toHaveLength(1000);
    for (const reason of ['', 'ab', '  ab  ', chars(1001), null]) expect(wrong(reasonInput, { campaign_id: ID, reason }), String(reason).slice(0, 10)).toEqual(['reason']);
    expect(wrong(reasonInput, { reason: 'abc' })).toEqual(['campaign_id']);
  });

  it('is asked when a participant is removed and when a clipper is put on hold', () => {
    expect(parsed(participantRemovalInput, { campaign_id: ID, clipper_id: OTHER, reason: 'Reposted old clips' })).toEqual({
      campaign_id: ID,
      clipper_id: OTHER,
      reason: 'Reposted old clips',
    });
    expect(wrong(participantRemovalInput, { campaign_id: ID, clipper_id: OTHER, reason: 'no' })).toEqual(['reason']);
    expect(wrong(participantRemovalInput, { campaign_id: ID, clipper_id: 'him', reason: 'abc' })).toEqual(['clipper_id']);
    expect(parsed(clipperSuspendInput, { clipper_id: ID, reason: 'abc' })).toEqual({ clipper_id: ID, reason: 'abc' });
    expect(wrong(clipperSuspendInput, { clipper_id: ID, reason: '' })).toEqual(['reason']);
    expect(wrong(clipperSuspendInput, { clipper_id: ID, reason: chars(1001) })).toEqual(['reason']);
  });
});

describe('content added as a link', () => {
  const link = { campaign_id: ID, asset_url: ' https://example.com/raw/episode-12.mp4 ', asset_kind: 'raw', asset_title: '' };

  it('accepts a full web address, a kind, and an optional title', () => {
    expect(parsed(assetLinkInput, link)).toEqual({
      campaign_id: ID,
      asset_url: 'https://example.com/raw/episode-12.mp4',
      asset_kind: 'raw',
      asset_title: null,
    });
    expect(parsed(assetLinkInput, { ...link, asset_kind: 'brand', asset_title: ' Logo pack ' })).toMatchObject({ asset_kind: 'brand', asset_title: 'Logo pack' });
    expect(parsed(assetLinkInput, { ...link, asset_url: `https://example.com/${chars(480)}` }).asset_url).toHaveLength(500);
  });

  it('names the address, the kind or the title when it is wrong', () => {
    for (const asset_url of ['', 'example.com/video', 'ftp://example.com/video', 'https://', 'javascript:alert(1)', `https://example.com/${chars(481)}`, null]) {
      expect(wrong(assetLinkInput, { ...link, asset_url }), String(asset_url).slice(0, 30)).toEqual(['asset_url']);
    }
    for (const asset_kind of ['', 'video', 'RAW', null]) expect(wrong(assetLinkInput, { ...link, asset_kind }), String(asset_kind)).toEqual(['asset_kind']);
    expect(wrong(assetLinkInput, { ...link, asset_title: chars(161) })).toEqual(['asset_title']);
    expect(parsed(assetLinkInput, { ...link, asset_title: chars(160) }).asset_title).toHaveLength(160);
  });
});

describe('a file about to be uploaded', () => {
  const file = { campaignId: ID, mime: 'video/mp4', size: 1, kind: 'raw', title: '' };

  it('accepts each of the six types, a size, a kind and an optional title', () => {
    expect(parsed(uploadPrepareInput, file)).toEqual({ campaignId: ID, mime: 'video/mp4', size: 1, kind: 'raw', title: null });
    for (const mime of acceptedTypes) expect(parsed(uploadPrepareInput, { ...file, mime }).mime, mime).toBe(mime);
    expect(parsed(uploadPrepareInput, { ...file, size: 5_368_709_120, kind: 'other', title: ' Episode 12 ' })).toEqual({
      campaignId: ID,
      mime: 'video/mp4',
      size: 5_368_709_120,
      kind: 'other',
      title: 'Episode 12',
    });
    expect(parsed(uploadPrepareInput, { campaignId: ID, mime: 'image/png', size: 10, kind: 'brand' }).title).toBeNull();
  });

  it('names what is wrong, the kind and the title by the names their sentences have', () => {
    const cases: [Record<string, unknown>, string][] = [
      [{ campaignId: 'x' }, 'campaignId'],
      [{ mime: 'image/heic' }, 'mime'],
      [{ mime: 'text/html' }, 'mime'],
      [{ mime: 'VIDEO/MP4' }, 'mime'],
      [{ size: 0 }, 'size'],
      [{ size: -1 }, 'size'],
      [{ size: 1.5 }, 'size'],
      [{ size: '5' }, 'size'],
      [{ size: Number.NaN }, 'size'],
      [{ kind: 'video' }, 'asset_kind'],
      [{ kind: undefined }, 'asset_kind'],
      [{ title: chars(161) }, 'asset_title'],
    ];
    for (const [change, field] of cases) expect(wrong(uploadPrepareInput, { ...file, ...change }), JSON.stringify(change)).toEqual([field]);
  });

  it('refuses anything that is not the object the uploader sends', () => {
    for (const input of [null, undefined, 'file', 7, []]) expect(uploadPrepareInput.safeParse(input).success, String(input)).toBe(false);
  });
});

describe('a stored file about to be attached', () => {
  const stored = { campaignId: ID, path: `${ID}/${OTHER}`, kind: 'brief', title: null };

  it('accepts a path of the campaign\u2019s own uploads, and carries no type and no size', () => {
    expect(parsed(uploadAttachInput, stored)).toEqual({ campaignId: ID, path: `${ID}/${OTHER}`, kind: 'brief', title: null });
    const result = parsed(uploadAttachInput, { ...stored, title: ' Brief v2 ', mime: 'text/html', size: 1 });
    expect(Object.keys(result).sort()).toEqual(['campaignId', 'kind', 'path', 'title']);
    expect(result.title).toBe('Brief v2');
  });

  it('refuses any other path', () => {
    for (const path of [
      `${OTHER}/${OTHER}`,
      `${ID}/${OTHER.toUpperCase()}`,
      `${ID}/${OTHER}/more`,
      `${ID}/../${OTHER}`,
      `${ID}/${OTHER}.mp4`,
      `${ID}/`,
      `${ID}`,
      `/${ID}/${OTHER}`,
      `campaigns/${ID}/${OTHER}`,
      '',
    ]) {
      expect(wrong(uploadAttachInput, { ...stored, path }), path).toEqual(['path']);
    }
    expect(wrong(uploadAttachInput, { ...stored, path: 7 })).toEqual(['path']);
    // Storage paths are compared letter for letter: the campaign's part is lower case too.
    expect(wrong(uploadAttachInput, { ...stored, campaignId: OTHER, path: `${OTHER.toUpperCase()}/${ID}` })).toEqual(['path']);
    expect(parsed(uploadAttachInput, { ...stored, campaignId: OTHER, path: `${OTHER}/${ID}` }).path).toBe(`${OTHER}/${ID}`);
  });

  it('names the kind and the title as the link form does', () => {
    expect(wrong(uploadAttachInput, { ...stored, kind: 'clip' })).toEqual(['asset_kind']);
    expect(wrong(uploadAttachInput, { ...stored, title: chars(161) })).toEqual(['asset_title']);
    expect(wrong(uploadAttachInput, { ...stored, campaignId: 'x' })).toEqual(['campaignId']);
  });
});

describe('showing or hiding a content item', () => {
  it('reads 1 as shown and 0 as hidden, and nothing else', () => {
    expect(parsed(assetVisibilityInput, { asset_id: ID, visible: '1' })).toEqual({ asset_id: ID, visible: true });
    expect(parsed(assetVisibilityInput, { asset_id: ID, visible: '0' })).toEqual({ asset_id: ID, visible: false });
    for (const visible of ['', 'true', 'on', '2', null]) expect(wrong(assetVisibilityInput, { asset_id: ID, visible }), String(visible)).toEqual(['visible']);
    expect(wrong(assetVisibilityInput, { asset_id: 'x', visible: '1' })).toEqual(['asset_id']);
  });
});

describe('the commercial terms', () => {
  const terms = {
    campaign_id: ID,
    pricing_model: 'cpm',
    rate_per_1000: '5',
    fixed_reward: '',
    rewards_budget: '20,000',
    fee_type: 'percent',
    fee_percent: '15',
    fee_fixed: '',
    fee_minimum: '',
    min_views: '1,000',
    clip_cap: '500',
    clipper_cap: '',
    starts_on: '2026-12-25',
    ends_on: '2027-01-25',
    review_reserve_pct: '0',
    close_submissions_pct: '90',
    earning_window_days: '30',
    hold_days: '3',
    client_can_review: 'on',
    audience_rule: '',
  };
  const expected = {
    campaign_id: ID,
    pricing_model: 'cpm',
    rate_per_1000: 500,
    fixed_reward: null,
    rewards_budget: 2_000_000,
    fee_type: 'percent',
    fee_percent: 15,
    fee_fixed: null,
    fee_minimum: null,
    min_views: 1000,
    clip_cap: 50_000,
    clipper_cap: null,
    starts_on: '2026-12-25',
    ends_on: '2027-01-25',
    review_reserve_pct: 0,
    close_submissions_pct: 90,
    earning_window_days: 30,
    hold_days: 3,
    client_can_review: true,
    audience_rule: null,
  };
  const names = (change: Record<string, unknown>) => wrong(termsInput, { ...terms, ...change });
  const accepted = (change: Record<string, unknown>) => parsed(termsInput, { ...terms, ...change });

  it('accepts a complete form: amounts in halalas, days as chosen, empty caps as no cap', () => {
    expect(parsed(termsInput, terms)).toEqual(expected);
  });

  it('knows every field of the form by name', () => {
    expect([...termsFields].sort()).toEqual(Object.keys(terms).sort());
    expect(Object.keys(expected).sort()).toEqual([...termsFields].sort());
  });

  it('asks for the rate under "per 1,000 views" and does not read the fixed reward', () => {
    expect(names({ rate_per_1000: '' })).toEqual(['rate_per_1000']);
    expect(names({ rate_per_1000: '0' })).toEqual(['rate_per_1000']);
    expect(names({ rate_per_1000: null })).toEqual(['rate_per_1000']);
    expect(accepted({ fixed_reward: 'whatever' }).fixed_reward).toBeNull();
    expect(accepted({ fixed_reward: '75' }).fixed_reward).toBeNull();
  });

  it('asks for the fixed reward under "fixed" and does not read the rate', () => {
    expect(names({ pricing_model: 'fixed' })).toEqual(['fixed_reward']);
    const result = accepted({ pricing_model: 'fixed', fixed_reward: '75', rate_per_1000: 'whatever' });
    expect(result.fixed_reward).toBe(7500);
    expect(result.rate_per_1000).toBeNull();
  });

  it('asks for both under "hybrid"', () => {
    expect(names({ pricing_model: 'hybrid' })).toEqual(['fixed_reward']);
    expect(names({ pricing_model: 'hybrid', rate_per_1000: '', fixed_reward: '' })).toEqual(['fixed_reward', 'rate_per_1000']);
    const result = accepted({ pricing_model: 'hybrid', fixed_reward: '40' });
    expect(result).toMatchObject({ rate_per_1000: 500, fixed_reward: 4000 });
  });

  it('reads no price while the pricing model is unknown', () => {
    expect(names({ pricing_model: '', rate_per_1000: '' })).toEqual(['pricing_model']);
    expect(names({ pricing_model: 'cpc' })).toEqual(['pricing_model']);
  });

  it('a percentage fee: 0 to 100 with at most two decimals; the other figures are not read', () => {
    expect(accepted({ fee_percent: '0' }).fee_percent).toBe(0);
    expect(accepted({ fee_percent: '100' }).fee_percent).toBe(100);
    expect(accepted({ fee_percent: '12.75' }).fee_percent).toBe(12.75);
    for (const fee_percent of ['', '100.01', '12.345', '-1', 'fifteen', null]) expect(names({ fee_percent }), String(fee_percent)).toEqual(['fee_percent']);
    // A comma is not a decimal mark: '2,5' is refused, never read as 25.
    for (const fee_percent of ['2,5', '12,5', '2,50', '٢,٥']) expect(names({ fee_percent }), fee_percent).toEqual(['fee_percent']);
    const result = accepted({ fee_fixed: 'x', fee_minimum: 'y' });
    expect(result.fee_fixed).toBeNull();
    expect(result.fee_minimum).toBeNull();
  });

  it('a fixed fee: an amount from zero; the percentage is not read', () => {
    expect(names({ fee_type: 'fixed' })).toEqual(['fee_fixed']);
    expect(accepted({ fee_type: 'fixed', fee_fixed: '0' })).toMatchObject({ fee_fixed: 0, fee_percent: null, fee_minimum: null });
    expect(accepted({ fee_type: 'fixed', fee_fixed: '2,500', fee_percent: 'x' }).fee_fixed).toBe(250_000);
    expect(accepted({ fee_type: 'fixed', fee_fixed: '1000000000' }).fee_fixed).toBe(MAX_AMOUNT);
    expect(names({ fee_type: 'fixed', fee_fixed: '1000000000.01' })).toEqual(['fee_fixed']);
    expect(names({ fee_type: 'fixed', fee_fixed: '-1' })).toEqual(['fee_fixed']);
  });

  it('a percentage with a minimum: both figures', () => {
    expect(names({ fee_type: 'percent_min' })).toEqual(['fee_minimum']);
    expect(names({ fee_type: 'percent_min', fee_percent: '', fee_minimum: '' })).toEqual(['fee_minimum', 'fee_percent']);
    expect(accepted({ fee_type: 'percent_min', fee_percent: '12.5', fee_minimum: '3,500' })).toMatchObject({
      fee_percent: 12.5,
      fee_minimum: 350_000,
      fee_fixed: null,
    });
    expect(accepted({ fee_type: 'percent_min', fee_minimum: '0' }).fee_minimum).toBe(0);
  });

  it('reads no fee figure while the fee type is unknown', () => {
    expect(names({ fee_type: '', fee_percent: '' })).toEqual(['fee_type']);
    expect(names({ fee_type: 'share' })).toEqual(['fee_type']);
  });

  it('the budget is an amount from one halala to the ceiling', () => {
    expect(accepted({ rewards_budget: '0.01' }).rewards_budget).toBe(1);
    expect(accepted({ rewards_budget: '1000000000' }).rewards_budget).toBe(MAX_AMOUNT);
    for (const rewards_budget of ['', '0', '1000000000.01', '10.005', 'big']) expect(names({ rewards_budget }), rewards_budget).toEqual(['rewards_budget']);
  });

  it('the minimum views are a whole number from zero', () => {
    expect(accepted({ min_views: '0' }).min_views).toBe(0);
    expect(accepted({ min_views: '250000' }).min_views).toBe(250_000);
    for (const min_views of ['', '1.5', '-1', 'many', null]) expect(names({ min_views }), String(min_views)).toEqual(['min_views']);
  });

  it('a cap is an amount, or empty for no cap', () => {
    expect(accepted({ clip_cap: '', clipper_cap: '' })).toMatchObject({ clip_cap: null, clipper_cap: null });
    expect(accepted({ clip_cap: null, clipper_cap: '2,000' })).toMatchObject({ clip_cap: null, clipper_cap: 200_000 });
    expect(names({ clip_cap: '0' })).toEqual(['clip_cap']);
    expect(names({ clipper_cap: 'none' })).toEqual(['clipper_cap']);
    expect(names({ clip_cap: '1000000000.01', clipper_cap: '0' })).toEqual(['clip_cap', 'clipper_cap']);
  });

  it('days exist, and the end is not before the start nor before today in Riyadh', () => {
    expect(accepted({ starts_on: TODAY, ends_on: TODAY })).toMatchObject({ starts_on: TODAY, ends_on: TODAY });
    // A start in the past is the agency's business; the end must still lie ahead.
    expect(accepted({ starts_on: '2026-12-01', ends_on: TODAY }).starts_on).toBe('2026-12-01');
    expect(names({ starts_on: '2026-12-26', ends_on: '2026-12-25' })).toEqual(['ends_on']);
    expect(names({ starts_on: '2026-12-01', ends_on: '2026-12-22' })).toEqual(['ends_on']);
    expect(names({ starts_on: '', ends_on: '2026-12-22' })).toEqual(['ends_on', 'starts_on']);
    expect(names({ starts_on: '2026-02-30' })).toEqual(['starts_on']);
    expect(names({ ends_on: '25/01/2027' })).toEqual(['ends_on']);
    expect(names({ starts_on: null, ends_on: null })).toEqual(['ends_on', 'starts_on']);
  });

  it('"today" is the day in Riyadh, not the server\u2019s', () => {
    // 21:30 UTC on the 23rd is already the 24th in Riyadh.
    vi.setSystemTime(new Date('2026-12-23T21:30:00Z'));
    expect(names({ starts_on: '2026-12-20', ends_on: '2026-12-23' })).toEqual(['ends_on']);
    expect(accepted({ starts_on: '2026-12-20', ends_on: '2026-12-24' }).ends_on).toBe('2026-12-24');
  });

  it('the two percentages keep their ranges', () => {
    expect(accepted({ review_reserve_pct: '100' }).review_reserve_pct).toBe(100);
    expect(accepted({ review_reserve_pct: '12.5' }).review_reserve_pct).toBe(12.5);
    for (const review_reserve_pct of ['', '100.01', '-1', '1.234']) expect(names({ review_reserve_pct }), review_reserve_pct).toEqual(['review_reserve_pct']);
    expect(accepted({ close_submissions_pct: '0.01' }).close_submissions_pct).toBe(0.01);
    expect(accepted({ close_submissions_pct: '100' }).close_submissions_pct).toBe(100);
    for (const close_submissions_pct of ['', '0', '0.00', '100.01', '101']) {
      expect(names({ close_submissions_pct }), close_submissions_pct).toEqual(['close_submissions_pct']);
    }
  });

  it('the two periods are whole days within their ranges', () => {
    expect(accepted({ earning_window_days: '1' }).earning_window_days).toBe(1);
    expect(accepted({ earning_window_days: '365' }).earning_window_days).toBe(365);
    for (const earning_window_days of ['', '0', '366', '1.5', 'month']) expect(names({ earning_window_days }), earning_window_days).toEqual(['earning_window_days']);
    expect(accepted({ hold_days: '0' }).hold_days).toBe(0);
    expect(accepted({ hold_days: '90' }).hold_days).toBe(90);
    for (const hold_days of ['', '91', '2.5', '-1']) expect(names({ hold_days }), hold_days).toEqual(['hold_days']);
  });

  it('the client\u2019s review is a box: ticked or not', () => {
    expect(accepted({ client_can_review: null }).client_can_review).toBe(false);
    expect(accepted({ client_can_review: '' }).client_can_review).toBe(false);
    expect(accepted({ client_can_review: '1' }).client_can_review).toBe(true);
  });

  it('the audience condition is optional text of at most 500 characters', () => {
    expect(accepted({ audience_rule: ' Mostly viewers in the Gulf ' }).audience_rule).toBe('Mostly viewers in the Gulf');
    expect(accepted({ audience_rule: chars(500) }).audience_rule).toHaveLength(500);
    expect(accepted({ audience_rule: null }).audience_rule).toBeNull();
    expect(names({ audience_rule: chars(501) })).toEqual(['audience_rule']);
  });

  it('names every wrong field of an empty form in one pass', () => {
    const empty = Object.fromEntries(termsFields.map((name) => [name, null]));
    expect(wrong(termsInput, empty)).toEqual(
      [
        'campaign_id',
        'pricing_model',
        'rewards_budget',
        'fee_type',
        'min_views',
        'starts_on',
        'ends_on',
        'review_reserve_pct',
        'close_submissions_pct',
        'earning_window_days',
        'hold_days',
      ].sort(),
    );
    expect(names({ campaign_id: 'x', rate_per_1000: 'x', fee_percent: 'x', hold_days: 'x' })).toEqual(['campaign_id', 'fee_percent', 'hold_days', 'rate_per_1000']);
  });

  it('refuses what is not a form at all', () => {
    for (const input of [null, undefined, 'terms', 5]) expect(termsInput.safeParse(input).success, String(input)).toBe(false);
  });

  describe('as the database takes them', () => {
    const keys = [
      'pricing_model',
      'rate_per_1000',
      'fixed_reward',
      'rewards_budget',
      'fee_model',
      'min_views',
      'clip_cap',
      'clipper_cap',
      'starts_at',
      'ends_at',
      'review_reserve_pct',
      'close_submissions_pct',
      'earning_window_days',
      'hold_days',
      'client_can_review',
      'audience_rule',
    ];

    it('has every key the command reads, and no other', () => {
      expect(Object.keys(termsPayload(parsed(termsInput, terms))).sort()).toEqual([...keys].sort());
      expect(Object.keys(termsPayload(accepted({ pricing_model: 'hybrid', fixed_reward: '40', fee_type: 'percent_min', fee_minimum: '1' }))).sort()).toEqual(
        [...keys].sort(),
      );
    });

    it('starts on the first moment of the start day and ends on the last second of the end day, in Riyadh', () => {
      expect(termsPayload(parsed(termsInput, terms))).toEqual({
        pricing_model: 'cpm',
        rate_per_1000: 500,
        fixed_reward: null,
        rewards_budget: 2_000_000,
        fee_model: { type: 'percent', percent: 15 },
        min_views: 1000,
        clip_cap: 50_000,
        clipper_cap: null,
        starts_at: '2026-12-25T00:00:00+03:00',
        ends_at: '2027-01-25T23:59:59+03:00',
        review_reserve_pct: 0,
        close_submissions_pct: 90,
        earning_window_days: 30,
        hold_days: 3,
        client_can_review: true,
        audience_rule: '',
      });
    });

    it('builds the fee model from the figures its type uses', () => {
      expect(termsPayload(accepted({ fee_type: 'fixed', fee_fixed: '2,500' })).fee_model).toEqual({ type: 'fixed', amount: 250_000 });
      expect(termsPayload(accepted({ fee_type: 'percent_min', fee_percent: '12.5', fee_minimum: '3,500' })).fee_model).toEqual({
        type: 'percent_min',
        percent: 12.5,
        minimum: 350_000,
      });
      expect(termsPayload(accepted({ fee_percent: '0' })).fee_model).toEqual({ type: 'percent', percent: 0 });
    });

    it('sends the audience condition as text, empty for none', () => {
      expect(termsPayload(accepted({ audience_rule: 'Gulf viewers' })).audience_rule).toBe('Gulf viewers');
      expect(termsPayload(accepted({ audience_rule: '   ' })).audience_rule).toBe('');
    });

    it('sends whole numbers of halalas and nothing a JSON number cannot carry', () => {
      const payload = termsPayload(accepted({ pricing_model: 'hybrid', fixed_reward: '0.07', rate_per_1000: '0.29', rewards_budget: '1,000,000,000' }));
      expect(payload).toMatchObject({ fixed_reward: 7, rate_per_1000: 29, rewards_budget: MAX_AMOUNT });
      expect(JSON.parse(JSON.stringify(payload))).toEqual(payload);
    });
  });
});

describe('the instructions', () => {
  const body = 'Cut the best thirty seconds.';
  const first = { campaign_id: ID, body_ar: body, body_en: '', hashtags: '', disclosure: null, change_note: '' };

  describe('the first version, during review', () => {
    it('accepts the text alone', () => {
      expect(parsed(instructionsFirstInput, first)).toEqual({
        campaign_id: ID,
        body_ar: body,
        body_en: null,
        hashtags: [],
        disclosure: false,
        change_note: null,
      });
    });

    it('splits the hashtags on spaces and commas, the Arabic comma too, and drops the sign', () => {
      const result = parsed(instructionsFirstInput, { ...first, hashtags: ' #one, two\u060c three  ##four\n#one # ', disclosure: 'on', change_note: ' First draft ' });
      expect(result.hashtags).toEqual(['one', 'two', 'three', 'four']);
      expect(result.disclosure).toBe(true);
      expect(result.change_note).toBe('First draft');
    });

    it('carries no price: prices are set with the terms', () => {
      const result = parsed(instructionsFirstInput, { ...first, rate_per_1000: '9', fixed_reward: '9', min_views: '9', clip_cap: '9' });
      expect(Object.keys(result).sort()).toEqual(['body_ar', 'body_en', 'campaign_id', 'change_note', 'disclosure', 'hashtags']);
    });

    it('names each field that is one step over its limit', () => {
      const ten = Array.from({ length: 10 }, (_, index) => `tag${index}`).join(' ');
      expect(parsed(instructionsFirstInput, { ...first, body_ar: chars(10), body_en: chars(8000), hashtags: `${ten} #tag3`, change_note: chars(1000) }).hashtags).toHaveLength(10);
      expect(parsed(instructionsFirstInput, { ...first, body_ar: chars(8000), hashtags: chars(60) }).hashtags).toEqual([chars(60)]);
      const cases: [Record<string, unknown>, string][] = [
        [{ body_ar: chars(9) }, 'body_ar'],
        [{ body_ar: `   ${chars(9)}   ` }, 'body_ar'],
        [{ body_ar: chars(8001) }, 'body_ar'],
        [{ body_ar: null }, 'body_ar'],
        [{ body_en: chars(8001) }, 'body_en'],
        [{ hashtags: `${ten} eleventh` }, 'hashtags'],
        [{ hashtags: chars(61) }, 'hashtags'],
        [{ change_note: chars(1001) }, 'change_note'],
        [{ campaign_id: '' }, 'campaign_id'],
      ];
      for (const [change, field] of cases) expect(wrong(instructionsFirstInput, { ...first, ...change }), field).toEqual([field]);
    });
  });

  describe('a later version, after approval', () => {
    const next = { ...first, change_note: 'Raised the rate', rate_per_1000: '6', fixed_reward: '80', min_views: '2,000', clip_cap: '', clipper_cap: '1,500' };

    it('needs the note that says what changed', () => {
      expect(parsed(instructionsNextInput('cpm'), next).change_note).toBe('Raised the rate');
      for (const change_note of ['', 'ab', null, chars(1001)]) {
        expect(wrong(instructionsNextInput('cpm'), { ...next, change_note }), String(change_note).slice(0, 5)).toEqual(['change_note']);
      }
    });

    it('reads only the price its pricing model uses', () => {
      expect(parsed(instructionsNextInput('cpm'), { ...next, fixed_reward: 'whatever' })).toMatchObject({ rate_per_1000: 600, fixed_reward: undefined });
      expect(parsed(instructionsNextInput('fixed'), { ...next, rate_per_1000: 'whatever' })).toMatchObject({ rate_per_1000: undefined, fixed_reward: 8000 });
      expect(parsed(instructionsNextInput('hybrid'), next)).toMatchObject({ rate_per_1000: 600, fixed_reward: 8000 });
    });

    it('a price the form posts must hold an amount; one it does not carry stays as it is', () => {
      expect(wrong(instructionsNextInput('cpm'), { ...next, rate_per_1000: '' })).toEqual(['rate_per_1000']);
      expect(wrong(instructionsNextInput('cpm'), { ...next, rate_per_1000: '0' })).toEqual(['rate_per_1000']);
      expect(wrong(instructionsNextInput('fixed'), { ...next, fixed_reward: 'a lot' })).toEqual(['fixed_reward']);
      expect(wrong(instructionsNextInput('hybrid'), { ...next, rate_per_1000: '', fixed_reward: '' })).toEqual(['fixed_reward', 'rate_per_1000']);
      expect(parsed(instructionsNextInput('cpm'), without(next, 'rate_per_1000')).rate_per_1000).toBeUndefined();
      expect(parsed(instructionsNextInput('cpm'), { ...next, rate_per_1000: null }).rate_per_1000).toBeUndefined();
    });

    it('needs the minimum views, and reads an empty cap as "remove the cap"', () => {
      const result = parsed(instructionsNextInput('cpm'), next);
      expect(result).toMatchObject({ min_views: 2000, clip_cap: null, clipper_cap: 150_000 });
      expect(wrong(instructionsNextInput('cpm'), { ...next, min_views: '' })).toEqual(['min_views']);
      expect(wrong(instructionsNextInput('cpm'), { ...next, min_views: '1.5' })).toEqual(['min_views']);
      expect(wrong(instructionsNextInput('cpm'), { ...next, clip_cap: '0' })).toEqual(['clip_cap']);
      expect(wrong(instructionsNextInput('cpm'), { ...next, clipper_cap: 'x' })).toEqual(['clipper_cap']);
    });

    it('keeps the limits of the text', () => {
      expect(wrong(instructionsNextInput('hybrid'), { ...next, body_ar: chars(9) })).toEqual(['body_ar']);
      expect(wrong(instructionsNextInput('hybrid'), { ...next, hashtags: chars(61) })).toEqual(['hashtags']);
    });
  });

  describe('as the database takes them', () => {
    it('the requirements are the hashtags and the disclosure, and nothing else', () => {
      const result = parsed(instructionsFirstInput, { ...first, hashtags: '#clipmode', disclosure: 'on' });
      expect(requirementsPayload(result)).toEqual({ hashtags: ['clipmode'], disclosure: true });
      expect(Object.keys(requirementsPayload(result)).sort()).toEqual(['disclosure', 'hashtags']);
      expect(requirementsPayload(parsed(instructionsFirstInput, first))).toEqual({ hashtags: [], disclosure: false });
    });

    const changes = { rate_per_1000: 600, fixed_reward: 8000, min_views: 2000, clip_cap: null, clipper_cap: 150_000 };

    it('the changes carry the limits always, and only the price the pricing model allows', () => {
      expect(changesPayload(changes, 'cpm')).toEqual({ rate_per_1000: 600, min_views: 2000, clip_cap: null, clipper_cap: 150_000 });
      expect(changesPayload(changes, 'fixed')).toEqual({ fixed_reward: 8000, min_views: 2000, clip_cap: null, clipper_cap: 150_000 });
      expect(changesPayload(changes, 'hybrid')).toEqual({ rate_per_1000: 600, fixed_reward: 8000, min_views: 2000, clip_cap: null, clipper_cap: 150_000 });
    });

    it('a price that was not posted is left out, so it keeps its value; a null cap stays, so the cap goes', () => {
      const payload = changesPayload({ ...changes, rate_per_1000: undefined, fixed_reward: undefined }, 'hybrid');
      expect(Object.keys(payload).sort()).toEqual(['clip_cap', 'clipper_cap', 'min_views']);
      expect(payload.clip_cap).toBeNull();
      expect(JSON.parse(JSON.stringify(payload))).toEqual({ min_views: 2000, clip_cap: null, clipper_cap: 150_000 });
    });

    it('never carries a key the command refuses', () => {
      const allowed = ['rate_per_1000', 'fixed_reward', 'min_views', 'clip_cap', 'clipper_cap'];
      for (const model of ['cpm', 'fixed', 'hybrid'] as const) {
        const form = { ...first, change_note: 'abc', rate_per_1000: '6', fixed_reward: '80', min_views: '0', clip_cap: '', clipper_cap: '', rewards_budget: '1' };
        const payload = changesPayload(parsed(instructionsNextInput(model), form), model);
        for (const key of Object.keys(payload)) expect(allowed, `${model} ${key}`).toContain(key);
      }
    });
  });
});

describe('a payment being recorded', () => {
  const payment = { campaign_id: ID, amount: '23,450', idempotency_key: 'a1b2c3d4-e5f6-7890' };

  it('accepts an amount and the key the page made', () => {
    expect(parsed(fundingRecordInput, payment)).toEqual({ campaign_id: ID, amount: 2_345_000, idempotency_key: 'a1b2c3d4-e5f6-7890' });
    expect(parsed(fundingRecordInput, { ...payment, idempotency_key: chars(8) }).idempotency_key).toHaveLength(8);
    expect(parsed(fundingRecordInput, { ...payment, idempotency_key: chars(120) }).idempotency_key).toHaveLength(120);
    expect(parsed(fundingRecordInput, { ...payment, amount: '1000000000' }).amount).toBe(MAX_AMOUNT);
  });

  it('names the amount or the key when it is wrong', () => {
    for (const amount of ['', '0', '0.001', '1000000000.01', 'all of it', null]) expect(wrong(fundingRecordInput, { ...payment, amount }), String(amount)).toEqual(['amount']);
    // A comma is not a decimal mark: '5000,50' is refused, never recorded as 500,050.00.
    for (const amount of ['5000,50', '1,5', '50,00', '23,45']) expect(wrong(fundingRecordInput, { ...payment, amount }), amount).toEqual(['amount']);
    for (const idempotency_key of ['', chars(7), chars(121), 'with space 123', 'under_score_1', null]) {
      expect(wrong(fundingRecordInput, { ...payment, idempotency_key }), String(idempotency_key).slice(0, 20)).toEqual(['idempotency_key']);
    }
  });
});

describe('joining a campaign', () => {
  it('needs the version the page showed and the ticked box', () => {
    expect(parsed(joinInput, { campaign_id: ID, terms_version: '2', accept_terms: 'on' })).toEqual({ campaign_id: ID, terms_version: 2, accept_terms: true });
    expect(wrong(joinInput, { campaign_id: ID, terms_version: '2', accept_terms: null })).toEqual(['accept_terms']);
    expect(wrong(joinInput, { campaign_id: ID, terms_version: '2' })).toEqual(['accept_terms']);
    expect(wrong(joinInput, { campaign_id: ID, terms_version: '2', accept_terms: '' })).toEqual(['accept_terms']);
    for (const terms_version of ['', '0', '1.5', '-1', 'latest', null]) {
      expect(wrong(joinInput, { campaign_id: ID, terms_version, accept_terms: 'on' }), String(terms_version)).toEqual(['terms_version']);
    }
    expect(wrong(joinInput, { campaign_id: 'x', terms_version: '1', accept_terms: 'on' })).toEqual(['campaign_id']);
  });
});

describe('a client', () => {
  const client = { name_ar: ' Sadeem Media ', name_en: '', commercial_reg: '', vat_number: '', billing_email: '' };

  it('needs a name; everything else is optional', () => {
    expect(parsed(clientInput, client)).toEqual({ name_ar: 'Sadeem Media', name_en: null, commercial_reg: null, vat_number: null, billing_email: null });
    expect(parsed(clientInput, { name_ar: 'x' })).toEqual({ name_ar: 'x', name_en: null, commercial_reg: null, vat_number: null, billing_email: null });
    expect(
      parsed(clientInput, { ...client, name_en: 'Sadeem', commercial_reg: ' 1010101010 ', vat_number: '300000000000003', billing_email: ' Billing@Example.com ' }),
    ).toEqual({
      name_ar: 'Sadeem Media',
      name_en: 'Sadeem',
      commercial_reg: '1010101010',
      vat_number: '300000000000003',
      billing_email: 'billing@example.com',
    });
  });

  it('names each field that is one step over its limit', () => {
    expect(parsed(clientInput, { name_ar: chars(160), name_en: chars(160), commercial_reg: chars(40), vat_number: chars(40) }).name_ar).toHaveLength(160);
    const cases: [Record<string, unknown>, string][] = [
      [{ name_ar: '' }, 'name_ar'],
      [{ name_ar: null }, 'name_ar'],
      [{ name_ar: chars(161) }, 'name_ar'],
      [{ name_en: chars(161) }, 'name_en'],
      [{ commercial_reg: chars(41) }, 'commercial_reg'],
      [{ vat_number: chars(41) }, 'vat_number'],
      [{ billing_email: 'billing at example' }, 'billing_email'],
      [{ billing_email: `${chars(250)}@example.com` }, 'billing_email'],
    ];
    for (const [change, field] of cases) expect(wrong(clientInput, { ...client, ...change }), field).toEqual([field]);
  });

  it('an update says which client', () => {
    expect(parsed(clientUpdateInput, { ...client, org_id: ID })).toMatchObject({ org_id: ID, name_ar: 'Sadeem Media' });
    expect(wrong(clientUpdateInput, client)).toEqual(['org_id']);
  });

  it('is put on hold with a reason, and released without needing one', () => {
    expect(parsed(clientStatusInput, { org_id: ID, status: 'suspended', reason: ' Unpaid invoice ' })).toEqual({ org_id: ID, status: 'suspended', reason: 'Unpaid invoice' });
    expect(parsed(clientStatusInput, { org_id: ID, status: 'active', reason: '' })).toEqual({ org_id: ID, status: 'active', reason: null });
    expect(parsed(clientStatusInput, { org_id: ID, status: 'active' })).toEqual({ org_id: ID, status: 'active', reason: null });
    expect(parsed(clientStatusInput, { org_id: ID, status: 'active', reason: 'Paid' })).toEqual({ org_id: ID, status: 'active', reason: 'Paid' });
    for (const reason of ['', 'ab', null, chars(1001)]) expect(wrong(clientStatusInput, { org_id: ID, status: 'suspended', reason }), String(reason).slice(0, 5)).toEqual(['reason']);
    expect(wrong(clientStatusInput, { org_id: ID, status: 'active', reason: chars(1001) })).toEqual(['reason']);
    expect(wrong(clientStatusInput, { org_id: ID, status: 'banned', reason: 'abc' })).toEqual(['status']);
    expect(wrong(clientStatusInput, { org_id: 'x', status: '', reason: '' })).toEqual(['org_id', 'status']);
    expect(clientStatusInput.safeParse(null).success).toBe(false);
  });
});

describe('a decision on a clipper\u2019s application', () => {
  it('accepting needs no reason; not accepting does, because the applicant reads it', () => {
    expect(parsed(applicationDecisionInput, { application_id: ID, decision: 'approved', reason: '' })).toEqual({ application_id: ID, decision: 'approved', reason: null });
    expect(parsed(applicationDecisionInput, { application_id: ID, decision: 'approved', reason: ' Welcome ' })).toEqual({
      application_id: ID,
      decision: 'approved',
      reason: 'Welcome',
    });
    expect(parsed(applicationDecisionInput, { application_id: ID, decision: 'rejected', reason: 'Samples are not yours' })).toEqual({
      application_id: ID,
      decision: 'rejected',
      reason: 'Samples are not yours',
    });
    for (const reason of ['', 'no', null, chars(1001)]) {
      expect(wrong(applicationDecisionInput, { application_id: ID, decision: 'rejected', reason }), String(reason).slice(0, 5)).toEqual(['reason']);
    }
    expect(wrong(applicationDecisionInput, { application_id: ID, decision: 'pending', reason: 'abc' })).toEqual(['decision']);
    expect(wrong(applicationDecisionInput, { application_id: '', decision: 'approved' })).toEqual(['application_id']);
  });
});

describe('what a page reads from its address', () => {
  it('a page number is a whole number from 1, and 1 for anything else', () => {
    expect(pageParam('1')).toBe(1);
    expect(pageParam('25')).toBe(25);
    expect(pageParam('999999')).toBe(999_999);
    expect(pageParam(['3', '4'])).toBe(3);
    for (const value of [undefined, '', '0', '-3', '1.5', '2e3', 'two', ' 2', '02', '1000000', []]) expect(pageParam(value), String(value)).toBe(1);
  });

  it('a filter is one of its choices, or no filter', () => {
    const shows = ['current', 'past', 'all'] as const;
    expect(choiceParam('past', shows)).toBe('past');
    expect(choiceParam(['all', 'past'], shows)).toBe('all');
    for (const value of [undefined, '', 'PAST', 'everything', []]) expect(choiceParam(value, shows), String(value)).toBeUndefined();
    expect(statusParam('in_review')).toBe('in_review');
    expect(statusParam('settled')).toBe('settled');
    expect(statusParam('archived')).toBeUndefined();
    expect(statusParam(undefined)).toBeUndefined();
    expect(platformParam('x')).toBe('x');
    expect(platformParam('facebook')).toBeUndefined();
  });
});
