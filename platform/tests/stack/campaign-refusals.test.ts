// What the campaign commands and readers refuse when they are called directly, with nothing
// but the public key and the person's own token — the screens offer none of this, and a
// screen is not what stops anybody (S1 of the module's decisions; CLAUDE.md §3.11).
//
// Every refusal is checked twice: the answer is the stable code, and the campaign is exactly
// as it was. Where the state could explain a refusal as well as the role, somebody allowed to
// do it does it afterwards.
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { callable, clipperCampaignForbiddenColumns } from '../../supabase/tests/access-matrix';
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
import { emptyStack, rest, stackPool } from '../support/stack';

const REASON = 'سبب مكتوب للتجربة';

interface People {
  agencyOwner: WorldPerson;
  manager: WorldPerson;
  finance: WorldPerson;
  community: WorldPerson;
  client: WorldClient;
  /** A member of the client without any permission. */
  member: WorldClient;
  /** The owner of another client. */
  stranger: WorldClient;
  clipper: WorldPerson;
}
let people: People;
/** One campaign of the client in each state these tests need. Nothing here may change them. */
let campaigns: Record<'draft' | 'in_review' | 'approved' | 'active' | 'paused' | 'completed', string>;

const at = async (target: CampaignTarget, options: CampaignOptions = {}): Promise<string> => {
  const { client, manager, finance, agencyOwner } = people;
  return (await campaignAt(target, { client, manager, finance, agencyOwner, ...options })).campaignId;
};

beforeAll(async () => {
  const client = await clientWithOwner();
  const [agencyOwner, manager, finance, community, member, stranger, clipper] = await Promise.all([
    agencyPerson(['agency_owner']),
    agencyPerson(['campaign_manager']),
    agencyPerson(['finance']),
    agencyPerson(['community']),
    clientMember(client.orgId, []),
    clientWithOwner('عميل آخر'),
    clipperPerson(),
  ]);
  people = { agencyOwner, manager, finance, community, client, member, stranger, clipper };
  campaigns = {
    draft: await at('draft'),
    in_review: await at('in_review'),
    approved: await at('approved'),
    active: await at('joined', { clipper }),
    paused: await at('paused'),
    completed: await at('completed'),
  };
});

afterAll(emptyStack);

type State = keyof typeof campaigns;
/** A command, the campaign it is tried on, and what it takes besides the campaign. */
type Attempt = [command: string, state: State, args?: Record<string, unknown>];

const draftFields = { p_title_ar: 'عنوان', p_title_en: null, p_objective: 'هدف', p_audience_note: null, p_category: null, p_platforms: ['tiktok'], p_requested_budget: 1000 };
const instructions = { p_body_ar: 'قصّ المقطع كما هو، واذكر اسم البودكاست.', p_body_en: null, p_requirements: {}, p_change_note: REASON, p_changes: {} };
const payment = () => ({ p_amount: 1000, p_method: 'simulated', p_provider_ref: null, p_idempotency_key: randomUUID() });
const link = { p_url: 'https://example.com/raw', p_kind: 'raw', p_title: null };

/** Everything about the campaign that a command could have changed, read by the agency owner. */
async function pictureOf(id: string): Promise<unknown> {
  const { client } = people.agencyOwner.session;
  const answers = await Promise.all([
    client.from('campaigns').select('*').eq('id', id),
    client.from('funding_records').select('*').eq('campaign_id', id),
    client.from('campaign_participants').select('*').eq('campaign_id', id),
    client.rpc('campaign_content', { p_campaign: id }),
    client.rpc('campaign_timeline', { p_campaign: id }),
    client.rpc('campaign_funding', { p_campaign: id }),
  ]);
  for (const { error } of answers) if (error) throw new Error(error.message);
  return answers.map(({ data }) => data);
}

/** Tries it, expects the code, and expects nothing to have happened. */
async function refused(who: WorldPerson, [command, state, args = {}]: Attempt, code: string): Promise<void> {
  const id = campaigns[state];
  const before = await pictureOf(id);
  expect(await refusal(who, command, { p_campaign: id, ...args })).toBe(code);
  expect(await pictureOf(id)).toEqual(before);
}

// ─────────────────────────────────────────────────────────────────────────────
describe('a member of the client without the permission to request campaigns', () => {
  it('cannot open a draft for their own organisation', async () => {
    expect(await refusal(people.member, 'cmd_campaign_create_draft', { ...draftFields, p_org_id: people.client.orgId })).toBe('FORBIDDEN');
  });

  it.each<Attempt>([
    ['cmd_campaign_update_draft', 'draft', draftFields],
    ['cmd_campaign_add_link', 'draft', link],
    ['cmd_campaign_prepare_upload', 'draft', { p_mime: 'image/png', p_size: 100 }],
    ['cmd_campaign_submit', 'draft'],
    ['cmd_campaign_cancel', 'draft', { p_reason: REASON }],
    ['cmd_campaign_cancel', 'in_review', { p_reason: REASON }],
    ['cmd_campaign_request_pause', 'active', { p_reason: REASON }],
  ])('%s on a campaign in %s is FORBIDDEN', async (...attempt) => {
    await refused(people.member, attempt, 'FORBIDDEN');
  });
});

describe('the owner of another client', () => {
  it('cannot open a draft for an organisation that is not theirs: it is not found', async () => {
    expect(await refusal(people.stranger, 'cmd_campaign_create_draft', { ...draftFields, p_org_id: people.client.orgId })).toBe('NOT_FOUND');
  });

  it.each<Attempt>([
    ['cmd_campaign_update_draft', 'draft', draftFields],
    ['cmd_campaign_add_link', 'draft', link],
    ['cmd_campaign_prepare_upload', 'draft', { p_mime: 'image/png', p_size: 100 }],
    ['cmd_campaign_submit', 'draft'],
    ['cmd_campaign_cancel', 'in_review', { p_reason: REASON }],
    ['cmd_campaign_return', 'in_review', { p_note: REASON }],
    ['cmd_campaign_set_terms', 'in_review', { p_terms: worldTerms() }],
    ['cmd_campaign_publish_terms', 'approved', instructions],
    ['cmd_campaign_request_pause', 'active', { p_reason: REASON }],
    ['cmd_campaign_complete', 'active'],
    ['cmd_funding_record', 'approved', payment()],
    ['cmd_campaign_settle', 'completed'],
  ])('%s: the campaign in %s does not exist for them', async (...attempt) => {
    await refused(people.stranger, attempt, 'NOT_FOUND');
    // The same answer as for a campaign that does not exist at all.
    const [command, , args] = attempt;
    expect(await refusal(people.stranger, command, { p_campaign: randomUUID(), ...args })).toBe('NOT_FOUND');
  });

  it('reads nothing of it either', async () => {
    const { client } = people.stranger.session;
    for (const reader of ['campaign_content', 'campaign_timeline', 'campaign_participants_list']) expect(await as(people.stranger, reader, { p_campaign: campaigns.active }), reader).toEqual([]);
    expect(await as(people.stranger, 'campaign_funding', { p_campaign: campaigns.active })).toBeNull();
    for (const table of ['campaign_assets', 'campaign_terms_versions', 'campaign_state_events', 'campaign_stats', 'funding_records']) {
      expect((await client.from(table).select('*').eq('campaign_id', campaigns.active)).data, table).toEqual([]);
    }
    expect((await client.from('campaigns').select('*').eq('id', campaigns.active)).data).toEqual([]);
  });
});

describe('BR-2 · inside the agency, each role does its own part', () => {
  it.each<Attempt>([
    ['cmd_campaign_submit', 'draft'],
    ['cmd_campaign_return', 'in_review', { p_note: REASON }],
    ['cmd_campaign_set_terms', 'in_review', { p_terms: worldTerms() }],
    ['cmd_campaign_publish_terms', 'approved', instructions],
    ['cmd_campaign_approve', 'in_review'],
    ['cmd_campaign_activate', 'approved'],
    ['cmd_campaign_pause', 'active', { p_reason: REASON }],
    ['cmd_campaign_complete', 'active'],
  ])('finance does not run campaigns: %s on one in %s is FORBIDDEN', async (...attempt) => {
    await refused(people.finance, attempt, 'FORBIDDEN');
  });

  it.each<Attempt>([
    ['cmd_funding_record', 'approved', payment()],
    ['cmd_funding_confirm', 'approved'],
    ['cmd_campaign_settle', 'completed'],
  ])('a campaign manager does not move money: %s on one in %s is FORBIDDEN', async (...attempt) => {
    await refused(people.manager, attempt, 'FORBIDDEN');
  });

  it.each<Attempt>([
    ['cmd_campaign_cancel', 'active', { p_reason: REASON }],
    ['cmd_campaign_cancel', 'paused', { p_reason: REASON }],
  ])('BR-2.10 a running campaign is cancelled by the agency owner alone: %s on one in %s is FORBIDDEN to a manager and to the client', async (...attempt) => {
    await refused(people.manager, attempt, 'FORBIDDEN');
    await refused(people.client, attempt, 'FORBIDDEN');
  });

  it('BR-8.4 the community role neither suspends nor reinstates a clipper; a campaign manager does', async () => {
    const { community, manager } = people;
    const clipper = await clipperPerson();
    const statusOf = async () => (await community.session.client.from('clipper_profiles').select('status').eq('user_id', clipper.id).single()).data?.status;
    expect(await refusal(community, 'cmd_clipper_suspend', { p_clipper: clipper.id, p_reason: REASON })).toBe('FORBIDDEN');
    expect(await statusOf()).toBe('approved');
    await as(manager, 'cmd_clipper_suspend', { p_clipper: clipper.id, p_reason: REASON });
    expect(await refusal(community, 'cmd_clipper_reinstate', { p_clipper: clipper.id })).toBe('FORBIDDEN');
    expect(await statusOf()).toBe('suspended');
    await as(manager, 'cmd_clipper_reinstate', { p_clipper: clipper.id });
    expect(await statusOf()).toBe('approved');
  });

  it.each<Attempt>([
    ['cmd_campaign_return', 'in_review', { p_note: REASON }],
    ['cmd_campaign_set_terms', 'in_review', { p_terms: worldTerms() }],
    ['cmd_campaign_approve', 'in_review'],
    ['cmd_campaign_activate', 'approved'],
    ['cmd_campaign_pause', 'active', { p_reason: REASON }],
  ])('and the client does none of the agency’s part on its own campaign: %s on one in %s is FORBIDDEN', async (...attempt) => {
    await refused(people.client, attempt, 'FORBIDDEN');
  });
});

describe('BR-8.1 · joining', () => {
  const join = (who: WorldPerson, id: string) => refusal(who, 'cmd_campaign_join', { p_campaign: id, p_terms_version: 1 });

  it.each(['applied', 'suspended', 'banned'] as const)('a clipper who is %s cannot join, and the campaign is not listed to them', async (status) => {
    const person = await clipperPerson(status);
    expect(await join(person, campaigns.active)).toBe('CLIPPER_NOT_APPROVED');
    expect((await person.session.client.from('clipper_campaigns').select('id')).data).toEqual([]);
    expect((await person.session.client.from('campaign_participants').select('id')).data).toEqual([]);
  });

  it('a clipper who was removed cannot come back, with any version', async () => {
    const clipper = await clipperPerson();
    const id = await at('joined', { clipper });
    await as(people.manager, 'cmd_campaign_remove_participant', { p_campaign: id, p_clipper: clipper.id, p_reason: REASON });
    expect(await join(clipper, id)).toBe('FORBIDDEN');
    const row = async () => (await clipper.session.client.from('campaign_participants').select('status').eq('campaign_id', id).single()).data;
    expect(await row()).toEqual({ status: 'removed' });
    // Leaving is no way round it.
    expect(await refusal(clipper, 'cmd_campaign_leave', { p_campaign: id })).toBe('NOT_FOUND');
    expect(await join(clipper, id)).toBe('FORBIDDEN');
    expect(await row()).toEqual({ status: 'removed' });
  });

  it('a campaign that is not running does not exist for somebody who is not in it', async () => {
    const newcomer = await clipperPerson();
    for (const state of ['draft', 'in_review', 'approved', 'paused', 'completed'] as const) expect(await join(newcomer, campaigns[state]), state).toBe('NOT_FOUND');
  });
});

describe('BR-8.3 · what a clipper who joined can read', () => {
  const read = async (query: string) => rest(await people.clipper.session.token(), query);

  it.each(['campaigns', 'funding_records', 'campaign_terms_versions', 'campaign_stats', 'campaign_state_events'])('no row of %s', async (table) => {
    expect(await read(`${table}?select=*`)).toMatchObject({ status: 200, body: [] });
  });

  it('neither the budget, nor the fee, nor anything else that is between the client and the agency', async () => {
    const view = await read(`clipper_campaigns?select=*&id=eq.${campaigns.active}`);
    const [row] = view.body as Record<string, unknown>[];
    expect(row).toMatchObject({ id: campaigns.active, joined: true, budget_remaining_pct: 100 });
    for (const column of clipperCampaignForbiddenColumns) {
      expect(Object.keys(row!)).not.toContain(column);
      // Asked for by name, it does not exist.
      expect((await read(`clipper_campaigns?select=${column}`)).status, column).toBe(400);
    }
    // The version of the instructions keeps the commercial terms in a column of its own.
    const terms = await read(`clipper_campaign_terms?select=*&campaign_id=eq.${campaigns.active}`);
    expect(terms.body).toHaveLength(1);
    expect(Object.keys((terms.body as object[])[0]!)).not.toContain('terms');
    expect((await read('clipper_campaign_terms?select=terms')).status).toBe(400);
  });

  it('nothing from the readers made for the agency and the client', async () => {
    for (const reader of ['campaign_content', 'campaign_timeline', 'campaign_participants_list']) expect(await as(people.clipper, reader, { p_campaign: campaigns.active }), reader).toEqual([]);
    expect(await as(people.clipper, 'campaign_funding', { p_campaign: campaigns.active })).toBeNull();
  });
});

describe('a client on hold', () => {
  it('its people read nothing and can do nothing, until the hold is lifted', async () => {
    const { manager } = people;
    const owner = await clientWithOwner();
    const id = await at('approved', { client: owner });
    const tables = ['campaigns', 'campaign_assets', 'campaign_terms_versions', 'campaign_state_events', 'funding_records', 'organizations'];
    const count = async () => Promise.all(tables.map(async (table) => (await owner.session.client.from(table).select('*')).data?.length));
    expect(await count()).toEqual([1, 1, 1, 3, 0, 1]);

    await as(manager, 'cmd_client_set_status', { p_org_id: owner.orgId, p_status: 'suspended', p_reason: REASON });
    expect(await count()).toEqual([0, 0, 0, 0, 0, 0]);
    for (const reader of ['campaign_content', 'campaign_timeline']) expect(await as(owner, reader, { p_campaign: id }), reader).toEqual([]);
    expect(await as(owner, 'campaign_funding', { p_campaign: id })).toBeNull();
    expect(await refusal(owner, 'cmd_campaign_cancel', { p_campaign: id, p_reason: REASON })).toBe('NOT_FOUND');
    expect(await refusal(owner, 'cmd_campaign_create_draft', { ...draftFields, p_org_id: owner.orgId })).toBe('NOT_FOUND');

    await as(manager, 'cmd_client_set_status', { p_org_id: owner.orgId, p_status: 'active', p_reason: null });
    expect(await count()).toEqual([1, 1, 1, 3, 0, 1]);
  });
});

describe('without a session', () => {
  it('the public key reads no table and no view of a campaign', async () => {
    const objects = ['campaigns', 'campaign_assets', 'campaign_participants', 'campaign_stats', 'campaign_terms_versions', 'campaign_state_events', 'clipper_campaigns', 'clipper_campaign_terms', 'files', 'funding_records'];
    for (const object of objects) expect((await rest(null, `${object}?select=*`)).code, object).toBe('42501');
  });

  it('and calls none of the functions of this module, with the right arguments or without', async () => {
    const call = async (name: string, args: object) => (await rest(null, `rpc/${name}`, { method: 'POST', body: JSON.stringify(args) })).code;
    // The arguments of each function, from the database itself, so that none is forgotten or misspelt.
    const { rows } = await stackPool().query<{ name: string; args: string[] | null }>(
      `select p.proname as name, p.proargnames[1:p.pronargs] as args from pg_proc p
        where p.pronamespace = 'public'::regnamespace and p.proname ~ '^(cmd_campaign|cmd_funding|cmd_client|cmd_clipper|cmd_file|cmd_run|campaign_|upload_|clipper_applications)'`,
    );
    expect(rows.length).toBeGreaterThan(30);
    for (const { name, args } of rows) expect(await call(name, Object.fromEntries((args ?? []).map((arg) => [arg, null]))), name).toBe('42501');
  });
});

describe('what only the server may call', () => {
  const calls: [string, () => Record<string, unknown>][] = [
    ['cmd_file_attest', () => ({ p_bucket: 'campaign-assets', p_path: `${campaigns.draft}/${randomUUID()}`, p_mime: 'image/png', p_size: 100 })],
    ['cmd_file_release', () => ({ p_bucket: 'campaign-assets', p_path: `${campaigns.draft}/${randomUUID()}` })],
    ['cmd_run_due_campaigns', () => ({})],
    ['upload_orphans', () => ({ p_older_than: '1 hour' })],
  ];
  it.each(calls)('%s is closed to every signed-in person, the agency owner included', async (name, args) => {
    expect(callable.service_role_only).toContain(name);
    for (const who of ['agencyOwner', 'manager', 'finance', 'client', 'clipper'] as const) expect(await refusal(people[who], name, args()), who).toBe('42501');
  });
});
