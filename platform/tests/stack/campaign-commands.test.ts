// The campaign commands and readers through the real Data API, each called with the token of
// a person allowed to call it. The database tests prove every rule on a plain PostgreSQL with
// simulated sessions; this proves that the application's own forms, loaders and helpers and
// the running services agree with them. What is refused is in campaign-refusals.test.ts.
//
// The loaders of lib/campaigns read through the session in the request's cookies. There is no
// request here, so that one function answers with the person `reading` names; everything
// behind it is real.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { getSessionContext } from '@/lib/auth/context';
import {
  agencyCampaign,
  campaignContent,
  campaignFunding,
  campaignParticipants,
  campaignTimeline,
  campaignVersions,
  clipperCampaign,
  fundingRecords,
  timelineLatest,
  uploadRules,
} from '@/lib/campaigns/data';
import { contentItemOf, fundingOf, timelineEntryOf, uploadRulesOf } from '@/lib/campaigns/narrow';
import { missingForApproval, missingForSubmit } from '@/lib/campaigns/offers';
import { PAGE_SIZE } from '@/lib/campaigns/paging';
import type { CampaignRow, ContentItem, Funding, Participant, TimelineEntry } from '@/lib/campaigns/types';
import { acceptedTypes, feeTypes, pricingModels, timelineKinds } from '@/lib/campaigns/vocabulary';
import { todayInRiyadh } from '@/lib/dates';
import { failureOf } from '@/lib/errors';
import { runDueCampaigns } from '@/lib/supabase/system';
import { changesPayload, instructionsFirstInput, instructionsNextInput, requirementsPayload, termsInput, termsPayload } from '@/lib/validation/campaigns';
import {
  agencyPerson,
  as,
  campaignAt,
  clientMember,
  clientWithOwner,
  clipperPerson,
  refusal,
  worldTerms,
  type CampaignOptions,
  type CampaignTarget,
  type WorldClient,
  type WorldPerson,
} from '../support/campaign-world';
import { emptyStack, stackPool } from '../support/stack';

const session = vi.hoisted(() => ({ client: null as unknown }));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => session.client }));

// ── The people, and shorter ways to say things ───────────────────────────────

interface People {
  manager: WorldPerson;
  finance: WorldPerson;
  agencyOwner: WorldPerson;
  /** The client's owner. */
  client: WorldClient;
  /** Members of the same client: one who may request campaigns, one who sees billing, one with neither. */
  requester: WorldClient;
  billing: WorldClient;
  member: WorldClient;
}
let people: People;

beforeAll(async () => {
  const client = await clientWithOwner();
  const [manager, finance, agencyOwner, requester, billing, member] = await Promise.all([
    agencyPerson(['campaign_manager']),
    agencyPerson(['finance']),
    agencyPerson(['agency_owner']),
    clientMember(client.orgId, ['request_campaign']),
    clientMember(client.orgId, ['view_billing']),
    clientMember(client.orgId, []),
  ]);
  people = { manager, finance, agencyOwner, client, requester, billing, member };
});

afterAll(emptyStack);

/** A loader of the application, as this person's page would call it. */
async function reading<T>(who: WorldPerson, load: () => Promise<T>): Promise<T> {
  session.client = who.session.client;
  try {
    return await load();
  } finally {
    session.client = null;
  }
}

/** A campaign of the shared client in the given state, walked there by the shared staff. */
async function at(target: CampaignTarget, options: CampaignOptions = {}): Promise<string> {
  const { client, manager, finance, agencyOwner } = people;
  return (await campaignAt(target, { client, manager, finance, agencyOwner, ...options })).campaignId;
}

const REASON = 'سبب مكتوب للتجربة';
const BODY = 'قصّ المقطع كما هو، واذكر اسم البودكاست في الوصف.';

const publish = (id: string, more: Record<string, unknown> = {}): Promise<number> =>
  as<number>(people.manager, 'cmd_campaign_publish_terms', { p_campaign: id, p_body_ar: BODY, p_body_en: null, p_requirements: {}, p_change_note: null, p_changes: {}, ...more });

const record = (id: string, amount: number, key: string = randomUUID()) => ({
  p_campaign: id,
  p_amount: amount,
  p_method: 'simulated',
  p_provider_ref: null,
  p_idempotency_key: key,
});

/** In review, with everything the approval asks for. */
async function reviewed(terms: Record<string, unknown> = {}): Promise<string> {
  const id = await at('in_review');
  await as(people.manager, 'cmd_campaign_set_terms', { p_campaign: id, p_terms: worldTerms(terms) });
  await publish(id);
  return id;
}

/** Approved, paid for in simulation, not started yet. */
async function funded(): Promise<string> {
  const id = await at('approved');
  const { due } = await as<Funding>(people.finance, 'campaign_funding', { p_campaign: id });
  await as(people.finance, 'cmd_funding_record', record(id, due!.total));
  await as(people.finance, 'cmd_funding_confirm', { p_campaign: id });
  return id;
}

async function campaignOf(id: string): Promise<CampaignRow> {
  const found = await reading(people.manager, () => agencyCampaign(id));
  if (!found) throw new Error('the campaign is not there');
  return found.campaign;
}

const fundingOfCampaign = async (id: string): Promise<Funding> => (await reading(people.finance, () => campaignFunding(id)))!;

// ── What this module has no command for, prepared in the database ────────────

/** Time passing: a campaign's end cannot be set in the past, so the test moves its dates back. */
const passEnd = (id: string) =>
  stackPool().query(`update public.campaigns set starts_at = now() - interval '9 days', ends_at = now() - interval '1 minute' where id = $1`, [id]);

/** Rewards earned: the ledger entry the rewards module will post, from the campaign's budget to the clipper. */
const spend = (id: string, clipper: WorldPerson, amount: number) =>
  stackPool().query(
    `select internal.ledger_transfer('reward_accrued', $1, internal.ledger_account('campaign_budget', null, $2, null), internal.ledger_account('clipper_pending', null, null, $3), $4, true)`,
    [`spend-${randomUUID()}`, id, clipper.id, amount],
  );

/** Money set aside from the budget for clips in review, or returned to it. */
const setAside = (id: string, amount: number, back = false) =>
  stackPool().query(
    `select internal.ledger_transfer($1::public.txn_kind, $2, internal.ledger_account($3::public.account_kind, null, $5, null), internal.ledger_account($4::public.account_kind, null, $5, null), $6, true)`,
    [back ? 'reserve_released' : 'reward_reserved', `aside-${randomUUID()}`, ...(back ? ['campaign_reserved', 'campaign_budget'] : ['campaign_budget', 'campaign_reserved']), id, amount],
  );

/** A clip in review: the clip review module will let a clipper submit one. Returns its id. */
async function clipInReview(id: string, clipper: WorldPerson): Promise<string> {
  const video = randomUUID();
  const { rows } = await stackPool().query<{ id: string }>(
    `with account as (insert into public.social_accounts (clipper_id, platform, handle) values ($2, 'tiktok', $3) returning id)
     insert into public.clips (campaign_id, clipper_id, social_account_id, platform, url, platform_video_id, terms_version, status, submitted_at)
     select $1, $2, account.id, 'tiktok', 'https://www.tiktok.com/@clipper/video/' || $3, $3, 1, 'in_review', now() from account returning id`,
    [id, clipper.id, video],
  );
  return rows[0]!.id;
}

// ─────────────────────────────────────────────────────────────────────────────
describe('BR-2 · every step of a campaign, by somebody allowed to take it', () => {
  it.each<[string, keyof People, 'agency' | 'brand']>([
    ['the owner of the client', 'client', 'brand'],
    ['a member who may request campaigns', 'requester', 'brand'],
    ['a campaign manager, on behalf of the client', 'manager', 'agency'],
    ['the agency owner, on behalf of the client', 'agencyOwner', 'agency'],
  ])('a draft is opened by %s', async (_label, who, side) => {
    const id = await as<string>(people[who], 'cmd_campaign_create_draft', {
      p_org_id: people.client.orgId,
      p_title_ar: 'مسودة جديدة',
      p_title_en: null,
      p_objective: null,
      p_audience_note: null,
      p_category: null,
      p_platforms: ['tiktok'],
      p_requested_budget: null,
    });
    // Whoever opened it, it is the client's: the client reads it, and who did it.
    const [created, ...rest] = (await reading(people.client, () => campaignTimeline(id, 1))).rows;
    expect(created).toMatchObject({ kind: 'created', to_status: 'draft', on_behalf: side === 'agency', actor_side: side, actor_name: people[who].name });
    expect(rest).toEqual([]);
    expect(await campaignOf(id)).toMatchObject({ status: 'draft', org_id: people.client.orgId, created_by: people[who].id });
  });

  const steps: { from: string; to: CampaignRow['status']; who: keyof People; command: string; start: () => Promise<string>; args?: Record<string, unknown> }[] = [
    { from: 'draft', to: 'in_review', who: 'client', command: 'cmd_campaign_submit', start: () => at('draft') },
    { from: 'draft', to: 'in_review', who: 'requester', command: 'cmd_campaign_submit', start: () => at('draft') },
    { from: 'draft', to: 'in_review', who: 'manager', command: 'cmd_campaign_submit', start: () => at('draft') },
    { from: 'in_review', to: 'draft', who: 'manager', command: 'cmd_campaign_return', start: () => at('in_review'), args: { p_note: REASON } },
    { from: 'in_review', to: 'approved', who: 'manager', command: 'cmd_campaign_approve', start: () => reviewed() },
    { from: 'approved', to: 'active', who: 'manager', command: 'cmd_campaign_activate', start: () => funded() },
    { from: 'active', to: 'paused', who: 'manager', command: 'cmd_campaign_pause', start: () => at('active'), args: { p_reason: REASON } },
    { from: 'paused', to: 'active', who: 'manager', command: 'cmd_campaign_resume', start: () => at('paused') },
    { from: 'active', to: 'completed', who: 'manager', command: 'cmd_campaign_complete', start: () => at('active') },
    { from: 'paused', to: 'completed', who: 'agencyOwner', command: 'cmd_campaign_complete', start: () => at('paused') },
    { from: 'completed', to: 'settled', who: 'finance', command: 'cmd_campaign_settle', start: () => at('completed') },
    { from: 'draft', to: 'cancelled', who: 'client', command: 'cmd_campaign_cancel', start: () => at('draft'), args: { p_reason: REASON } },
    { from: 'in_review', to: 'cancelled', who: 'requester', command: 'cmd_campaign_cancel', start: () => at('in_review'), args: { p_reason: REASON } },
    { from: 'approved', to: 'cancelled', who: 'manager', command: 'cmd_campaign_cancel', start: () => at('approved'), args: { p_reason: REASON } },
    { from: 'approved', to: 'cancelled', who: 'client', command: 'cmd_campaign_cancel', start: () => funded(), args: { p_reason: REASON } },
    { from: 'active', to: 'cancelled', who: 'agencyOwner', command: 'cmd_campaign_cancel', start: () => at('active'), args: { p_reason: REASON } },
    { from: 'paused', to: 'cancelled', who: 'agencyOwner', command: 'cmd_campaign_cancel', start: () => at('paused'), args: { p_reason: REASON } },
  ];
  it.each(steps)('$from → $to: $command by $who', async ({ from, to, who, command, start, args }) => {
    const id = await start();
    expect((await campaignOf(id)).status).toBe(from);
    await as(people[who], command, { p_campaign: id, ...args });
    expect((await campaignOf(id)).status).toBe(to);
    const last = await reading(people.client, () => timelineLatest(id, 'state'));
    const side = who === 'client' || who === 'requester' ? 'brand' : 'agency';
    expect(last).toMatchObject({ from_status: from, to_status: to, actor_side: side, actor_name: people[who].name, reason: args ? REASON : expect.toBeOneOf([null, 'manual']) });
  });

  it('BR-2.7 active → completed: by the system, once the end has passed', async () => {
    const [over, running] = [await at('active'), await at('active')];
    await passEnd(over);
    await runDueCampaigns();
    expect(await campaignOf(over)).toMatchObject({ status: 'completed', completion_reason: 'ended', completed_at: expect.any(String) });
    expect(await reading(people.client, () => timelineLatest(over, 'state'))).toMatchObject({ from_status: 'active', to_status: 'completed', actor_side: 'system', actor_name: null });
    expect((await campaignOf(running)).status).toBe('active');
  });

  it('BR-2.7, BR-2.13 closes submissions at the set share of the budget, and completes the campaign when nothing is left', async () => {
    const clipper = await clipperPerson();
    const id = await at('joined', { clipper });
    await spend(id, clipper, 900_000); // 90 % of the budget, the share its terms name
    await runDueCampaigns();
    expect(await campaignOf(id)).toMatchObject({ status: 'active', submissions_closed_at: expect.any(String) });
    expect(await reading(people.client, () => timelineLatest(id, 'submissions_closed'))).toMatchObject({ actor_side: 'system' });
    expect(await refusal(await clipperPerson(), 'cmd_campaign_join', { p_campaign: id, p_terms_version: 1 })).toBe('CAMPAIGN_CLOSED');

    await spend(id, clipper, 100_000);
    await runDueCampaigns();
    expect(await campaignOf(id)).toMatchObject({ status: 'completed', completion_reason: 'budget_exhausted' });
  });
});

describe('a refusal that lists what is missing', () => {
  /** The refusal as the application passes it on, code and words. */
  const refused = async (who: WorldPerson, name: string, id: string) => failureOf((await who.session.client.rpc(name, { p_campaign: id })).error);

  it('BR-2.1 names what a request lacks, in one order, and the page works out the same list', async () => {
    const { client } = people;
    const draft = { p_title_ar: 'طلب ناقص', p_title_en: null, p_audience_note: null, p_category: null, p_platforms: ['tiktok'] };
    const id = await as<string>(client, 'cmd_campaign_create_draft', { ...draft, p_org_id: client.orgId, p_objective: null, p_requested_budget: null });
    const missingOnPage = async () => missingForSubmit(await campaignOf(id), await reading(client, () => campaignContent(id))).join(',');

    expect(await refused(client, 'cmd_campaign_submit', id)).toEqual({ code: 'CAMPAIGN_INCOMPLETE', detail: 'objective,requested_budget,raw_content' });
    expect(await missingOnPage()).toBe('objective,requested_budget,raw_content');

    await as(client, 'cmd_campaign_update_draft', { ...draft, p_campaign: id, p_objective: 'تعريف بالبرنامج', p_requested_budget: 500_000 });
    // A brief is content, but it is not footage.
    await as(client, 'cmd_campaign_add_link', { p_campaign: id, p_url: 'https://example.com/brief', p_kind: 'brief', p_title: null });
    expect(await refused(client, 'cmd_campaign_submit', id)).toEqual({ code: 'CAMPAIGN_INCOMPLETE', detail: 'raw_content' });
    expect(await missingOnPage()).toBe('raw_content');

    await as(client, 'cmd_campaign_add_link', { p_campaign: id, p_url: 'https://example.com/raw', p_kind: 'raw', p_title: null });
    expect(await missingOnPage()).toBe('');
    await as(client, 'cmd_campaign_submit', { p_campaign: id });
  });

  it('BR-2.3 names what an approval lacks, in one order, and the page works out the same list', async () => {
    const { manager } = people;
    const id = await at('in_review');
    const missingOnPage = async () => missingForApproval(await campaignOf(id), await reading(manager, () => campaignVersions(id))).join(',');

    expect(await refused(manager, 'cmd_campaign_approve', id)).toEqual({ code: 'TERMS_INCOMPLETE', detail: 'commercial_terms,instructions' });
    expect(await missingOnPage()).toBe('commercial_terms,instructions');
    await as(manager, 'cmd_campaign_set_terms', { p_campaign: id, p_terms: worldTerms() });
    expect(await refused(manager, 'cmd_campaign_approve', id)).toEqual({ code: 'TERMS_INCOMPLETE', detail: 'instructions' });
    expect(await missingOnPage()).toBe('instructions');
    await publish(id);
    expect(await missingOnPage()).toBe('');
    await as(manager, 'cmd_campaign_approve', { p_campaign: id });
  });

  it('BR-2.8 names what stands in the way of a settlement: a clip still in review', async () => {
    const clipper = await clipperPerson();
    const id = await at('joined', { clipper });
    const clip = await clipInReview(id, clipper);
    await as(people.manager, 'cmd_campaign_complete', { p_campaign: id });
    expect(await refused(people.finance, 'cmd_campaign_settle', id)).toEqual({ code: 'SETTLE_BLOCKED', detail: 'clips_in_review' });
    expect((await campaignOf(id)).status).toBe('completed');
    // Once the clip is decided — by the clip review module, here by hand — nothing stands in the way.
    await stackPool().query(`update public.clips set status = 'rejected' where id = $1`, [clip]);
    await as(people.finance, 'cmd_campaign_settle', { p_campaign: id });
    expect((await campaignOf(id)).status).toBe('settled');
  });
});

describe('BR-2.8 to BR-2.10 · what happens to the money at the end', () => {
  it('a settlement returns what was not spent to the client, and locks the campaign', async () => {
    const clipper = await clipperPerson();
    const id = await at('joined', { clipper });
    await spend(id, clipper, 250_000);
    await as(people.manager, 'cmd_campaign_complete', { p_campaign: id });
    const before = await fundingOfCampaign(id);
    expect(before).toMatchObject({ funded: true, budget_balance: 750_000 });

    expect(await as(people.finance, 'cmd_campaign_settle', { p_campaign: id })).toMatchObject({ returned_to_client: 750_000 });
    const after = await fundingOfCampaign(id);
    expect(after.budget_balance).toBe(0);
    expect(after.refundable - before.refundable).toBe(750_000);
    expect(await campaignOf(id)).toMatchObject({ status: 'settled', settled_at: expect.any(String) });
    expect(await refusal(people.finance, 'cmd_campaign_settle', { p_campaign: id })).toBe('INVALID_STATE');
  });

  it('a campaign cancelled before it ran got everything back at once, and there is nothing to settle', async () => {
    const id = await funded();
    const before = await fundingOfCampaign(id);
    await as(people.client, 'cmd_campaign_cancel', { p_campaign: id, p_reason: REASON });
    const after = await fundingOfCampaign(id);
    expect(after).toMatchObject({ funded: false, budget_balance: 0 });
    expect(after.refundable - before.refundable).toBe(before.due!.total); // the fee too
    expect(await refusal(people.finance, 'cmd_campaign_settle', { p_campaign: id })).toBe('INVALID_STATE');
  });

  it('a campaign cancelled while it ran is settled once, and stays cancelled', async () => {
    const id = await at('cancelled', { cancelFrom: 'active' });
    expect(await fundingOfCampaign(id)).toMatchObject({ funded: true, budget_balance: 1_000_000 });
    expect(await as(people.finance, 'cmd_campaign_settle', { p_campaign: id })).toMatchObject({ returned_to_client: 1_000_000 });
    expect(await campaignOf(id)).toMatchObject({ status: 'cancelled', settled_at: expect.any(String) });
    expect(await reading(people.client, () => timelineLatest(id, 'settled'))).toMatchObject({ actor_side: 'agency' });
    expect(await refusal(people.finance, 'cmd_campaign_settle', { p_campaign: id })).toBe('INVALID_STATE');
  });
});

describe('what the forms make is what the database takes', () => {
  let inReview = '';
  beforeAll(async () => {
    inReview = await at('in_review');
  });

  /** The terms form as a manager fills it in: every field posted, whatever the models use. */
  const typedTerms = (id: string, pricing: string, fee: string) => ({
    campaign_id: id,
    pricing_model: pricing,
    rate_per_1000: '4.25',
    fixed_reward: '30',
    rewards_budget: '10000',
    fee_type: fee,
    fee_percent: '12.5',
    fee_fixed: '750.50',
    fee_minimum: '1300',
    min_views: '1000',
    clip_cap: '500',
    clipper_cap: '',
    starts_on: todayInRiyadh(),
    ends_on: todayInRiyadh(),
    close_submissions_pct: '92.5',
    earning_window_days: '30',
    hold_days: '3',
    client_can_review: 'on',
    audience_rule: 'السعودية ٧٠٪ على الأقل',
  });
  const fees = { percent: 125_000, fixed: 75_050, percent_min: 130_000 };

  it.each(pricingModels.flatMap((pricing) => feeTypes.map((fee) => [pricing, fee] as const)))('BR-2.3 the terms: pricing %s with fee %s', async (pricing, fee) => {
    const payload = termsPayload(termsInput.parse(typedTerms(inReview, pricing, fee)));
    // The answer is the fee the database worked out, not one the form sent.
    expect(await as(people.manager, 'cmd_campaign_set_terms', { p_campaign: inReview, p_terms: payload })).toEqual({ fee_amount: fees[fee] });
    const { starts_at, ends_at, ...rest } = payload;
    const saved = await campaignOf(inReview);
    expect(saved).toMatchObject({ ...rest, fee_amount: fees[fee], rate_per_1000: pricing === 'fixed' ? null : 425, fixed_reward: pricing === 'cpm' ? null : 3000 });
    expect([Date.parse(saved.starts_at!), Date.parse(saved.ends_at!)]).toEqual([Date.parse(starts_at), Date.parse(ends_at)]);
  });

  it.each(pricingModels)('BR-2.12 the instructions before and after approval, and the prices that go with them: %s', async (pricing) => {
    const { manager } = people;
    const id = await at('in_review');
    await as(manager, 'cmd_campaign_set_terms', { p_campaign: id, p_terms: termsPayload(termsInput.parse(typedTerms(id, pricing, 'percent'))) });
    const instructions = { campaign_id: id, body_ar: BODY, body_en: 'Cut the clip as it is.', hashtags: '#podcast، episode12', disclosure: 'on', change_note: '' };
    const first = instructionsFirstInput.parse(instructions);
    expect(await publish(id, { p_body_en: first.body_en, p_requirements: requirementsPayload(first), p_change_note: first.change_note })).toBe(1);
    await as(manager, 'cmd_campaign_approve', { p_campaign: id });

    const next = instructionsNextInput(pricing).parse({
      ...instructions,
      change_note: 'سعر جديد',
      rate_per_1000: '6',
      fixed_reward: '45',
      min_views: '2000',
      clip_cap: '',
      clipper_cap: '3000',
    });
    expect(await publish(id, { p_requirements: requirementsPayload(next), p_change_note: next.change_note, p_changes: changesPayload(next, pricing) })).toBe(2);
    expect(await campaignOf(id)).toMatchObject({
      rate_per_1000: pricing === 'fixed' ? null : 600,
      fixed_reward: pricing === 'cpm' ? null : 4500,
      min_views: 2000,
      clip_cap: null,
      clipper_cap: 300_000,
      current_terms_version: 2,
    });
    const [second, oldest] = await reading(people.client, () => campaignVersions(id));
    expect(second).toMatchObject({ version: 2, change_note: 'سعر جديد', requirements: { hashtags: ['podcast', 'episode12'], disclosure: true } });
    expect(oldest).toMatchObject({ version: 1, change_note: null, body_en: 'Cut the clip as it is.' });
  });

  it('approval writes the terms as they were approved into the instructions already published', async () => {
    const id = await reviewed({ rewards_budget: 400_000 });
    // The terms change after the instructions were published, and only then is it approved.
    await as(people.manager, 'cmd_campaign_set_terms', { p_campaign: id, p_terms: worldTerms({ rewards_budget: 700_000, rate_per_1000: 650 }) });
    const snapshot = async () =>
      (await people.manager.session.client.from('campaign_terms_versions').select('version, terms').eq('campaign_id', id).single()).data as { version: number; terms: Record<string, unknown> };
    expect((await snapshot()).terms).toMatchObject({ rewards_budget: 400_000 });
    await as(people.manager, 'cmd_campaign_approve', { p_campaign: id });
    expect(await snapshot()).toMatchObject({ version: 1, terms: { rewards_budget: 700_000, rate_per_1000: 650 } });
  });
});

describe('BR-2.4 · funding, in simulation', () => {
  it('the same payment sent again is recorded once', async () => {
    const id = await at('approved');
    const key = randomUUID();
    const first = await as<string>(people.finance, 'cmd_funding_record', record(id, 300_000, key));
    expect(await as<string>(people.finance, 'cmd_funding_record', record(id, 300_000, key))).toBe(first);
    expect(await reading(people.finance, () => fundingRecords(id))).toEqual([expect.objectContaining({ id: first, amount: 300_000, status: 'pending', is_simulated: true })]);
    expect((await fundingOfCampaign(id)).received).toBe(300_000);
    // The same key with another amount is somebody's mistake, not a repeat.
    expect(await refusal(people.finance, 'cmd_funding_record', record(id, 300_001, key))).toBe('IDEMPOTENCY_KEY_REUSED');
    expect(await reading(people.finance, () => fundingRecords(id))).toHaveLength(1);
  });

  it('confirming waits for the whole amount, and confirming twice moves the money once', async () => {
    const client = await clientWithOwner(); // a client of its own: the balance is counted across a client's campaigns
    const id = await at('approved', { client });
    const { due } = await fundingOfCampaign(id);
    await as(people.finance, 'cmd_funding_record', record(id, due!.total - 1));
    expect(await refusal(people.finance, 'cmd_funding_confirm', { p_campaign: id })).toBe('FUNDING_INSUFFICIENT');
    expect(await refusal(people.manager, 'cmd_campaign_activate', { p_campaign: id })).toBe('CAMPAIGN_NOT_FUNDED');
    await as(people.finance, 'cmd_funding_record', record(id, 1));
    expect(await as(people.finance, 'cmd_funding_confirm', { p_campaign: id })).toMatchObject({ funded: true, total: due!.total });
    const once = await fundingOfCampaign(id);
    expect(once).toMatchObject({ funded: true, budget_balance: due!.rewards, client_balance: 0, simulated: true });
    expect(await as(people.finance, 'cmd_funding_confirm', { p_campaign: id })).toEqual({ funded: true, repeat: true });
    expect(await fundingOfCampaign(id)).toEqual(once);
    expect(await refusal(people.finance, 'cmd_funding_record', record(id, 1000))).toBe('ALREADY_FUNDED');
  });
});

describe('while a campaign runs', () => {
  it('BR-8.2, BR-2.12 a clipper joins with the version in force only, and sees a new rate and a removed cap', async () => {
    const clipper = await clipperPerson();
    const id = await at('active');
    const join = (version: number) => refusal(clipper, 'cmd_campaign_join', { p_campaign: id, p_terms_version: version });
    const shown = async () => {
      const page = await reading(clipper, () => clipperCampaign(id));
      return page?.kind === 'visible' ? page : null;
    };
    expect((await shown())?.campaign).toMatchObject({ rate_per_1000: 500, clip_cap: 50_000, clipper_cap: 200_000, joined: false });
    expect(await join(1)).toBeNull();

    await publish(id, { p_change_note: 'رفعنا السعر وأزلنا الحد', p_changes: { rate_per_1000: 700, clip_cap: null } });
    const after = await shown();
    expect(after?.campaign).toMatchObject({ rate_per_1000: 700, clip_cap: null, clipper_cap: 200_000, current_terms_version: 2, accepted_terms_version: 1, joined: true });
    expect(after?.versions.map(({ version }) => version)).toEqual([2, 1]);

    expect(await join(1)).toBe('TERMS_OUTDATED');
    const newcomer = await clipperPerson();
    expect(await refusal(newcomer, 'cmd_campaign_join', { p_campaign: id, p_terms_version: 1 })).toBe('TERMS_OUTDATED');
    expect(await join(2)).toBeNull();
    expect((await shown())?.campaign).toMatchObject({ accepted_terms_version: 2, joined: true });
  });

  it('a clipper leaves and may come back', async () => {
    const clipper = await clipperPerson();
    const id = await at('joined', { clipper });
    const stats = async () => (await reading(people.manager, () => agencyCampaign(id)))?.stats?.clippers_count;
    expect(await stats()).toBe(1);
    await as(clipper, 'cmd_campaign_leave', { p_campaign: id });
    expect(await stats()).toBe(0);
    await as(clipper, 'cmd_campaign_join', { p_campaign: id, p_terms_version: 1 });
    expect(await stats()).toBe(1);
  });

  it('BR-2.6, BR-2.11 the client asks for a pause, is told no, asks again, and the agency pauses and resumes', async () => {
    const { client, requester, manager } = people;
    const id = await at('active');
    await as(client, 'cmd_campaign_request_pause', { p_campaign: id, p_reason: 'نراجع المنتج' });
    // A request, not a state.
    expect(await campaignOf(id)).toMatchObject({ status: 'active', pause_request_note: 'نراجع المنتج', pause_requested_by: client.id });
    await as(manager, 'cmd_campaign_dismiss_pause_request', { p_campaign: id });
    expect(await campaignOf(id)).toMatchObject({ status: 'active', pause_requested_at: null });
    expect(await refusal(manager, 'cmd_campaign_dismiss_pause_request', { p_campaign: id })).toBe('INVALID_STATE');

    await as(requester, 'cmd_campaign_request_pause', { p_campaign: id, p_reason: 'مرة أخرى' });
    expect(await reading(manager, () => timelineLatest(id, 'pause_requested'))).toMatchObject({ actor_name: requester.name, actor_side: 'brand', reason: 'مرة أخرى' });
    await as(manager, 'cmd_campaign_pause', { p_campaign: id, p_reason: 'بطلب العميل' });
    expect(await campaignOf(id)).toMatchObject({ status: 'paused', status_reason: 'بطلب العميل', pause_requested_at: null });
    await as(manager, 'cmd_campaign_resume', { p_campaign: id });
    expect((await campaignOf(id)).status).toBe('active');
  });

  it('a clipper who was removed reads why, on their own row', async () => {
    const clipper = await clipperPerson();
    const id = await at('joined', { clipper });
    await as(people.manager, 'cmd_campaign_remove_participant', { p_campaign: id, p_clipper: clipper.id, p_reason: 'مقاطع لا تتبع التعليمات' });
    const page = await reading(clipper, () => clipperCampaign(id));
    expect(page).toMatchObject({ kind: 'visible', removalReason: 'مقاطع لا تتبع التعليمات', campaign: { joined: false, participation: 'removed' } });
  });
});

describe('content', () => {
  it('is shown to clippers or hidden from them while the campaign takes content, and not after', async () => {
    const id = await at('active');
    const [item] = await reading(people.manager, () => campaignContent(id));
    const show = (visible: boolean) => ({ p_asset: item!.id, p_visible: visible });
    expect(item).toMatchObject({ kind: 'raw', visible_to_clippers: true }); // footage given before approval
    await as(people.manager, 'cmd_campaign_set_asset_visibility', show(false));
    expect((await reading(people.manager, () => campaignContent(id)))[0]).toMatchObject({ visible_to_clippers: false });

    await as(people.manager, 'cmd_campaign_complete', { p_campaign: id });
    expect(await refusal(people.manager, 'cmd_campaign_set_asset_visibility', show(true))).toBe('INVALID_STATE');
    expect((await reading(people.manager, () => campaignContent(id)))[0]).toMatchObject({ visible_to_clippers: false });
  });
});

describe('what the pages read', () => {
  let id = '';
  let clippers: WorldPerson[] = [];
  let story: TimelineEntry[] = [];
  /** The reader's own rows, before the application narrows them. */
  const rows = <T>(who: WorldPerson, name: string) => as<T[]>(who, name, { p_campaign: id });

  // One campaign in which everything happens that a history can hold, except a refund — which
  // needs a campaign that never ran — and the settlement of a cancelled one.
  beforeAll(async () => {
    const { manager, client, finance } = people;
    const draft = { p_title_ar: 'حملة بتاريخ كامل', p_title_en: null, p_objective: 'تعريف بالبرنامج', p_audience_note: null, p_category: null, p_platforms: ['youtube'], p_requested_budget: 900_000 };
    id = await as<string>(manager, 'cmd_campaign_create_draft', { ...draft, p_org_id: client.orgId });
    const campaign = { p_campaign: id };
    await as(client, 'cmd_campaign_update_draft', { ...campaign, ...draft, p_requested_budget: 1_000_000 });
    await as(client, 'cmd_campaign_add_link', { ...campaign, p_url: 'https://example.com/raw/1', p_kind: 'raw', p_title: 'الحلقة ١' });
    const brief = await as<string>(manager, 'cmd_campaign_add_link', { ...campaign, p_url: 'https://example.com/brief', p_kind: 'brief', p_title: null });
    await as(manager, 'cmd_campaign_set_asset_visibility', { p_asset: brief, p_visible: true });
    await as(manager, 'cmd_campaign_set_asset_visibility', { p_asset: brief, p_visible: false });
    const extra = await as<string>(client, 'cmd_campaign_add_link', { ...campaign, p_url: 'https://example.com/other', p_kind: 'other', p_title: 'رابط زائد' });
    await as(client, 'cmd_campaign_remove_asset', { p_asset: extra });
    await as(client, 'cmd_campaign_submit', campaign);
    await as(manager, 'cmd_campaign_return', { ...campaign, p_note: 'أضف رابط الحلقة كاملة' });
    await as(client, 'cmd_campaign_submit', campaign);
    await as(manager, 'cmd_campaign_set_terms', { ...campaign, p_terms: worldTerms() });
    await publish(id);
    await as(manager, 'cmd_campaign_approve', campaign);
    const { due } = await as<Funding>(finance, 'campaign_funding', campaign);
    await as(finance, 'cmd_funding_record', record(id, due!.total));
    await as(finance, 'cmd_funding_confirm', campaign);
    await as(manager, 'cmd_campaign_activate', campaign);
    clippers = [await clipperPerson(), await clipperPerson(), await clipperPerson()];
    for (const clipper of clippers) await as(clipper, 'cmd_campaign_join', { ...campaign, p_terms_version: 1 });
    await as(client, 'cmd_campaign_request_pause', { ...campaign, p_reason: REASON });
    await as(manager, 'cmd_campaign_dismiss_pause_request', campaign);
    await publish(id, { p_change_note: 'توضيح في النص' });
    await as(manager, 'cmd_campaign_remove_participant', { ...campaign, p_clipper: clippers[0]!.id, p_reason: REASON });
    await spend(id, clippers[1]!, 900_000);
    await runDueCampaigns();
    await as(manager, 'cmd_campaign_complete', campaign);
    story = await rows<TimelineEntry>(manager, 'campaign_timeline');
  });

  it('BR-2.14 the history: every step in order, with who took it and for whom', () => {
    expect(story.map(({ kind, to_status }) => (kind === 'state' ? to_status : kind))).toEqual([
      'created',
      'draft_updated',
      'content_added',
      'content_added',
      'content_shown',
      'content_hidden',
      'content_added',
      'content_removed',
      'in_review',
      'draft',
      'in_review',
      'terms_set',
      'instructions_published',
      'approved',
      'funding_recorded',
      'funding_confirmed',
      'active',
      'pause_requested',
      'pause_request_dismissed',
      'instructions_published',
      'participant_removed',
      'submissions_closed',
      'completed',
    ]);
    // The application knows every kind, and its reading of a row loses nothing.
    for (const entry of story) expect(timelineEntryOf(entry)).toEqual(entry);
    const side = (kind: string) => story.filter((entry) => entry.kind === kind).map(({ actor_side }) => actor_side);
    expect(side('content_added')).toEqual(['brand', 'agency', 'brand']);
    expect(side('submissions_closed')).toEqual(['system']);
    expect(story[0]).toMatchObject({ on_behalf: true, actor_side: 'agency', actor_name: people.manager.name });
    expect(story[1]).toMatchObject({ actor_side: 'brand', actor_name: people.client.name });
    expect(story.find(({ kind }) => kind === 'content_removed')).toMatchObject({ subject: 'رابط زائد', content_kind: 'other' });
  });

  it('BR-2.14 the same history for the client, without the removed clipper’s name; amounts only for whoever sees billing', async () => {
    const { client, billing, member, finance } = people;
    const forClient = await rows<TimelineEntry>(client, 'campaign_timeline');
    const removed = (entries: TimelineEntry[]) => entries.find(({ kind }) => kind === 'participant_removed');
    const amounts = (entries: TimelineEntry[]) => entries.filter(({ kind }) => kind.startsWith('funding_')).map(({ amount }) => amount);
    expect(removed(story)?.subject).toBe(clippers[0]!.name);
    expect(removed(forClient)).toEqual({ ...removed(story), subject: null });
    const total = (await fundingOfCampaign(id)).due!.total;
    expect(amounts(story)).toEqual([total, total]);
    expect(forClient).toEqual(story.map((entry) => (entry.kind === 'participant_removed' ? { ...entry, subject: null } : entry)));
    expect(await rows(billing, 'campaign_timeline')).toEqual(forClient);
    expect(amounts(await rows(finance, 'campaign_timeline'))).toEqual([total, total]);
    const forMember = await rows<TimelineEntry>(member, 'campaign_timeline');
    expect(amounts(forMember)).toEqual([null, null]);
    expect(forMember.map(({ kind }) => kind)).toEqual(story.map(({ kind }) => kind));
  });

  it('a refund, the settlement of a cancelled campaign and opening again are steps the application knows as well', async () => {
    const refunded = await funded();
    await as(people.client, 'cmd_campaign_cancel', { p_campaign: refunded, p_reason: REASON });
    const { due } = await fundingOfCampaign(refunded);
    expect(await reading(people.client, () => timelineLatest(refunded, 'funding_refunded'))).toMatchObject({ amount: due!.total, simulated: true });
    const settled = await at('cancelled');
    await as(people.finance, 'cmd_campaign_settle', { p_campaign: settled });

    // Closed on money only set aside, then opened again when it returned (BR-2.13).
    const reopened = await at('active');
    await setAside(reopened, 900_000);
    await runDueCampaigns();
    expect((await campaignOf(reopened)).submissions_closed_at).not.toBeNull();
    await setAside(reopened, 900_000, true);
    await runDueCampaigns();
    expect((await campaignOf(reopened)).submissions_closed_at).toBeNull();
    expect(await reading(people.client, () => timelineLatest(reopened, 'submissions_reopened'))).toMatchObject({ actor_side: 'system', actor_name: null });

    const seen = new Set(story.map(({ kind }) => kind));
    for (const other of [refunded, settled, reopened]) for (const { kind } of await as<TimelineEntry[]>(people.manager, 'campaign_timeline', { p_campaign: other })) seen.add(kind);
    // Between them the four campaigns show every kind there is; `other` is the application's own word.
    expect([...seen].sort()).toEqual(timelineKinds.filter((kind) => kind !== 'other').sort());
  });

  it('the history newest first: a range gives the latest steps, a filter the latest of its kind', async () => {
    const { data } = await people.client.session.client.rpc('campaign_timeline', { p_campaign: id }).order('at', { ascending: false }).range(0, 2);
    expect((data as TimelineEntry[]).map(({ at: moment }) => moment)).toEqual(story.slice(-3).reverse().map(({ at: moment }) => moment));
    expect(await reading(people.client, () => timelineLatest(id, 'instructions_published'))).toMatchObject({ terms_version: 2, reason: 'توضيح في النص' });
    expect(await reading(people.client, () => timelineLatest(id, 'state', 'draft'))).toMatchObject({ reason: 'أضف رابط الحلقة كاملة' });
    expect(await reading(people.client, () => timelineLatest(id, 'settled'))).toBeNull();
  });

  it('a history longer than one answer of the Data API still begins with its newest step', async () => {
    const long = await at('draft');
    const update = { p_campaign: long, p_title_en: null, p_objective: 'هدف', p_audience_note: null, p_category: null, p_platforms: ['x'], p_requested_budget: 1000 };
    for (let n = 0; n < 205; n += 1) await as(people.client, 'cmd_campaign_update_draft', { ...update, p_title_ar: `عنوان ${n}` });
    await as(people.client, 'cmd_campaign_submit', { p_campaign: long }); // the 208th step, after the draft and its link
    const first = await reading(people.client, () => campaignTimeline(long, 1));
    expect(first.rows[0]).toMatchObject({ kind: 'state', to_status: 'in_review' });
    expect(first).toMatchObject({ hasPrevious: false, hasNext: true });
    expect(first.rows).toHaveLength(PAGE_SIZE);
    const last = await reading(people.client, () => campaignTimeline(long, 5));
    expect(last.rows.at(-1)).toMatchObject({ kind: 'created' });
    expect(last).toMatchObject({ hasPrevious: true, hasNext: false });
    expect(last.rows).toHaveLength(8);
  });

  it('the content, alike for both sides', async () => {
    const forAgency = await rows<ContentItem>(people.manager, 'campaign_content');
    expect(forAgency).toHaveLength(2);
    for (const item of forAgency) expect(contentItemOf(item)).toEqual(item);
    expect(forAgency).toMatchObject([
      { kind: 'raw', title: 'الحلقة ١', url: 'https://example.com/raw/1', file_id: null, mime: null, size_bytes: null, visible_to_clippers: true, added_by_name: people.client.name, added_by_side: 'brand' },
      { kind: 'brief', title: null, visible_to_clippers: false, added_by_side: 'agency' },
    ]);
    expect(await rows(people.member, 'campaign_content')).toEqual(forAgency);
  });

  it('the funding, for whoever may see it and nobody else', async () => {
    const answer = await as<Funding>(people.finance, 'campaign_funding', { p_campaign: id });
    expect(fundingOf(answer)).toEqual(answer);
    expect(answer).toMatchObject({ due: { rewards: 1_000_000, fee: 200_000, vat: 0, vat_base: 'undecided' }, funded: true, simulated: true, budget_balance: 100_000 });
    for (const who of ['manager', 'agencyOwner', 'client', 'billing'] as const) expect(await as(people[who], 'campaign_funding', { p_campaign: id }), who).toEqual(answer);
    expect(await reading(people.member, () => campaignFunding(id))).toBeNull();
    expect(await reading(people.member, () => fundingRecords(id))).toEqual([]);
    expect(await reading(people.billing, () => fundingRecords(id))).toEqual([expect.objectContaining({ status: 'confirmed', method: 'simulated' })]);
  });

  it('the clippers in it, for the agency, a range at a time', async () => {
    const columns: (keyof Participant)[] = ['accepted_terms_version', 'clipper_id', 'clipper_status', 'display_name', 'joined_at', 'status'];
    const { rows: all, ...page } = await reading(people.manager, () => campaignParticipants(id, 1));
    expect(page).toEqual({ page: 1, hasPrevious: false, hasNext: false });
    expect(Object.keys(all[0]!).sort()).toEqual(columns);
    // Most recent first; the first to join is the one who was removed.
    expect(all.map(({ clipper_id, status }) => [clipper_id, status])).toEqual([
      [clippers[2]!.id, 'joined'],
      [clippers[1]!.id, 'joined'],
      [clippers[0]!.id, 'removed'],
    ]);
    const { data: middle } = await people.manager.session.client.rpc('campaign_participants_list', { p_campaign: id }).order('joined_at', { ascending: false }).range(1, 1);
    expect(middle).toEqual([all[1]]);
    // The client reads how many, elsewhere, and never who.
    expect(await rows(people.client, 'campaign_participants_list')).toEqual([]);
  });

  it('the rules of an upload', async () => {
    const answer = await as(people.client, 'upload_rules');
    expect(uploadRulesOf(answer)).toEqual(answer);
    const rules = await reading(people.client, uploadRules);
    expect(rules?.types).toEqual([...acceptedTypes]);
    expect(rules).toMatchObject({ limits_mb: { video: expect.any(Number), image: expect.any(Number), document: expect.any(Number) }, max_items: expect.any(Number) });
  });
});

describe('a client on hold', () => {
  it('is listed apart in the session of its people, and among their clients again once the hold is lifted', async () => {
    const owner = await clientWithOwner('عميل موقوف');
    const names = { org_id: owner.orgId, name_ar: 'عميل موقوف', name_en: 'Test client' };
    expect(await reading(owner, getSessionContext)).toMatchObject({ brands: [expect.objectContaining(names)], suspended_brands: [] });
    await as(people.manager, 'cmd_client_set_status', { p_org_id: owner.orgId, p_status: 'suspended', p_reason: REASON });
    expect(await reading(owner, getSessionContext)).toMatchObject({ brands: [], suspended_brands: [names] });
    await as(people.manager, 'cmd_client_set_status', { p_org_id: owner.orgId, p_status: 'active', p_reason: null });
    expect(await reading(owner, getSessionContext)).toMatchObject({ brands: [expect.objectContaining(names)], suspended_brands: [] });
  });
});
