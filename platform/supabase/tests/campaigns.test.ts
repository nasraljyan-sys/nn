// Campaigns (migrations 0014–0017): content, the lifecycle of BUSINESS-RULES §2, joining (§8),
// clients, clipper decisions and funding. Every command is called as a signed-in person,
// the way the application calls it; test names carry the rule they prove.
import { afterAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { account, balance, closePool, key, one, reconcile, rolledBack } from './helpers';
import { actAs, actAsAnon, actAsSystem, buildWorld, type SessionOptions, type World } from './world';

afterAll(closePool);

type Db = pg.PoolClient;
type Who = keyof World['users'] | null;
type Outcome<T> = { ok: true; value: T } | { ok: false; code: string; detail?: string };

const AGENCY_STAFF = ['owner', 'manager', 'reviewer', 'finance', 'community'];

function inWorld(fn: (db: Db, world: World) => Promise<void>): Promise<void> {
  return rolledBack(async (db) => fn(db, await buildWorld(db)));
}

/** Calls a command as a persona and returns its result, or the code it raised. */
async function call<T = unknown>(db: Db, world: World, who: Who, sql: string, params: unknown[] = []): Promise<Outcome<T>> {
  await db.query('savepoint cmd');
  try {
    if (who === null) await actAsAnon(db);
    else {
      const session: SessionOptions = AGENCY_STAFF.includes(who) ? { aal: 'aal2' } : {};
      await actAs(db, world.users[who], session);
    }
    const { rows } = await db.query(`select ${sql} as value`, params);
    await actAsSystem(db);
    await db.query('release savepoint cmd');
    return { ok: true, value: rows[0]?.value as T };
  } catch (error) {
    await db.query('rollback to savepoint cmd');
    await actAsSystem(db);
    return { ok: false, code: (error as Error).message, detail: (error as { detail?: string }).detail };
  }
}

/** The same, for a call that must succeed. */
async function run<T = unknown>(db: Db, world: World, who: Who, sql: string, params: unknown[] = []): Promise<T> {
  const result = await call<T>(db, world, who, sql, params);
  if (!result.ok) throw new Error(`${sql} failed for ${who}: ${result.code} ${result.detail ?? ''}`);
  return result.value;
}

const fails = (code: string | RegExp) => expect.objectContaining({ ok: false, code: expect.stringMatching(code) });
const OK = expect.objectContaining({ ok: true });

/** Rows a persona can read, the way the Data API would return them. */
async function readAs<T = Record<string, unknown>>(db: Db, world: World, who: keyof World['users'], sql: string, params: unknown[] = []): Promise<T[]> {
  await actAs(db, world.users[who], AGENCY_STAFF.includes(who) ? { aal: 'aal2' } : {});
  const { rows } = await db.query(sql, params);
  await actAsSystem(db);
  return rows as T[];
}

const hoursFromNow = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
const status = async (db: Db, campaign: string) =>
  (await one<{ status: string }>(db, 'select status::text from public.campaigns where id = $1', [campaign])).status;

const CREATE = `public.cmd_campaign_create_draft($1, $2, $3, $4, $5, $6, $7::public.platform_t[], $8)`;
const draftParams = (org: string, over: Partial<Record<'title' | 'objective' | 'budget', unknown>> = {}) => [
  org,
  over.title ?? 'حملة بودكاست سديم',
  'Sadeem podcast',
  'objective' in over ? over.objective : 'نشر مقاطع من الموسم الثالث',
  'جمهور سعودي مهتم بالقهوة',
  'podcast',
  '{tiktok,youtube}',
  'budget' in over ? over.budget : 2_500_000,
];

const baseTerms = (over: Record<string, unknown> = {}) => ({
  pricing_model: 'cpm',
  rate_per_1000: 500,
  min_views: 1000,
  clip_cap: 50_000,
  rewards_budget: 2_000_000,
  fee_model: { type: 'percent', percent: 15 },
  starts_at: hoursFromNow(-1),
  ends_at: hoursFromNow(24 * 20),
  ...over,
});

const PUBLISH = `public.cmd_campaign_publish_terms($1, $2, $3, $4::jsonb, $5, $6::jsonb)`;
const instructions = 'استخدم المقاطع من الحلقات المرفقة فقط، وأضف الوسم المطلوب في الوصف.';

async function newDraft(db: Db, world: World, who: Who = 'ownerA', org?: string): Promise<string> {
  return run<string>(db, world, who, CREATE, draftParams(org ?? world.orgs.A));
}

async function inReview(db: Db, world: World, who: Who = 'ownerA'): Promise<string> {
  const campaign = await newDraft(db, world, who);
  await run(db, world, who, `public.cmd_campaign_add_link($1, 'https://example.test/episode-12', 'raw', 'الحلقة ١٢')`, [campaign]);
  await run(db, world, who, 'public.cmd_campaign_submit($1)', [campaign]);
  return campaign;
}

async function approved(db: Db, world: World, terms: Record<string, unknown> = {}): Promise<string> {
  const campaign = await inReview(db, world);
  await run(db, world, 'manager', 'public.cmd_campaign_set_terms($1, $2::jsonb)', [campaign, JSON.stringify(baseTerms(terms))]);
  await run(db, world, 'manager', PUBLISH, [campaign, instructions, null, JSON.stringify({ hashtags: ['سديم'], disclosure: true }), null, null]);
  await run(db, world, 'manager', 'public.cmd_campaign_approve($1)', [campaign]);
  return campaign;
}

/**
 * A file a person sent and attached, through the three commands. The stored object and the
 * server's word about it are written here the way storage and the application server would.
 */
async function attachedFile(db: Db, world: World, who: keyof World['users'], campaign: string): Promise<{ path: string; asset: string; file: string }> {
  const { path } = await run<{ path: string }>(db, world, who, `public.cmd_campaign_prepare_upload($1, 'image/png', 1000)`, [campaign]);
  await db.query(`insert into storage.objects (bucket_id, name, owner_id) values ('campaign-assets', $1, $2)`, [path, world.users[who]]);
  await db.query(`select public.cmd_file_attest('campaign-assets', $1, 'image/png', 900)`, [path]);
  const asset = await run<string>(db, world, who, `public.cmd_campaign_add_asset($1, $2, 'raw', 'episode.png')`, [campaign, path]);
  const { file_id: file } = await one<{ file_id: string }>(db, 'select file_id from public.campaign_assets where id = $1', [asset]);
  return { path, asset, file };
}

async function fund(db: Db, world: World, campaign: string): Promise<Record<string, unknown>> {
  const due = (await run<{ due: { total: number } }>(db, world, 'finance', 'public.campaign_funding($1)', [campaign])).due;
  await run(db, world, 'finance', `public.cmd_funding_record($1, $2, 'simulated', 'SIM-1', $3)`, [campaign, due.total, key('fund')]);
  return run<Record<string, unknown>>(db, world, 'finance', 'public.cmd_funding_confirm($1)', [campaign]);
}

async function active(db: Db, world: World, terms: Record<string, unknown> = {}): Promise<string> {
  const campaign = await approved(db, world, terms);
  await fund(db, world, campaign);
  await run(db, world, 'manager', 'public.cmd_campaign_activate($1)', [campaign]);
  return campaign;
}

const budgetAccount = (db: Db, campaign: string) => account(db, 'campaign_budget', { campaign });

/** Spends part of a campaign's budget the way the rewards engine will: budget → a clipper's pending balance. */
async function spend(db: Db, world: World, campaign: string, amount: number): Promise<void> {
  await db.query(`select internal.ledger_transfer('reward_accrued', $1, $2, $3, $4, true)`, [
    key('spend'),
    await budgetAccount(db, campaign),
    await account(db, 'clipper_pending', { clipper: world.users.clipperX }),
    amount,
  ]);
}

/** A clip in the campaign, inserted as the rewards module will; returns its id. */
async function clip(db: Db, world: World, campaign: string, clipStatus: string, submittedDaysAgo = 0): Promise<string> {
  const social = await one<{ id: string }>(db, `select id from public.social_accounts where clipper_id = $1 limit 1`, [world.users.clipperX]);
  const video = randomUUID();
  const row = await one<{ id: string }>(
    db,
    `insert into public.clips (campaign_id, clipper_id, social_account_id, platform, url, platform_video_id, terms_version, status, submitted_at)
     values ($1, $2, $3, 'tiktok', $4, $5, 1, $6::public.clip_status, now() - make_interval(days => $7)) returning id`,
    [campaign, world.users.clipperX, social.id, `https://www.tiktok.com/@h/video/${video}`, video, clipStatus, submittedDaysAgo],
  );
  return row.id;
}

// ─────────────────────────────────────────────────────────────────────────────
describe('BR-2 · starting a campaign', () => {
  it('BR-2.1 lets the client, an allowed member, or the agency on its behalf create a draft — and nobody else', async () => {
    await inWorld(async (db, world) => {
      const byOwner = await call<string>(db, world, 'ownerA', CREATE, draftParams(world.orgs.A));
      expect(byOwner).toEqual(OK);
      expect(await call(db, world, 'memberA', CREATE, draftParams(world.orgs.A))).toEqual(fails('FORBIDDEN'));
      await db.query(`update public.memberships set permissions = '{"request_campaign": true}' where id = $1`, [world.memberships.memberA]);
      expect(await call(db, world, 'memberA', CREATE, draftParams(world.orgs.A))).toEqual(OK);

      // The agency creates it for the client; the record says who did.
      const onBehalf = await run<string>(db, world, 'manager', CREATE, draftParams(world.orgs.A));
      const row = await one<{ created_by: string; managed_by: string; status: string; org_id: string }>(
        db, 'select created_by, managed_by, status::text, org_id from public.campaigns where id = $1', [onBehalf]);
      expect(row).toEqual({ created_by: world.users.manager, managed_by: world.users.manager, status: 'draft', org_id: world.orgs.A });
      const timeline = await readAs<{ actor_side: string; to_status: string }>(db, world, 'ownerA', 'select * from public.campaign_timeline($1)', [onBehalf]);
      expect(timeline).toMatchObject([{ kind: 'created', on_behalf: true, actor_side: 'agency', to_status: 'draft', actor_name: 'manager' }]);
      const own = await readAs(db, world, 'ownerA', 'select * from public.campaign_timeline($1)', [(byOwner as { value: string }).value]);
      expect(own).toMatchObject([{ kind: 'created', on_behalf: false, actor_side: 'brand', to_status: 'draft', actor_name: 'ownerA' }]);

      for (const who of ['reviewer', 'finance', 'community'] as const) {
        expect(await call(db, world, who, CREATE, draftParams(world.orgs.A))).toEqual(fails('FORBIDDEN'));
      }
      expect(await call(db, world, 'ownerB', CREATE, draftParams(world.orgs.A))).toEqual(fails('NOT_FOUND'));
      expect(await call(db, world, 'clipperX', CREATE, draftParams(world.orgs.A))).toEqual(fails('NOT_FOUND'));
      expect(await call(db, world, 'suspendedA', CREATE, draftParams(world.orgs.A))).toEqual(fails('UNAUTHENTICATED'));
      expect(await call(db, world, null, CREATE, draftParams(world.orgs.A))).toEqual(fails(/UNAUTHENTICATED|permission denied/));
      // A campaign belongs to a client, never to the agency itself.
      expect(await call(db, world, 'manager', CREATE, draftParams(world.orgs.agency))).toEqual(fails('NOT_FOUND'));
      expect(await call(db, world, 'ownerA', CREATE, draftParams(world.orgs.A, { title: '  ' }))).toEqual(fails('VALIDATION_FAILED'));
      expect(await call(db, world, 'ownerA', CREATE, draftParams(world.orgs.A, { budget: -5 }))).toEqual(fails('VALIDATION_FAILED'));
    });
  });

  it('BR-2.1 sends a draft for review only when it has an objective, a budget in mind and raw content', async () => {
    await inWorld(async (db, world) => {
      const campaign = await run<string>(db, world, 'ownerA', CREATE, draftParams(world.orgs.A, { objective: null, budget: null }));
      const empty = await call(db, world, 'ownerA', 'public.cmd_campaign_submit($1)', [campaign]);
      expect(empty).toMatchObject({ ok: false, code: 'CAMPAIGN_INCOMPLETE', detail: 'objective,requested_budget,raw_content' });

      await run(db, world, 'ownerA', `public.cmd_campaign_update_draft($1, $2, $3, $4, $5, $6, $7::public.platform_t[], $8)`,
        [campaign, ...draftParams(world.orgs.A).slice(1)]);
      // A brief is not raw content.
      await run(db, world, 'ownerA', `public.cmd_campaign_add_link($1, 'https://example.test/brief', 'brief', null)`, [campaign]);
      expect(await call(db, world, 'ownerA', 'public.cmd_campaign_submit($1)', [campaign])).toMatchObject({ detail: 'raw_content' });
      await run(db, world, 'ownerA', `public.cmd_campaign_add_link($1, 'https://example.test/episode', 'raw', 'الحلقة')`, [campaign]);

      expect(await call(db, world, 'memberA', 'public.cmd_campaign_submit($1)', [campaign])).toEqual(fails('FORBIDDEN'));
      expect(await call(db, world, 'ownerB', 'public.cmd_campaign_submit($1)', [campaign])).toEqual(fails('NOT_FOUND'));
      await run(db, world, 'ownerA', 'public.cmd_campaign_submit($1)', [campaign]);
      expect(await status(db, campaign)).toBe('in_review');
      expect(await call(db, world, 'ownerA', 'public.cmd_campaign_submit($1)', [campaign])).toEqual(fails('INVALID_STATE'));
      // Once sent, the request is not edited by the client any more.
      expect(await call(db, world, 'ownerA', `public.cmd_campaign_update_draft($1, $2, $3, $4, $5, $6, $7::public.platform_t[], $8)`,
        [campaign, ...draftParams(world.orgs.A).slice(1)])).toEqual(fails('INVALID_STATE'));

      // The campaign managers and the owner are told; the person who sent it is not.
      const told = await db.query(
        `select l.label from public.notifications n join test_world.labels l on l.id = n.user_id
          where n.kind = 'campaign.submitted' order by 1`);
      expect(told.rows.map((r) => r.label)).toEqual(['manager', 'owner']);
    });
  });

  it('BR-2.2 returns a campaign to the client only with a written note, and only by a campaign manager', async () => {
    await inWorld(async (db, world) => {
      const campaign = await inReview(db, world);
      expect(await call(db, world, 'manager', 'public.cmd_campaign_return($1, $2)', [campaign, ' '])).toEqual(fails('REASON_REQUIRED'));
      expect(await call(db, world, 'ownerA', 'public.cmd_campaign_return($1, $2)', [campaign, 'ملاحظة'])).toEqual(fails('FORBIDDEN'));
      expect(await call(db, world, 'reviewer', 'public.cmd_campaign_return($1, $2)', [campaign, 'ملاحظة'])).toEqual(fails('FORBIDDEN'));
      await run(db, world, 'manager', 'public.cmd_campaign_return($1, $2)', [campaign, 'نحتاج رابط الحلقة كاملة']);
      const row = await one<{ status: string; status_reason: string }>(db, 'select status::text, status_reason from public.campaigns where id = $1', [campaign]);
      expect(row).toEqual({ status: 'draft', status_reason: 'نحتاج رابط الحلقة كاملة' });
      const told = await one<{ n: number }>(db, `select count(*)::int as n from public.notifications where kind = 'campaign.returned' and user_id = $1`, [world.users.ownerA]);
      expect(told.n).toBe(1);
      // The client reads the note in the campaign's history, and may send the campaign again.
      const timeline = await readAs<{ reason: string | null }>(db, world, 'ownerA', 'select * from public.campaign_timeline($1)', [campaign]);
      expect(timeline.at(-1)).toMatchObject({ kind: 'state', from_status: 'in_review', to_status: 'draft', reason: 'نحتاج رابط الحلقة كاملة', actor_side: 'agency' });
      await run(db, world, 'ownerA', 'public.cmd_campaign_submit($1)', [campaign]);
    });
  });
});

describe('BR-2 · commercial terms and approval', () => {
  it('BR-6.22 computes the agency fee from each of the three fee models', async () => {
    await inWorld(async (db, world) => {
      const campaign = await inReview(db, world);
      const fee = async (model: unknown) =>
        (await run<{ fee_amount: number }>(db, world, 'manager', 'public.cmd_campaign_set_terms($1, $2::jsonb)',
          [campaign, JSON.stringify(baseTerms({ fee_model: model }))])).fee_amount;
      expect(await fee({ type: 'percent', percent: 15 })).toBe(300_000);
      expect(await fee({ type: 'percent', percent: 12.5 })).toBe(250_000);
      expect(await fee({ type: 'fixed', amount: 420_000 })).toBe(420_000);
      expect(await fee({ type: 'percent_min', percent: 10, minimum: 350_000 })).toBe(350_000);
      expect(await fee({ type: 'percent_min', percent: 30, minimum: 350_000 })).toBe(600_000);
      for (const bad of [null, {}, { type: 'percent' }, { type: 'percent', percent: 101 }, { type: 'fixed', amount: -1 }, { type: 'percent_min', percent: 10 }, { type: 'other' }, { type: 'percent', percent: 'x' }]) {
        expect(await call(db, world, 'manager', 'public.cmd_campaign_set_terms($1, $2::jsonb)',
          [campaign, JSON.stringify(baseTerms({ fee_model: bad }))])).toEqual(fails('VALIDATION_FAILED'));
      }
    });
  });

  it('accepts terms only from a campaign manager, only in review, and only when they make sense', async () => {
    await inWorld(async (db, world) => {
      const campaign = await inReview(db, world);
      const set = (who: Who, terms: Record<string, unknown>) =>
        call(db, world, who, 'public.cmd_campaign_set_terms($1, $2::jsonb)', [campaign, JSON.stringify(terms)]);
      expect(await set('ownerA', baseTerms())).toEqual(fails('FORBIDDEN'));
      expect(await set('finance', baseTerms())).toEqual(fails('FORBIDDEN'));
      expect(await set('clipperX', baseTerms())).toEqual(fails('NOT_FOUND'));
      for (const bad of [
        baseTerms({ pricing_model: 'auction' }),
        baseTerms({ rate_per_1000: null }), // cpm needs a rate
        baseTerms({ pricing_model: 'fixed' }), // fixed needs a fixed reward
        baseTerms({ pricing_model: 'hybrid' }), // hybrid needs both
        baseTerms({ rewards_budget: 0 }),
        baseTerms({ ends_at: hoursFromNow(-2) }),
        baseTerms({ starts_at: hoursFromNow(48), ends_at: hoursFromNow(24) }),
        baseTerms({ close_submissions_pct: 0 }),
        baseTerms({ hold_days: -1 }),
        baseTerms({ min_views: -1 }),
        baseTerms({ clip_cap: 'many' }),
        baseTerms({ starts_at: 'tomorrow' }),
      ]) {
        expect(await set('manager', bad)).toEqual(fails('VALIDATION_FAILED'));
      }
      expect(await set('manager', baseTerms({ pricing_model: 'hybrid', fixed_reward: 2000 }))).toEqual(OK);
      expect(await set('owner', baseTerms({ pricing_model: 'fixed', rate_per_1000: 999, fixed_reward: 3000 }))).toEqual(OK);
      const row = await one<Record<string, unknown>>(
        db, `select pricing_model::text, rate_per_1000, fixed_reward, close_submissions_pct::float, earning_window_days, hold_days, client_can_review
               from public.campaigns where id = $1`, [campaign]);
      // A rate that the pricing model does not use is not kept; empty settings come from the agency's settings.
      expect(row).toEqual({ pricing_model: 'fixed', rate_per_1000: null, fixed_reward: 3000, close_submissions_pct: 90, earning_window_days: 30, hold_days: 3, client_can_review: false });
    });
  });

  it('BR-2.3 approves only complete terms with published instructions, and then freezes them', async () => {
    await inWorld(async (db, world) => {
      const campaign = await inReview(db, world);
      expect(await call(db, world, 'manager', 'public.cmd_campaign_approve($1)', [campaign]))
        .toMatchObject({ code: 'TERMS_INCOMPLETE', detail: 'commercial_terms,instructions' });
      await run(db, world, 'manager', 'public.cmd_campaign_set_terms($1, $2::jsonb)', [campaign, JSON.stringify(baseTerms())]);
      expect(await call(db, world, 'manager', 'public.cmd_campaign_approve($1)', [campaign])).toMatchObject({ detail: 'instructions' });
      await run(db, world, 'manager', PUBLISH, [campaign, instructions, null, '{}', null, null]);
      expect(await call(db, world, 'ownerA', 'public.cmd_campaign_approve($1)', [campaign])).toEqual(fails('FORBIDDEN'));
      expect(await call(db, world, 'reviewer', 'public.cmd_campaign_approve($1)', [campaign])).toEqual(fails('FORBIDDEN'));
      await run(db, world, 'manager', 'public.cmd_campaign_approve($1)', [campaign]);
      expect(await status(db, campaign)).toBe('approved');

      expect(await call(db, world, 'manager', 'public.cmd_campaign_set_terms($1, $2::jsonb)', [campaign, JSON.stringify(baseTerms())])).toEqual(fails('INVALID_STATE'));
      // … and the table itself refuses, whoever asks and however.
      for (const change of ['rewards_budget = 9', 'fee_amount = 1', `fee_model = '{"type":"fixed","amount":1}'`, `pricing_model = 'fixed', fixed_reward = 5`, 'rate_per_1000 = 1', 'clip_cap = 1', 'min_views = 5']) {
        await db.query('savepoint frozen');
        await expect(db.query(`update public.campaigns set ${change} where id = $1`, [campaign])).rejects.toThrow('TERMS_FROZEN');
        await db.query('rollback to savepoint frozen');
      }
      const told = await db.query(
        `select l.label, n.kind from public.notifications n join test_world.labels l on l.id = n.user_id
          where n.kind in ('campaign.approved', 'campaign.awaiting_funding') order by 1`);
      expect(told.rows).toEqual([
        { label: 'finance', kind: 'campaign.awaiting_funding' },
        { label: 'owner', kind: 'campaign.awaiting_funding' },
        { label: 'ownerA', kind: 'campaign.approved' },
      ]);
    });
  });

  it('BR-2.3 gives the approved version of the instructions the approved prices, even when it was published first', async () => {
    await inWorld(async (db, world) => {
      const campaign = await inReview(db, world);
      const setTerms = (over: Record<string, unknown>) =>
        run(db, world, 'manager', 'public.cmd_campaign_set_terms($1, $2::jsonb)', [campaign, JSON.stringify(baseTerms(over))]);
      await setTerms({ rate_per_1000: 300 });
      await run(db, world, 'manager', PUBLISH, [campaign, instructions, null, '{"disclosure": true}', null, null]);
      await setTerms({ rate_per_1000: 650, clip_cap: 40_000 }); // the prices change after the instructions were published
      const version = () => one<Record<string, unknown>>(db,
        `select terms ->> 'rate_per_1000' as rate, terms ->> 'clip_cap' as cap, terms ->> 'fee_amount' as fee, body_ar, requirements
           from public.campaign_terms_versions where campaign_id = $1 and version = 1`, [campaign]);
      expect(await version()).toMatchObject({ rate: '300', cap: '50000' });

      // Nothing else about a version changes, in review or ever; a version is not deleted either.
      const refused = async (sql: string) => {
        await db.query('savepoint version');
        await expect(db.query(sql, [campaign]), sql).rejects.toThrow('IMMUTABLE_RECORD');
        await db.query('rollback to savepoint version');
      };
      for (const change of [`body_ar = 'تعليمات أخرى تماماً'`, `requirements = '{"disclosure": false}'`, 'version = 7',
                            `terms = '{}', change_note = 'تعديل'`, `published_at = now() - interval '1 day'`]) {
        await refused(`update public.campaign_terms_versions set ${change} where campaign_id = $1`);
      }
      await refused('delete from public.campaign_terms_versions where campaign_id = $1');

      await run(db, world, 'manager', 'public.cmd_campaign_approve($1)', [campaign]);
      expect(await version()).toEqual({ rate: '650', cap: '40000', fee: '300000', body_ar: instructions, requirements: { disclosure: true } });
      // Once approved, the snapshot is as fixed as the rest of the version.
      await refused(`update public.campaign_terms_versions set terms = '{"rate_per_1000": 1}' where campaign_id = $1`);
      expect(await version()).toMatchObject({ rate: '650' });
    });
  });

  it('BR-4.7 keeps the audience condition with the terms, in words, and shows it to clippers', async () => {
    await inWorld(async (db, world) => {
      const campaign = await inReview(db, world);
      const setTerms = (over: Record<string, unknown>) =>
        call(db, world, 'manager', 'public.cmd_campaign_set_terms($1, $2::jsonb)', [campaign, JSON.stringify(baseTerms(over))]);
      const stored = () => one<{ rule: unknown; type: string | null }>(db,
        'select audience_rule as rule, jsonb_typeof(audience_rule) as type from public.campaigns where id = $1', [campaign]);
      expect(await setTerms({ audience_rule: 'س'.repeat(501) })).toEqual(fails('VALIDATION_FAILED'));
      expect(await setTerms({ audience_rule: { country: 'SA' } })).toEqual(fails('VALIDATION_FAILED')); // words, not a structure
      expect(await setTerms({ audience_rule: 50 })).toEqual(fails('VALIDATION_FAILED'));
      expect(await setTerms({ audience_rule: '  نصف المشاهدات على الأقل من السعودية  ' })).toEqual(OK);
      expect(await stored()).toEqual({ rule: 'نصف المشاهدات على الأقل من السعودية', type: 'string' });
      expect(await setTerms({ audience_rule: 'س'.repeat(500) })).toEqual(OK);
      // Leaving it out, or empty, means the campaign has none.
      expect(await setTerms({})).toEqual(OK);
      expect(await stored()).toEqual({ rule: null, type: null });
      expect(await setTerms({ audience_rule: 'شرط' })).toEqual(OK);
      expect(await setTerms({ audience_rule: '   ' })).toEqual(OK);
      expect(await stored()).toEqual({ rule: null, type: null });
      expect(await setTerms({ audience_rule: null })).toEqual(OK);

      const running = await active(db, world, { audience_rule: 'نصف المشاهدات على الأقل من السعودية' });
      const shown = await readAs(db, world, 'clipperX', 'select audience_rule from public.clipper_campaigns where id = $1', [running]);
      expect(shown).toEqual([{ audience_rule: 'نصف المشاهدات على الأقل من السعودية' }]);
    });
  });

  it('BR-2.12 changes prices and limits only through a new version of the instructions, leaving earlier versions untouched', async () => {
    await inWorld(async (db, world) => {
      const campaign = await active(db, world);
      const submittedBefore = await clip(db, world, campaign, 'approved');

      const publish = (who: Who, note: string | null, changes: unknown, body = instructions) =>
        call<number>(db, world, who, PUBLISH, [campaign, body, null, '{"disclosure": true}', note, changes === null ? null : JSON.stringify(changes)]);
      expect(await publish('manager', null, { rate_per_1000: 700 })).toEqual(fails('REASON_REQUIRED'));
      expect(await publish('ownerA', 'سبب', { rate_per_1000: 700 })).toEqual(fails('FORBIDDEN'));
      expect(await publish('manager', 'سبب', { rewards_budget: 1 })).toEqual(fails('VALIDATION_FAILED')); // the budget is not a price
      expect(await publish('manager', 'سبب', { fixed_reward: 100 })).toEqual(fails('VALIDATION_FAILED')); // not part of cpm pricing
      expect(await publish('manager', 'سبب', { rate_per_1000: 0 })).toEqual(fails('VALIDATION_FAILED'));
      expect(await publish('manager', 'سبب', null, 'قصير')).toEqual(fails('VALIDATION_FAILED'));

      const version = await publish('manager', 'رفع السعر بعد أسبوع ضعيف', { rate_per_1000: 700, clip_cap: null, min_views: 2000 });
      expect(version).toEqual({ ok: true, value: 2 });
      const now = await one<Record<string, unknown>>(db, 'select rate_per_1000, clip_cap, min_views, current_terms_version from public.campaigns where id = $1', [campaign]);
      expect(now).toEqual({ rate_per_1000: 700, clip_cap: null, min_views: 2000, current_terms_version: 2 });

      const versions = await db.query(
        `select version, terms ->> 'rate_per_1000' as rate, terms ->> 'clip_cap' as cap, change_note
           from public.campaign_terms_versions where campaign_id = $1 order by version`, [campaign]);
      expect(versions.rows).toEqual([
        { version: 1, rate: '500', cap: '50000', change_note: null },
        { version: 2, rate: '700', cap: null, change_note: 'رفع السعر بعد أسبوع ضعيف' },
      ]);
      // The clip submitted earlier still points at the version, and so the price, it was submitted under.
      const earlier = await one<{ terms_version: number }>(db, 'select terms_version from public.clips where id = $1', [submittedBefore]);
      expect(earlier.terms_version).toBe(1);
      // Clippers in the campaign are told that the instructions changed.
      await db.query(`insert into public.campaign_participants (campaign_id, clipper_id, accepted_terms_version) values ($1, $2, 2)`, [campaign, world.users.clipperY]);
      await publish('manager', 'توضيح', null);
      const told = await one<{ n: number }>(db, `select count(*)::int as n from public.notifications where kind = 'campaign.terms_updated' and user_id = $1`, [world.users.clipperY]);
      expect(told.n).toBe(1);
    });
  });
});

describe('BR-2 · funding and running', () => {
  it('BR-2.4 activates only a fully funded campaign whose start date has come, and only by a campaign manager', async () => {
    await inWorld(async (db, world) => {
      const campaign = await approved(db, world);
      const activate = (who: Who) => call(db, world, who, 'public.cmd_campaign_activate($1)', [campaign]);
      expect(await activate('manager')).toEqual(fails('CAMPAIGN_NOT_FUNDED'));

      // Money received but not yet allocated to the campaign is not funding.
      await run(db, world, 'finance', `public.cmd_funding_record($1, 2300000, 'simulated', null, $2)`, [campaign, key('fund')]);
      expect(await activate('manager')).toEqual(fails('CAMPAIGN_NOT_FUNDED'));
      await run(db, world, 'finance', 'public.cmd_funding_confirm($1)', [campaign]);

      expect(await activate('finance')).toEqual(fails('FORBIDDEN'));
      expect(await activate('ownerA')).toEqual(fails('FORBIDDEN'));
      await db.query(`update public.campaigns set starts_at = now() + interval '2 days' where id = $1`, [campaign]);
      expect(await activate('manager')).toEqual(fails('CAMPAIGN_NOT_STARTED'));
      await db.query(`update public.campaigns set starts_at = now() - interval '3 days', ends_at = now() - interval '1 hour' where id = $1`, [campaign]);
      expect(await activate('manager')).toEqual(fails('CAMPAIGN_ENDED'));
      await db.query(`update public.campaigns set ends_at = now() + interval '9 days' where id = $1`, [campaign]);
      expect(await activate('manager')).toEqual(OK);
      expect(await status(db, campaign)).toBe('active');
      // Open to approved clippers from this moment.
      expect((await readAs(db, world, 'clipperY', 'select id from public.clipper_campaigns where id = $1', [campaign])).length).toBe(1);
      expect((await readAs(db, world, 'applicantZ', 'select id from public.clipper_campaigns where id = $1', [campaign])).length).toBe(0);
    });
  });

  it('BR-2.5, BR-2.6 pauses with a written reason and resumes, by the agency only', async () => {
    await inWorld(async (db, world) => {
      const campaign = await active(db, world);
      expect(await call(db, world, 'manager', 'public.cmd_campaign_pause($1, $2)', [campaign, ''])).toEqual(fails('REASON_REQUIRED'));
      expect(await call(db, world, 'ownerA', 'public.cmd_campaign_pause($1, $2)', [campaign, 'سبب وجيه'])).toEqual(fails('FORBIDDEN'));
      expect(await call(db, world, 'manager', 'public.cmd_campaign_resume($1)', [campaign])).toEqual(fails('INVALID_STATE'));
      await run(db, world, 'manager', 'public.cmd_campaign_pause($1, $2)', [campaign, 'مراجعة شكوى على المحتوى']);
      expect(await status(db, campaign)).toBe('paused');
      // A paused campaign is not offered to clippers who are not in it.
      expect((await readAs(db, world, 'clipperY', 'select id from public.clipper_campaigns where id = $1', [campaign])).length).toBe(0);
      expect(await call(db, world, 'ownerA', 'public.cmd_campaign_resume($1)', [campaign])).toEqual(fails('FORBIDDEN'));
      await run(db, world, 'owner', 'public.cmd_campaign_resume($1)', [campaign]);
      expect(await status(db, campaign)).toBe('active');
    });
  });

  it('BR-2.11 lets the client ask for a pause without pausing; the campaign manager decides', async () => {
    await inWorld(async (db, world) => {
      const campaign = await active(db, world);
      expect(await call(db, world, 'ownerA', 'public.cmd_campaign_request_pause($1, $2)', [campaign, ''])).toEqual(fails('REASON_REQUIRED'));
      expect(await call(db, world, 'memberA', 'public.cmd_campaign_request_pause($1, $2)', [campaign, 'سبب وجيه'])).toEqual(fails('FORBIDDEN'));
      expect(await call(db, world, 'manager', 'public.cmd_campaign_request_pause($1, $2)', [campaign, 'سبب وجيه'])).toEqual(fails('FORBIDDEN'));
      await run(db, world, 'ownerA', 'public.cmd_campaign_request_pause($1, $2)', [campaign, 'نراجع المنتج قبل المتابعة']);
      expect(await status(db, campaign)).toBe('active'); // a request, not a transition
      const asked = await one<{ note: string; by: string }>(db, 'select pause_request_note as note, pause_requested_by as by from public.campaigns where id = $1', [campaign]);
      expect(asked).toEqual({ note: 'نراجع المنتج قبل المتابعة', by: world.users.ownerA });
      const told = await one<{ n: number }>(db, `select count(*)::int as n from public.notifications where kind = 'campaign.pause_requested' and user_id = $1`, [world.users.manager]);
      expect(told.n).toBe(1);

      expect(await call(db, world, 'ownerA', 'public.cmd_campaign_dismiss_pause_request($1)', [campaign])).toEqual(fails('FORBIDDEN'));
      await run(db, world, 'manager', 'public.cmd_campaign_dismiss_pause_request($1)', [campaign]);
      expect(await call(db, world, 'manager', 'public.cmd_campaign_dismiss_pause_request($1)', [campaign])).toEqual(fails('INVALID_STATE'));

      await run(db, world, 'ownerA', 'public.cmd_campaign_request_pause($1, $2)', [campaign, 'مرة أخرى']);
      await run(db, world, 'manager', 'public.cmd_campaign_pause($1, $2)', [campaign, 'بطلب العميل']);
      const cleared = await one<{ at: string | null }>(db, 'select pause_requested_at as at from public.campaigns where id = $1', [campaign]);
      expect(cleared.at).toBeNull();
      // Only a running campaign can be asked to pause.
      expect(await call(db, world, 'ownerA', 'public.cmd_campaign_request_pause($1, $2)', [campaign, 'سبب وجيه'])).toEqual(fails('INVALID_STATE'));
    });
  });

  it('BR-2.7 completes a campaign by hand, at its end date, or when the budget is used up — and records which', async () => {
    await inWorld(async (db, world) => {
      const byHand = await active(db, world);
      expect(await call(db, world, 'ownerA', 'public.cmd_campaign_complete($1)', [byHand])).toEqual(fails('FORBIDDEN'));
      await run(db, world, 'manager', 'public.cmd_campaign_complete($1)', [byHand]);
      expect(await call(db, world, 'manager', 'public.cmd_campaign_complete($1)', [byHand])).toEqual(fails('INVALID_STATE'));

      const ended = await active(db, world);
      await run(db, world, 'manager', 'public.cmd_campaign_pause($1, $2)', [ended, 'إيقاف قبل النهاية']);
      await db.query(`update public.campaigns set starts_at = now() - interval '9 days', ends_at = now() - interval '1 minute' where id = $1`, [ended]);
      const exhausted = await active(db, world);
      await spend(db, world, exhausted, 2_000_000);
      const running = await active(db, world);

      // World campaigns A (active) and B (paused) have not ended and were never funded: untouched.
      const first = await one<{ n: number }>(db, 'select internal.campaigns_run_due() as n');
      expect(first.n).toBe(2);
      const second = await one<{ n: number }>(db, 'select internal.campaigns_run_due() as n');
      expect(second.n).toBe(0); // running it again changes nothing

      const rows = await db.query(
        `select id, status::text, completion_reason, completed_at is not null as stamped, submissions_closed_at is not null as closed
           from public.campaigns where id = any ($1)`, [[byHand, ended, exhausted, running]]);
      const by = Object.fromEntries(rows.rows.map((r) => [r.id, r]));
      expect(by[byHand]).toMatchObject({ status: 'completed', completion_reason: 'manual', stamped: true, closed: true });
      expect(by[ended]).toMatchObject({ status: 'completed', completion_reason: 'ended', closed: true });
      expect(by[exhausted]).toMatchObject({ status: 'completed', completion_reason: 'budget_exhausted', closed: true });
      expect(by[running]).toMatchObject({ status: 'active', completion_reason: null, closed: false });
      // The automatic ones have no person behind them.
      const event = await one<{ actor_id: string | null; reason: string }>(db, `select actor_id, reason from public.campaign_state_events where campaign_id = $1 and to_status = 'completed'`, [ended]);
      expect(event).toEqual({ actor_id: null, reason: 'ended' });
      // A campaign past its end date cannot be resumed or joined even before the task runs.
      const late = await active(db, world);
      await run(db, world, 'manager', 'public.cmd_campaign_pause($1, $2)', [late, 'إيقاف قبل النهاية']);
      await db.query(`update public.campaigns set starts_at = now() - interval '9 days', ends_at = now() - interval '1 minute' where id = $1`, [late]);
      expect(await call(db, world, 'manager', 'public.cmd_campaign_resume($1)', [late])).toEqual(fails('CAMPAIGN_ENDED'));
    });
  });

  it('BR-2.13 stops taking new clips once the set share of the budget is spent, while the campaign stays active', async () => {
    await inWorld(async (db, world) => {
      const campaign = await active(db, world, { close_submissions_pct: 90 });
      await run(db, world, 'clipperX', 'public.cmd_campaign_join($1, 1)', [campaign]);
      await spend(db, world, campaign, 1_799_999);
      await db.query('select internal.campaigns_run_due()');
      expect((await one<{ closed: boolean }>(db, 'select submissions_closed_at is not null as closed from public.campaigns where id = $1', [campaign])).closed).toBe(false);

      await spend(db, world, campaign, 1); // exactly 90 %
      await db.query('select internal.campaigns_run_due()');
      const row = await one<{ status: string; closed: boolean }>(db, 'select status::text, submissions_closed_at is not null as closed from public.campaigns where id = $1', [campaign]);
      expect(row).toEqual({ status: 'active', closed: true }); // closed to new clips, still counting what was submitted

      // Nobody new comes in; those already in keep their place and can still accept updated instructions.
      expect(await call(db, world, 'clipperY', 'public.cmd_campaign_join($1, 1)', [campaign])).toEqual(fails('CAMPAIGN_CLOSED'));
      expect(await call(db, world, 'clipperX', 'public.cmd_campaign_join($1, 1)', [campaign])).toEqual(OK);
      const shown = await readAs<{ budget_remaining_pct: number }>(db, world, 'clipperX', 'select budget_remaining_pct from public.clipper_campaigns where id = $1', [campaign]);
      expect(shown).toEqual([{ budget_remaining_pct: 10 }]);
      // The client reads in the campaign's history that it happened, and that nobody did it by hand.
      const history = await readAs(db, world, 'ownerA', 'select * from public.campaign_timeline($1)', [campaign]);
      expect(history.at(-1)).toMatchObject({ kind: 'submissions_closed', actor_side: 'system', actor_name: null });
    });
  });
});

describe('BR-2 · ending a campaign', () => {
  it('BR-2.9 cancels before the campaign runs, with a reason, and returns any funding in full', async () => {
    await inWorld(async (db, world) => {
      const draft = await newDraft(db, world);
      expect(await call(db, world, 'ownerA', 'public.cmd_campaign_cancel($1, $2)', [draft, null])).toEqual(fails('REASON_REQUIRED'));
      expect(await call(db, world, 'memberA', 'public.cmd_campaign_cancel($1, $2)', [draft, 'سبب وجيه'])).toEqual(fails('FORBIDDEN'));
      expect(await call(db, world, 'ownerB', 'public.cmd_campaign_cancel($1, $2)', [draft, 'سبب وجيه'])).toEqual(fails('NOT_FOUND'));
      await run(db, world, 'ownerA', 'public.cmd_campaign_cancel($1, $2)', [draft, 'تغيّرت الخطة']);
      expect(await status(db, draft)).toBe('cancelled');
      expect(await call(db, world, 'ownerA', 'public.cmd_campaign_cancel($1, $2)', [draft, 'تغيّرت الخطة'])).toEqual(fails('INVALID_STATE'));

      const reviewing = await inReview(db, world);
      await run(db, world, 'manager', 'public.cmd_campaign_cancel($1, $2)', [reviewing, 'المحتوى لا يناسب']);
      expect(await status(db, reviewing)).toBe('cancelled');

      // Funded and approved, then cancelled by the client: rewards, fee and VAT all come back.
      await db.query(`update public.settings set value = '"full"' where key = 'vat_base'`);
      const funded = await approved(db, world);
      const paid = await fund(db, world, funded);
      expect(paid).toMatchObject({ rewards: 2_000_000, fee: 300_000, vat: 345_000, total: 2_645_000 });
      const refundable = await account(db, 'client_refundable', { org: world.orgs.A });
      const before = await balance(db, refundable);
      await run(db, world, 'ownerA', 'public.cmd_campaign_cancel($1, $2)', [funded, 'أُجّل الإطلاق']);
      expect(await balance(db, refundable)).toBe(before + 2_645_000);
      expect(await balance(db, await budgetAccount(db, funded))).toBe(0);
      expect(await balance(db, await account(db, 'agency_fees'))).toBe(0);
      expect(await balance(db, await account(db, 'vat_payable'))).toBe(0);
      expect(await reconcile(db)).toEqual([]);
      // A cancelled campaign cannot be funded or activated again.
      expect(await call(db, world, 'finance', 'public.cmd_funding_confirm($1)', [funded])).toEqual(fails('INVALID_STATE'));
      expect(await call(db, world, 'manager', 'public.cmd_campaign_activate($1)', [funded])).toEqual(fails('INVALID_STATE'));
      // The history ends with the cancellation and the money coming back; the amount is for those who see billing.
      const ending = (who: keyof World['users']) =>
        readAs<Record<string, unknown>>(db, world, who, 'select kind, to_status::text, reason, amount, simulated, actor_name, actor_side from public.campaign_timeline($1)', [funded])
          .then((rows) => rows.slice(-2));
      expect(await ending('billingA')).toEqual([
        { kind: 'state', to_status: 'cancelled', reason: 'أُجّل الإطلاق', amount: null, simulated: null, actor_name: 'ownerA', actor_side: 'brand' },
        { kind: 'funding_refunded', to_status: null, reason: null, amount: 2_645_000, simulated: true, actor_name: 'ownerA', actor_side: 'brand' },
      ]);
      expect((await ending('memberA'))[1]).toMatchObject({ kind: 'funding_refunded', amount: null, simulated: true });
    });
  });

  it('BR-2.9 also returns money that was received for the campaign but not yet allocated', async () => {
    await inWorld(async (db, world) => {
      const campaign = await approved(db, world);
      await run(db, world, 'finance', `public.cmd_funding_record($1, 900000, 'simulated', null, $2)`, [campaign, key('fund')]);
      const refundable = await account(db, 'client_refundable', { org: world.orgs.A });
      const before = await balance(db, refundable);
      await run(db, world, 'manager', 'public.cmd_campaign_cancel($1, $2)', [campaign, 'لم يكتمل التمويل']);
      expect(await balance(db, refundable)).toBe(before + 900_000);
      expect(await reconcile(db)).toEqual([]);
    });
  });

  it('BR-2.10 lets only the agency owner cancel a running campaign; what is left is settled afterwards', async () => {
    await inWorld(async (db, world) => {
      const campaign = await active(db, world);
      await spend(db, world, campaign, 500_000); // clippers have earned this much
      const cancel = (who: Who) => call(db, world, who, 'public.cmd_campaign_cancel($1, $2)', [campaign, 'مخالفة من العميل للاتفاق']);
      expect(await cancel('manager')).toEqual(fails('FORBIDDEN'));
      expect(await cancel('ownerA')).toEqual(fails('FORBIDDEN'));
      expect(await cancel('owner')).toEqual(OK);
      const row = await one<{ status: string; closed: boolean }>(db, 'select status::text, submissions_closed_at is not null as closed from public.campaigns where id = $1', [campaign]);
      expect(row).toEqual({ status: 'cancelled', closed: true });
      // What clippers earned stays theirs.
      expect(await balance(db, await account(db, 'clipper_pending', { clipper: world.users.clipperX }))).toBe(500_000);

      const refundable = await account(db, 'client_refundable', { org: world.orgs.A });
      const before = await balance(db, refundable);
      const settled = await run<{ returned_to_client: number }>(db, world, 'finance', 'public.cmd_campaign_settle($1)', [campaign]);
      expect(settled.returned_to_client).toBe(1_500_000);
      expect(await balance(db, refundable)).toBe(before + 1_500_000);
      expect(await status(db, campaign)).toBe('cancelled'); // it never completed
      expect(await call(db, world, 'finance', 'public.cmd_campaign_settle($1)', [campaign])).toEqual(fails('INVALID_STATE'));
      expect(await reconcile(db)).toEqual([]);
      // No change of state went with that settlement; the history says it happened all the same.
      const history = await readAs(db, world, 'ownerA', 'select * from public.campaign_timeline($1)', [campaign]);
      expect(history.slice(-2)).toMatchObject([
        { kind: 'state', from_status: 'active', to_status: 'cancelled', actor_name: 'owner', actor_side: 'agency' },
        { kind: 'settled', from_status: null, to_status: null, actor_name: 'finance', actor_side: 'agency' },
      ]);
    });
  });

  it('BR-2.8 settles only when nothing is open, returns the remainder to the client, and locks the campaign', async () => {
    await inWorld(async (db, world) => {
      const campaign = await active(db, world);
      await spend(db, world, campaign, 600_000);
      const settle = (who: Who) => call<{ returned_to_client: number }>(db, world, who, 'public.cmd_campaign_settle($1)', [campaign]);
      expect(await settle('finance')).toEqual(fails('INVALID_STATE')); // still running
      await run(db, world, 'manager', 'public.cmd_campaign_complete($1)', [campaign]);
      expect(await settle('manager')).toEqual(fails('FORBIDDEN'));
      expect(await settle('ownerA')).toEqual(fails('NOT_FOUND'));

      // 1. a clip is still waiting for a decision
      const waiting = await clip(db, world, campaign, 'in_review');
      expect(await settle('finance')).toMatchObject({ code: 'SETTLE_BLOCKED', detail: 'clips_in_review' });
      // 2. approved, but its earning window is still open
      await db.query(`update public.clips set status = 'approved' where id = $1`, [waiting]);
      expect(await settle('finance')).toMatchObject({ code: 'SETTLE_BLOCKED', detail: 'earning_window' });
      await db.query(`update public.clips set submitted_at = now() - interval '31 days' where id = $1`, [waiting]);
      // 3. an appeal is open
      const rejected = await clip(db, world, campaign, 'rejected', 40);
      const appeal = await one<{ id: string }>(db, `insert into public.appeals (clip_id, clipper_id, body) values ($1, $2, 'أعترض') returning id`, [rejected, world.users.clipperX]);
      expect(await settle('finance')).toMatchObject({ code: 'SETTLE_BLOCKED', detail: 'open_appeals' });
      await db.query(`update public.appeals set status = 'withdrawn' where id = $1`, [appeal.id]);
      // 4. money is still reserved for a clip under review
      const reserved = await account(db, 'campaign_reserved', { campaign });
      await db.query(`select internal.ledger_transfer('reward_reserved', $1, $2, $3, 1000, true)`, [key(), await budgetAccount(db, campaign), reserved]);
      expect(await settle('finance')).toMatchObject({ code: 'SETTLE_BLOCKED', detail: 'reserved_balance' });
      await db.query(`select internal.ledger_transfer('reserve_released', $1, $2, $3, 1000, true)`, [key(), reserved, await budgetAccount(db, campaign)]);

      const refundable = await account(db, 'client_refundable', { org: world.orgs.A });
      const before = await balance(db, refundable);
      expect(await settle('finance')).toEqual({ ok: true, value: expect.objectContaining({ returned_to_client: 1_400_000 }) });
      expect(await balance(db, refundable)).toBe(before + 1_400_000);
      expect(await balance(db, await budgetAccount(db, campaign))).toBe(0);
      expect(await reconcile(db)).toEqual([]);
      const row = await one<{ status: string; settled: boolean }>(db, 'select status::text, settled_at is not null as settled from public.campaigns where id = $1', [campaign]);
      expect(row).toEqual({ status: 'settled', settled: true });

      // Settled once, and closed to every change from then on.
      expect(await settle('finance')).toEqual(fails('INVALID_STATE'));
      await db.query('savepoint locked');
      await expect(db.query(`update public.campaigns set title_ar = 'اسم آخر' where id = $1`, [campaign])).rejects.toThrow('CAMPAIGN_LOCKED');
      await db.query('rollback to savepoint locked');
      expect(await call(db, world, 'manager', PUBLISH, [campaign, instructions, null, '{}', 'سبب', null])).toEqual(fails('INVALID_STATE'));
      expect(await call(db, world, 'manager', `public.cmd_campaign_add_link($1, 'https://example.test/late', 'raw', null)`, [campaign])).toEqual(fails('INVALID_STATE'));
    });
  });
});

describe('BR-2.14 · the state machine itself', () => {
  const allowed = new Set([
    'draft>in_review', 'draft>cancelled',
    'in_review>draft', 'in_review>approved', 'in_review>cancelled',
    'approved>active', 'approved>cancelled',
    'active>paused', 'active>completed', 'active>cancelled',
    'paused>active', 'paused>completed', 'paused>cancelled',
    'completed>settled',
  ]);
  const states = ['draft', 'in_review', 'approved', 'active', 'paused', 'completed', 'cancelled', 'settled'];

  it('refuses every status change that is not an arrow of the lifecycle, even made directly on the table', async () => {
    await inWorld(async (db, world) => {
      let checked = 0;
      for (const from of states) {
        const row = await one<{ id: string }>(
          db,
          `insert into public.campaigns (org_id, title_ar, platforms, status, pricing_model, rate_per_1000, rewards_budget, fee_amount,
                                         starts_at, ends_at, current_terms_version)
           values ($1, 'حالة', '{tiktok}', $2::public.campaign_status, 'cpm', 500, 1000, 100, now(), now() + interval '5 days', 1) returning id`,
          [world.orgs.A, from],
        );
        for (const to of states) {
          if (from === to) continue;
          await db.query('savepoint arrow');
          const attempt = db.query(`update public.campaigns set status = $2::public.campaign_status where id = $1`, [row.id, to]);
          if (allowed.has(`${from}>${to}`)) await expect(attempt).resolves.toBeDefined();
          else await expect(attempt).rejects.toThrow('INVALID_TRANSITION');
          await db.query('rollback to savepoint arrow');
          checked += 1;
        }
      }
      expect(checked).toBe(56);
    });
  });

  it('records every step in the state history and the audit log, with who took it', async () => {
    await inWorld(async (db, world) => {
      const campaign = await active(db, world);
      await run(db, world, 'manager', 'public.cmd_campaign_pause($1, $2)', [campaign, 'توقف قصير']);
      await run(db, world, 'manager', 'public.cmd_campaign_resume($1)', [campaign]);
      await run(db, world, 'manager', 'public.cmd_campaign_complete($1)', [campaign]);
      await run(db, world, 'finance', 'public.cmd_campaign_settle($1)', [campaign]);

      const events = await db.query(
        `select e.from_status::text as "from", e.to_status::text as "to", l.label as actor
           from public.campaign_state_events e left join test_world.labels l on l.id = e.actor_id
          where e.campaign_id = $1 order by e.at, e.id`, [campaign]);
      expect(events.rows).toEqual([
        { from: null, to: 'draft', actor: 'ownerA' },
        { from: 'draft', to: 'in_review', actor: 'ownerA' },
        { from: 'in_review', to: 'approved', actor: 'manager' },
        { from: 'approved', to: 'active', actor: 'manager' },
        { from: 'active', to: 'paused', actor: 'manager' },
        { from: 'paused', to: 'active', actor: 'manager' },
        { from: 'active', to: 'completed', actor: 'manager' },
        { from: 'completed', to: 'settled', actor: 'finance' },
      ]);
      const audit = await db.query(
        `select action from public.audit_log where entity = 'campaigns' and entity_id = $1 and action like 'campaign.%' order by id`, [campaign]);
      expect(audit.rows.map((r) => r.action)).toEqual([
        'campaign.created', 'campaign.in_review', 'campaign.terms_set', 'campaign.terms_published', 'campaign.approved',
        'campaign.active', 'campaign.paused', 'campaign.active', 'campaign.completed', 'campaign.settled',
      ]);
    });
  });
});

describe('the campaign history (journey R5)', () => {
  const UPDATE = `public.cmd_campaign_update_draft($1, $2, $3, $4, $5, $6, $7::public.platform_t[], $8)`;
  type Step = Record<string, unknown>;

  it('shows the client and the agency every step in order, with who took it and on whose side', async () => {
    await inWorld(async (db, world) => {
      const campaign = await newDraft(db, world, 'manager'); // the agency starts it for the client
      await run(db, world, 'ownerA', UPDATE, [campaign, ...draftParams(world.orgs.A).slice(1)]);
      await run(db, world, 'ownerA', `public.cmd_campaign_add_link($1, 'https://example.test/episode-12', 'raw', 'الحلقة ١٢')`, [campaign]);
      const brief = await run<string>(db, world, 'manager', `public.cmd_campaign_add_link($1, 'https://example.test/brief', 'brief', 'ملخص الحملة')`, [campaign]);
      await run(db, world, 'manager', 'public.cmd_campaign_set_asset_visibility($1, true)', [brief]);
      await run(db, world, 'manager', 'public.cmd_campaign_set_asset_visibility($1, false)', [brief]);
      await run(db, world, 'manager', 'public.cmd_campaign_remove_asset($1)', [brief]);
      await run(db, world, 'ownerA', 'public.cmd_campaign_submit($1)', [campaign]);
      await run(db, world, 'manager', 'public.cmd_campaign_set_terms($1, $2::jsonb)', [campaign, JSON.stringify(baseTerms())]);
      await run(db, world, 'manager', PUBLISH, [campaign, instructions, null, '{}', null, null]);
      await run(db, world, 'manager', 'public.cmd_campaign_approve($1)', [campaign]);
      const paid = await fund(db, world, campaign);
      await run(db, world, 'manager', 'public.cmd_campaign_activate($1)', [campaign]);
      await run(db, world, 'ownerA', 'public.cmd_campaign_request_pause($1, $2)', [campaign, 'نراجع المحتوى مع الضيف']);
      await run(db, world, 'manager', 'public.cmd_campaign_dismiss_pause_request($1)', [campaign]);
      await run(db, world, 'clipperX', 'public.cmd_campaign_join($1, 1)', [campaign]); // joining is not the client's business
      await run(db, world, 'manager', 'public.cmd_campaign_remove_participant($1, $2, $3)', [campaign, world.users.clipperX, 'نشر محتوى من خارج المصادر']);
      await run(db, world, 'manager', PUBLISH, [campaign, instructions, null, '{}', 'توضيح طريقة ذكر الراعي', null]);

      const history = (who: keyof World['users']) =>
        readAs<Step>(db, world, who, 'select * from public.campaign_timeline($1)', [campaign]);
      const blank = {
        from_status: null, to_status: null, reason: null, on_behalf: null, subject: null,
        content_kind: null, terms_version: null, amount: null, simulated: null,
      };
      const by = (name: string, side: string) => ({ actor_name: name, actor_side: side });
      const total = paid.total;
      const expected: Step[] = [
        { ...blank, kind: 'created', to_status: 'draft', on_behalf: true, ...by('manager', 'agency') },
        { ...blank, kind: 'draft_updated', ...by('ownerA', 'brand') },
        { ...blank, kind: 'content_added', subject: 'الحلقة ١٢', content_kind: 'raw', ...by('ownerA', 'brand') },
        { ...blank, kind: 'content_added', subject: 'ملخص الحملة', content_kind: 'brief', ...by('manager', 'agency') },
        { ...blank, kind: 'content_shown', subject: 'ملخص الحملة', content_kind: 'brief', ...by('manager', 'agency') },
        { ...blank, kind: 'content_hidden', subject: 'ملخص الحملة', content_kind: 'brief', ...by('manager', 'agency') },
        { ...blank, kind: 'content_removed', subject: 'ملخص الحملة', content_kind: 'brief', ...by('manager', 'agency') },
        { ...blank, kind: 'state', from_status: 'draft', to_status: 'in_review', ...by('ownerA', 'brand') },
        { ...blank, kind: 'terms_set', ...by('manager', 'agency') },
        { ...blank, kind: 'instructions_published', terms_version: 1, ...by('manager', 'agency') },
        { ...blank, kind: 'state', from_status: 'in_review', to_status: 'approved', ...by('manager', 'agency') },
        { ...blank, kind: 'funding_recorded', amount: total, simulated: true, ...by('finance', 'agency') },
        { ...blank, kind: 'funding_confirmed', amount: total, simulated: true, ...by('finance', 'agency') },
        { ...blank, kind: 'state', from_status: 'approved', to_status: 'active', ...by('manager', 'agency') },
        { ...blank, kind: 'pause_requested', reason: 'نراجع المحتوى مع الضيف', ...by('ownerA', 'brand') },
        { ...blank, kind: 'pause_request_dismissed', reason: 'نراجع المحتوى مع الضيف', ...by('manager', 'agency') },
        { ...blank, kind: 'participant_removed', reason: 'نشر محتوى من خارج المصادر', ...by('manager', 'agency') },
        { ...blank, kind: 'instructions_published', terms_version: 2, reason: 'توضيح طريقة ذكر الراعي', ...by('manager', 'agency') },
      ];
      const strip = (rows: Step[]) =>
        rows.map((row) => Object.fromEntries(Object.entries(row).filter(([column]) => column !== 'at')));

      // The client's owner sees it all, money included, but not which clipper was removed.
      const seenByOwner = await history('ownerA');
      expect(strip(seenByOwner)).toEqual(expected);
      const times = seenByOwner.map((r) => (r.at as Date).getTime());
      expect(times).toEqual([...times].sort((a, b) => a - b)); // oldest first
      expect(new Set(times).size).toBe(times.length); // each step has its own moment, also within one transaction
      expect(strip(await history('billingA'))).toEqual(expected);
      // Amounts are for those who may see the campaign's funding (campaign_funding()), on either side.
      const withoutMoney = expected.map((step) => ({ ...step, amount: null }));
      expect(strip(await history('memberA'))).toEqual(withoutMoney);
      expect(strip(await history('teamA'))).toEqual(withoutMoney);
      // The agency also reads who the clipper was.
      const named = (rows: Step[]) => rows.map((step) => (step.kind === 'participant_removed' ? { ...step, subject: 'clipperX' } : step));
      for (const who of ['owner', 'manager', 'finance'] as const) expect(strip(await history(who)), who).toEqual(named(expected));
      for (const who of ['reviewer', 'community'] as const) expect(strip(await history(who)), who).toEqual(named(withoutMoney));
      // Nobody else reads a campaign's history.
      for (const who of ['ownerB', 'clipperX', 'clipperY', 'applicantZ', 'suspendedA', 'outsider'] as const) {
        expect(await history(who), who).toEqual([]);
      }
      expect(await call(db, world, null, 'public.campaign_timeline($1)', [campaign])).toEqual(fails(/permission denied/));
      // Another campaign's steps are not mixed in.
      const other = await newDraft(db, world);
      expect(strip(await history('ownerA'))).toEqual(expected);
      expect((await readAs(db, world, 'ownerA', 'select * from public.campaign_timeline($1)', [other])).length).toBe(1);

      // The side is the one the person stood on when they acted: it is written with the step
      // (audit_log.actor_role), so it stays true after they have left the agency.
      const roles = await db.query(
        `select distinct actor_role from public.audit_log where internal.audit_campaign(entity, entity_id, before, after) = $1 order by 1`, [campaign]);
      expect(roles.rows.map((r) => r.actor_role)).toEqual(['agency', 'brand', 'clipper']);
      await db.query('delete from public.memberships where id = $1', [world.memberships.manager]);
      expect(strip(await history('ownerA'))).toEqual(expected);
    });
  });

  it('finds a campaign’s steps through the index made for it', async () => {
    await inWorld(async (db, world) => {
      const campaign = await newDraft(db, world);
      await db.query('set local enable_seqscan = off');
      const plan = await db.query(
        `explain (format json) select id from public.audit_log a
          where internal.audit_campaign(a.entity, a.entity_id, a.before, a.after) = $1::uuid::text order by a.id`, [campaign]);
      expect(JSON.stringify(plan.rows[0])).toContain('audit_log_campaign');
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('BR-8 · clippers and campaigns', () => {
  it('BR-8.1 keeps campaigns closed to a clipper until their application is approved', async () => {
    await inWorld(async (db, world) => {
      const campaign = await active(db, world);
      expect(await call(db, world, 'applicantZ', 'public.cmd_campaign_join($1, 1)', [campaign])).toEqual(fails('CLIPPER_NOT_APPROVED'));
      expect(await readAs(db, world, 'applicantZ', 'select id from public.clipper_campaigns')).toEqual([]);

      const application = await one<{ id: string }>(db, 'select id from public.clipper_applications where user_id = $1', [world.users.applicantZ]);
      const decide = (who: Who, decision: string, note: string | null = null) =>
        call(db, world, who, 'public.cmd_clipper_decide_application($1, $2, $3)', [application.id, decision, note]);
      expect(await decide('reviewer', 'approved')).toEqual(fails('FORBIDDEN'));
      expect(await decide('finance', 'approved')).toEqual(fails('FORBIDDEN'));
      expect(await decide('ownerA', 'approved')).toEqual(fails('NOT_FOUND'));
      expect(await decide('applicantZ', 'approved')).toEqual(fails('NOT_FOUND')); // nobody approves themselves
      expect(await decide('community', 'maybe')).toEqual(fails('VALIDATION_FAILED'));
      expect(await decide('community', 'rejected')).toEqual(fails('REASON_REQUIRED'));

      // Whoever decides sees what the decision needs.
      const listed = await readAs<{ display_name: string; email: string }>(db, world, 'community', 'select * from public.clipper_applications_list()');
      expect(listed).toMatchObject([{ display_name: 'applicantZ', user_id: world.users.applicantZ }]);
      expect(await readAs(db, world, 'reviewer', 'select * from public.clipper_applications_list()')).toEqual([]);

      expect(await decide('community', 'approved')).toEqual(OK);
      expect(await decide('manager', 'rejected', 'تأخرنا')).toEqual(fails('ALREADY_DECIDED'));
      const profile = await one<{ status: string; approved_by: string }>(db, 'select status::text, approved_by from public.clipper_profiles where user_id = $1', [world.users.applicantZ]);
      expect(profile).toEqual({ status: 'approved', approved_by: world.users.community });
      expect(await call(db, world, 'applicantZ', 'public.cmd_campaign_join($1, 1)', [campaign])).toEqual(OK);
    });
  });

  it('BR-8.1 lets a rejected applicant read the reason and apply again', async () => {
    await inWorld(async (db, world) => {
      const application = await one<{ id: string }>(db, 'select id from public.clipper_applications where user_id = $1', [world.users.applicantZ]);
      await run(db, world, 'manager', 'public.cmd_clipper_decide_application($1, $2, $3)', [application.id, 'rejected', 'النماذج لا تكفي للحكم']);
      const mine = await readAs<{ status: string; decision_note: string }>(db, world, 'applicantZ', 'select status::text, decision_note from public.clipper_applications');
      expect(mine).toEqual([{ status: 'rejected', decision_note: 'النماذج لا تكفي للحكم' }]);
      expect((await one<{ status: string }>(db, 'select status::text from public.clipper_profiles where user_id = $1', [world.users.applicantZ])).status).toBe('applied');
      const again = await call(db, world, 'applicantZ',
        `public.cmd_submit_clipper_application('كليبر', 'SA', 'الرياض', null, '[{"platform":"tiktok","handle":"new_handle"}]'::jsonb, '{https://example.test/new}', true, true)`);
      expect(again).toEqual(OK);
      const count = await one<{ n: number }>(db, 'select count(*)::int as n from public.clipper_applications where user_id = $1', [world.users.applicantZ]);
      expect(count.n).toBe(2);
    });
  });

  it('BR-8.2 joins by accepting the current version of the instructions, and records each acceptance', async () => {
    await inWorld(async (db, world) => {
      const campaign = await active(db, world);
      const join = (who: Who, version: number | null) => call(db, world, who, 'public.cmd_campaign_join($1, $2)', [campaign, version]);
      expect(await join('clipperX', null)).toEqual(fails('TERMS_OUTDATED'));
      expect(await join('clipperX', 7)).toEqual(fails('TERMS_OUTDATED'));
      expect(await join('ownerA', 1)).toEqual(fails('NOT_FOUND')); // not a clipper
      expect(await join('clipperX', 1)).toEqual(OK);
      expect((await one<{ n: number }>(db, 'select clippers_count as n from public.campaign_stats where campaign_id = $1', [campaign])).n).toBe(1);

      // The instructions change: the acceptance on file is now of an earlier version, until the clipper accepts again.
      await run(db, world, 'manager', PUBLISH, [campaign, instructions, null, '{}', 'إضافة وسم', null]);
      const shown = await readAs<Record<string, unknown>>(db, world, 'clipperX', 'select joined, accepted_terms_version, current_terms_version from public.clipper_campaigns where id = $1', [campaign]);
      expect(shown).toEqual([{ joined: true, accepted_terms_version: 1, current_terms_version: 2 }]);
      expect(await join('clipperX', 1)).toEqual(fails('TERMS_OUTDATED'));
      expect(await join('clipperX', 2)).toEqual(OK);

      const accepted = await db.query(
        `select after ->> 'version' as version, after ->> 'first_time' as first_time from public.audit_log
          where action = 'campaign.terms_accepted' and actor_id = $1 and after ->> 'campaign_id' = $2 order by id`,
        [world.users.clipperX, campaign]);
      expect(accepted.rows).toEqual([{ version: '1', first_time: 'true' }, { version: '2', first_time: 'false' }]);
      const rows = await one<{ n: number }>(db, 'select count(*)::int as n from public.campaign_participants where campaign_id = $1', [campaign]);
      expect(rows.n).toBe(1);

      // A campaign that is not open cannot be joined, and does not exist for those outside it.
      const notOpen = await approved(db, world);
      expect(await call(db, world, 'clipperX', 'public.cmd_campaign_join($1, 1)', [notOpen])).toEqual(fails('NOT_FOUND'));
    });
  });

  it('BR-8.3 shows a clipper the price, minimum, cap, hold period and share of budget left — never the budget or the fee', async () => {
    await inWorld(async (db, world) => {
      const campaign = await active(db, world, { hold_days: 5 });
      await spend(db, world, campaign, 500_000);
      const [row] = await readAs<Record<string, unknown>>(db, world, 'clipperY', 'select * from public.clipper_campaigns where id = $1', [campaign]);
      expect(row).toMatchObject({ rate_per_1000: 500, min_views: 1000, clip_cap: 50_000, hold_days: 5, budget_remaining_pct: 75, joined: false, participation: null });
      for (const hidden of ['rewards_budget', 'fee_amount', 'fee_model', 'requested_budget']) expect(row).not.toHaveProperty(hidden);
      // The instructions are readable before joining; the commercial snapshot kept beside them is not.
      const [terms] = await readAs<Record<string, unknown>>(db, world, 'clipperY', 'select * from public.clipper_campaign_terms where campaign_id = $1', [campaign]);
      expect(terms).toMatchObject({ version: 1, body_ar: instructions, requirements: { hashtags: ['سديم'], disclosure: true } });
      expect(terms).not.toHaveProperty('terms');
      expect(await readAs(db, world, 'clipperY', 'select id from public.campaigns where id = $1', [campaign])).toEqual([]);
    });
  });

  it('BR-8.4 stops a suspended clipper from joining and from reaching campaign content, until reinstated', async () => {
    await inWorld(async (db, world) => {
      const campaign = await active(db, world);
      await run(db, world, 'clipperX', 'public.cmd_campaign_join($1, 1)', [campaign]);
      const content = () => readAs(db, world, 'clipperX', 'select id from public.campaign_assets where campaign_id = $1', [campaign]);
      expect((await content()).length).toBe(1);

      const suspend = (who: Who, reason: string | null) => call(db, world, who, 'public.cmd_clipper_suspend($1, $2)', [world.users.clipperX, reason]);
      expect(await suspend('community', 'سبب وجيه')).toEqual(fails('FORBIDDEN'));
      expect(await suspend('ownerA', 'سبب وجيه')).toEqual(fails('NOT_FOUND'));
      expect(await suspend('manager', null)).toEqual(fails('REASON_REQUIRED'));
      expect(await suspend('manager', 'اشتباه في مشاهدات مصطنعة')).toEqual(OK);
      expect(await suspend('manager', 'مرة ثانية')).toEqual(fails('INVALID_STATE'));

      expect(await content()).toEqual([]);
      expect(await call(db, world, 'clipperX', 'public.cmd_campaign_join($1, 1)', [campaign])).toEqual(fails('CLIPPER_NOT_APPROVED'));
      const other = await active(db, world);
      expect(await call(db, world, 'clipperX', 'public.cmd_campaign_join($1, 1)', [other])).toEqual(fails('CLIPPER_NOT_APPROVED'));
      // A suspension takes no money away.
      await spend(db, world, campaign, 4000);
      expect(await balance(db, await account(db, 'clipper_pending', { clipper: world.users.clipperX }))).toBe(4000);

      expect(await call(db, world, 'community', 'public.cmd_clipper_reinstate($1)', [world.users.clipperX])).toEqual(fails('FORBIDDEN'));
      await run(db, world, 'owner', 'public.cmd_clipper_reinstate($1)', [world.users.clipperX]);
      expect((await content()).length).toBe(1);
      expect(await call(db, world, 'manager', 'public.cmd_clipper_reinstate($1)', [world.users.clipperX])).toEqual(fails('INVALID_STATE'));
    });
  });

  it('BR-8.5 keeps the leaderboard and referrals switched off unless the agency turns them on', async () => {
    await inWorld(async (db) => {
      const rows = await db.query(`select key, value from public.settings where key in ('leaderboard_enabled', 'referrals_enabled', 'clipper_signup') order by key`);
      expect(rows.rows).toEqual([
        { key: 'clipper_signup', value: 'application' },
        { key: 'leaderboard_enabled', value: false },
        { key: 'referrals_enabled', value: false },
      ]);
    });
  });

  it('lets a clipper leave and come back, and keeps out one the campaign manager removed', async () => {
    await inWorld(async (db, world) => {
      const campaign = await active(db, world);
      expect(await call(db, world, 'clipperX', 'public.cmd_campaign_leave($1)', [campaign])).toEqual(fails('NOT_FOUND'));
      await run(db, world, 'clipperX', 'public.cmd_campaign_join($1, 1)', [campaign]);
      await run(db, world, 'clipperY', 'public.cmd_campaign_join($1, 1)', [campaign]);
      await run(db, world, 'clipperX', 'public.cmd_campaign_leave($1)', [campaign]);
      expect(await readAs(db, world, 'clipperX', 'select id from public.campaign_assets where campaign_id = $1', [campaign])).toEqual([]);
      await run(db, world, 'clipperX', 'public.cmd_campaign_join($1, 1)', [campaign]);

      const remove = (who: Who, reason: string | null) =>
        call(db, world, who, 'public.cmd_campaign_remove_participant($1, $2, $3)', [campaign, world.users.clipperX, reason]);
      expect(await remove('community', 'سبب وجيه')).toEqual(fails('FORBIDDEN'));
      expect(await remove('manager', '')).toEqual(fails('REASON_REQUIRED'));
      expect(await remove('manager', 'نشر محتوى من خارج المصادر')).toEqual(OK);
      expect(await call(db, world, 'clipperX', 'public.cmd_campaign_join($1, 1)', [campaign])).toEqual(fails('FORBIDDEN'));
      // The clipper reads why on their own participation; another clipper sees only their own.
      const participation = (who: keyof World['users']) =>
        readAs(db, world, who, 'select status::text, removal_reason from public.campaign_participants where campaign_id = $1', [campaign]);
      expect(await participation('clipperX')).toEqual([{ status: 'removed', removal_reason: 'نشر محتوى من خارج المصادر' }]);
      expect(await participation('clipperY')).toEqual([{ status: 'joined', removal_reason: null }]);
      const list = await readAs<{ display_name: string; status: string }>(db, world, 'manager', 'select display_name, status::text from public.campaign_participants_list($1)', [campaign]);
      expect(list).toEqual([{ display_name: 'clipperY', status: 'joined' }, { display_name: 'clipperX', status: 'removed' }]); // X came back later
      expect(await readAs(db, world, 'ownerA', 'select * from public.campaign_participants_list($1)', [campaign])).toEqual([]);
      expect((await one<{ n: number }>(db, 'select clippers_count as n from public.campaign_stats where campaign_id = $1', [campaign])).n).toBe(1);
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('campaign content', () => {
  it('takes links from the client and the agency, validates them, and decides who sees them', async () => {
    await inWorld(async (db, world) => {
      const campaign = await newDraft(db, world);
      const link = (who: Who, url: string, kind = 'raw') => call<string>(db, world, who, 'public.cmd_campaign_add_link($1, $2, $3, $4)', [campaign, url, kind, 'عنوان']);
      for (const bad of ['', 'ftp://example.test/x', 'javascript:alert(1)', 'example.test/no-scheme', `https://example.test/${'a'.repeat(600)}`]) {
        expect(await link('ownerA', bad)).toEqual(fails('VALIDATION_FAILED'));
      }
      expect(await link('memberA', 'https://example.test/a')).toEqual(fails('FORBIDDEN'));
      expect(await link('ownerB', 'https://example.test/a')).toEqual(fails('NOT_FOUND'));
      expect(await link('clipperX', 'https://example.test/a')).toEqual(fails('NOT_FOUND'));
      const raw = await link('ownerA', 'https://example.test/episode');
      const brief = await link('ownerA', 'https://example.test/brief', 'brief');
      expect(raw).toEqual(OK);
      expect(brief).toEqual(OK);

      // The agency and the client see everything, with who added it and on whose side.
      const listed = await readAs<Record<string, unknown>>(db, world, 'ownerA', 'select kind::text, url, visible_to_clippers, added_by_name, added_by_side from public.campaign_content($1)', [campaign]);
      expect(listed).toEqual([
        { kind: 'raw', url: 'https://example.test/episode', visible_to_clippers: true, added_by_name: 'ownerA', added_by_side: 'brand' },
        { kind: 'brief', url: 'https://example.test/brief', visible_to_clippers: false, added_by_name: 'ownerA', added_by_side: 'brand' },
      ]);
      expect(await readAs(db, world, 'ownerB', 'select * from public.campaign_content($1)', [campaign])).toEqual([]);
      expect(await readAs(db, world, 'clipperX', 'select * from public.campaign_content($1)', [campaign])).toEqual([]);

      // The client removes content while the campaign is still their draft …
      const removal = await call(db, world, 'ownerA', 'public.cmd_campaign_remove_asset($1)', [(brief as { value: string }).value]);
      expect(removal).toEqual({ ok: true, value: null }); // a link has no stored file
      await run(db, world, 'ownerA', 'public.cmd_campaign_submit($1)', [campaign]);
      // … and not after sending it for review; the agency still can.
      expect(await call(db, world, 'ownerA', 'public.cmd_campaign_remove_asset($1)', [(raw as { value: string }).value])).toEqual(fails('INVALID_STATE'));
      const fromAgency = await run<string>(db, world, 'manager', 'public.cmd_campaign_add_link($1, $2, $3, $4)', [campaign, 'https://example.test/cut-guide', 'other', null]);
      expect(await call(db, world, 'manager', 'public.cmd_campaign_remove_asset($1)', [fromAgency])).toEqual(OK);

      // Only the agency decides what clippers see.
      const show = (who: Who, visible: boolean) => call(db, world, who, 'public.cmd_campaign_set_asset_visibility($1, $2)', [(raw as { value: string }).value, visible]);
      expect(await show('ownerA', false)).toEqual(fails('FORBIDDEN'));
      expect(await show('reviewer', false)).toEqual(fails('FORBIDDEN'));
      expect(await show('manager', false)).toEqual(OK);
      expect(await call(db, world, 'manager', 'public.cmd_campaign_set_asset_visibility($1, null)', [(raw as { value: string }).value])).toEqual(fails('VALIDATION_FAILED'));
      expect(await call(db, world, 'manager', 'public.cmd_campaign_set_asset_visibility($1, true)', [randomUUID()])).toEqual(fails('NOT_FOUND'));
    });
  });

  it('hides what a client adds after approval until the agency shows it, and shows clippers only what is shown', async () => {
    await inWorld(async (db, world) => {
      const campaign = await active(db, world);
      await run(db, world, 'clipperX', 'public.cmd_campaign_join($1, 1)', [campaign]);
      const late = await run<string>(db, world, 'ownerA', 'public.cmd_campaign_add_link($1, $2, $3, $4)', [campaign, 'https://example.test/bonus', 'raw', 'حلقة إضافية']);
      const urls = async (who: keyof World['users']) =>
        (await readAs<{ url: string }>(db, world, who, 'select url from public.campaign_assets where campaign_id = $1 order by created_at', [campaign])).map((r) => r.url);
      expect(await urls('clipperX')).toEqual(['https://example.test/episode-12']);
      expect(await urls('clipperY')).toEqual([]); // approved, but not in this campaign
      const visibilityRows = async () =>
        (await one<{ n: number }>(db, `select count(*)::int as n from public.audit_log where action = 'campaign.asset_visibility' and entity_id = $1`, [late])).n;
      await run(db, world, 'manager', 'public.cmd_campaign_set_asset_visibility($1, true)', [late]);
      expect(await urls('clipperX')).toEqual(['https://example.test/episode-12', 'https://example.test/bonus']);
      await run(db, world, 'manager', 'public.cmd_campaign_set_asset_visibility($1, true)', [late]); // already shown: nothing to record
      expect(await visibilityRows()).toBe(1);
      // What the agency itself adds as raw content is shown straight away.
      await run(db, world, 'manager', 'public.cmd_campaign_add_link($1, $2, $3, $4)', [campaign, 'https://example.test/agency', 'raw', null]);
      expect((await urls('clipperX')).length).toBe(3);
      // After the campaign ends, its content is no longer handed out.
      await run(db, world, 'manager', 'public.cmd_campaign_complete($1)', [campaign]);
      expect(await urls('clipperX')).toEqual([]);
      expect((await urls('ownerA')).length).toBe(3);
      // … and what clippers were shown is no longer changed.
      for (const visible of [false, true]) {
        expect(await call(db, world, 'manager', 'public.cmd_campaign_set_asset_visibility($1, $2)', [late, visible])).toEqual(fails('INVALID_STATE'));
      }
      expect(await call(db, world, 'ownerA', 'public.cmd_campaign_set_asset_visibility($1, false)', [late])).toEqual(fails('FORBIDDEN'));
      expect(await visibilityRows()).toBe(1);
    });
  });

  it('registers an uploaded file only after the server has looked inside it, and only for whoever uploaded it', async () => {
    await inWorld(async (db, world) => {
      const campaign = await newDraft(db, world);
      const prepare = (who: Who, mime: string, size: number) =>
        call<{ bucket: string; path: string; max_bytes: number; expires_at: string }>(db, world, who, 'public.cmd_campaign_prepare_upload($1, $2, $3)', [campaign, mime, size]);
      for (const mime of ['text/html', 'application/x-msdownload', 'image/svg+xml', 'video/x-matroska', '']) {
        expect(await prepare('ownerA', mime, 1000)).toEqual(fails('FILE_TYPE_NOT_ALLOWED'));
      }
      expect(await prepare('ownerA', 'image/png', 21 * 1024 * 1024)).toEqual(fails('FILE_TOO_LARGE'));
      expect(await prepare('ownerA', 'video/mp4', 1025 * 1024 * 1024)).toEqual(fails('FILE_TOO_LARGE'));
      expect(await prepare('ownerA', 'video/mp4', 0)).toEqual(fails('FILE_TOO_LARGE'));
      expect(await prepare('memberA', 'video/mp4', 1000)).toEqual(fails('FORBIDDEN'));
      expect(await prepare('ownerB', 'video/mp4', 1000)).toEqual(fails('NOT_FOUND'));
      expect(await prepare('clipperX', 'video/mp4', 1000)).toEqual(fails('NOT_FOUND'));
      // The limits are settings, not constants.
      await db.query(`update public.settings set value = '{"video": 1, "image": 1, "document": 1}' where key = 'upload_limits_mb'`);
      expect(await prepare('ownerA', 'video/mp4', 2 * 1024 * 1024)).toEqual(fails('FILE_TOO_LARGE'));
      const slot = await prepare('ownerA', 'video/mp4', 500_000);
      if (!slot.ok) throw new Error(slot.code);
      expect(slot.value).toMatchObject({ bucket: 'campaign-assets', max_bytes: 1024 * 1024 });
      expect(slot.value.path).toMatch(new RegExp(`^${campaign}/[0-9a-f-]{36}$`)); // nothing a person typed is in the path
      const path = slot.value.path;
      // The path is this person's for a quarter of an hour: a ticket says so, with what they declared.
      const ticket = (p = path) => db.query('select user_id, campaign_id, mime, size_bytes::int as size_bytes from internal.upload_tickets where path = $1', [p]);
      expect((await ticket()).rows).toEqual([{ user_id: world.users.ownerA, campaign_id: campaign, mime: 'video/mp4', size_bytes: 500_000 }]);
      const minutesLeft = (new Date(slot.value.expires_at).getTime() - Date.now()) / 60_000;
      expect(minutesLeft).toBeGreaterThan(14);
      expect(minutesLeft).toBeLessThan(16);

      const add = (who: Who, p = path) => call<string>(db, world, who, `public.cmd_campaign_add_asset($1, $2, 'raw', $3)`, [campaign, p, 'episode-12.mp4']);
      expect(await add('ownerA')).toEqual(fails('UPLOAD_NOT_FOUND')); // nothing was uploaded
      await db.query(`insert into storage.objects (bucket_id, name, owner_id) values ('campaign-assets', $1, $2)`, [path, world.users.ownerA]);
      expect(await add('ownerA')).toEqual(fails('UPLOAD_NOT_FOUND')); // uploaded, but nobody looked inside

      // The check is the application server's alone.
      expect(await call(db, world, 'ownerA', `public.cmd_file_attest('campaign-assets', $1, 'video/mp4', 500000)`, [path])).toEqual(fails(/permission denied/));
      const attest = (mime: string, size: number, p = path) => db.query(`select public.cmd_file_attest('campaign-assets', $1, $2, $3)`, [p, mime, size]);
      await db.query('savepoint a');
      await expect(attest('text/html', 500)).rejects.toThrow('FILE_TYPE_NOT_ALLOWED'); // what it really is, whatever it was called
      await db.query('rollback to savepoint a');
      await expect(attest('video/mp4', 5 * 1024 * 1024)).rejects.toThrow('FILE_TOO_LARGE');
      await db.query('rollback to savepoint a');
      await expect(attest('video/mp4', 500, `${campaign}/${randomUUID()}`)).rejects.toThrow('UPLOAD_NOT_FOUND');
      await db.query('rollback to savepoint a');
      await attest('video/mp4', 480_123);

      expect(await add('manager')).toEqual(fails('UPLOAD_NOT_FOUND')); // someone else's upload
      // … and the ticket has to be the caller's own as well as the object.
      await db.query(`update internal.upload_tickets set user_id = $2 where path = $1`, [path, world.users.manager]);
      expect(await add('ownerA')).toEqual(fails('UPLOAD_NOT_FOUND'));
      await db.query(`update internal.upload_tickets set user_id = $2 where path = $1`, [path, world.users.ownerA]);
      expect((await db.query(`select 1 from internal.upload_checks where path = $1`, [path])).rowCount).toBe(1); // a refusal uses nothing up
      const other = await newDraft(db, world, 'ownerA');
      expect(await call(db, world, 'ownerA', `public.cmd_campaign_add_asset($1, $2, 'raw', null)`, [other, path])).toEqual(fails('UPLOAD_NOT_FOUND')); // another campaign's path
      // A long upload may finish after the ticket has expired; the file is still its uploader's to attach.
      await db.query(`update internal.upload_tickets set expires_at = now() - interval '1 hour' where path = $1`, [path]);
      const asset = await add('ownerA');
      expect(asset).toEqual(OK);
      expect(await add('ownerA')).toEqual(fails('UPLOAD_NOT_FOUND')); // a check is used once
      expect((await ticket()).rows).toEqual([]); // … and so is the ticket

      const [row] = await readAs<Record<string, unknown>>(db, world, 'ownerA', 'select title, mime, size_bytes, added_by_side, url from public.campaign_content($1)', [campaign]);
      expect(row).toEqual({ title: 'episode-12.mp4', mime: 'video/mp4', size_bytes: 480_123, added_by_side: 'brand', url: null }); // type and size as the server found them
      const file = await one<Record<string, unknown>>(db, 'select bucket, path, org_id, campaign_id, owner_user_id, scan_status::text from public.files where path = $1', [path]);
      expect(file).toEqual({ bucket: 'campaign-assets', path, org_id: world.orgs.A, campaign_id: campaign, owner_user_id: world.users.ownerA, scan_status: 'pending' });

      // While a record points at the file it is not released for deletion; after removal it is.
      expect((await one<{ free: boolean }>(db, `select public.cmd_file_release('campaign-assets', $1) as free`, [path])).free).toBe(false);
      const removed = await call(db, world, 'ownerA', 'public.cmd_campaign_remove_asset($1)', [(asset as { value: string }).value]);
      expect(removed).toEqual({ ok: true, value: { bucket: 'campaign-assets', path } });
      expect((await one<{ free: boolean }>(db, `select public.cmd_file_release('campaign-assets', $1) as free`, [path])).free).toBe(true);
      expect((await one<{ n: number }>(db, 'select count(*)::int as n from public.files where path = $1', [path])).n).toBe(0);
      // Releasing a path that was prepared and never used takes its ticket with it.
      const unused = await prepare('ownerA', 'image/png', 1000);
      if (!unused.ok) throw new Error(unused.code);
      expect((await ticket(unused.value.path)).rows.length).toBe(1);
      expect((await one<{ free: boolean }>(db, `select public.cmd_file_release('campaign-assets', $1) as free`, [unused.value.path])).free).toBe(true);
      expect((await ticket(unused.value.path)).rows).toEqual([]);
    });
  });

  it('lets the bucket take an upload only at a path prepared for that same person, and lets nobody signed in read an object', async () => {
    await inWorld(async (db, world) => {
      const campaign = await active(db, world);
      await run(db, world, 'clipperX', 'public.cmd_campaign_join($1, 1)', [campaign]);
      const upload = async (who: keyof World['users'], name: string, bucket = 'campaign-assets') => {
        await db.query('savepoint up');
        try {
          await actAs(db, world.users[who], AGENCY_STAFF.includes(who) ? { aal: 'aal2' } : {});
          await db.query(`insert into storage.objects (bucket_id, name, owner_id) values ($1, $2, $3)`, [bucket, name, world.users[who]]);
          await actAsSystem(db);
          await db.query('release savepoint up');
          return 'stored';
        } catch (error) {
          await db.query('rollback to savepoint up');
          await actAsSystem(db);
          return /row-level security/.test((error as Error).message) ? 'refused' : (error as Error).message;
        }
      };
      const prepared = async (who: keyof World['users']) =>
        (await run<{ path: string }>(db, world, who, `public.cmd_campaign_prepare_upload($1, 'video/mp4', 1000)`, [campaign])).path;
      /** A ticket written past the command, to ask the policy about paths the command would never hand out. */
      const ticketFor = (who: keyof World['users'], path: string) =>
        db.query(
          `insert into internal.upload_tickets (path, campaign_id, user_id, mime, size_bytes, expires_at)
           values ($1, $2, $3, 'video/mp4', 1000, now() + interval '15 minutes')`, [path, path.split('/')[0], world.users[who]]);

      const mine = await prepared('ownerA');
      expect(await upload('manager', mine)).toBe('refused'); // prepared for someone else, even someone who may add content
      expect(await upload('ownerA', mine, 'private')).toBe('refused'); // good for this bucket only
      expect(await upload('ownerA', mine)).toBe('stored');
      expect(await upload('manager', await prepared('manager'))).toBe('stored');
      expect(await upload('ownerA', `${campaign}/${randomUUID()}`)).toBe('refused'); // never prepared
      // A prepared path is claimed within a quarter of an hour, or not at all.
      const late = await prepared('ownerA');
      await db.query(`update internal.upload_tickets set expires_at = now() - interval '1 second' where path = $1`, [late]);
      expect(await upload('ownerA', late)).toBe('refused');

      // A ticket does not stand in for the right to add content: both are asked.
      for (const who of ['memberA', 'ownerB', 'clipperX', 'reviewer'] as const) {
        const path = `${campaign}/${randomUUID()}`;
        await ticketFor(who, path);
        expect(await upload(who, path), who).toBe('refused');
      }
      // … nor for the shape of the name, or for the campaign being the person's own.
      for (const name of [`${campaign}/notes.html`, `${campaign}/${randomUUID()}/x`, `${world.campaigns.B}/${randomUUID()}`]) {
        await ticketFor('ownerA', name);
        expect(await upload('ownerA', name), name).toBe('refused');
      }
      expect(await upload('ownerA', `${randomUUID()}/${randomUUID()}`)).toBe('refused'); // no such campaign
      // A right taken away after the path was prepared is gone for the upload too.
      await db.query(`update public.memberships set permissions = '{"request_campaign": true}' where id = $1`, [world.memberships.memberA]);
      const members = await prepared('memberA');
      await db.query(`update public.memberships set permissions = '{}' where id = $1`, [world.memberships.memberA]);
      expect(await upload('memberA', members)).toBe('refused');
      const last = await prepared('ownerA');
      await run(db, world, 'manager', 'public.cmd_campaign_complete($1)', [campaign]);
      expect(await upload('ownerA', last)).toBe('refused'); // the campaign is over

      // Reading: nobody signed in reads an object, not even one whose record they may read — a
      // person who could would take the file from storage directly, and no opening would be
      // written down (SECURITY-PLAN §3.7). The only way out is cmd_file_open.
      for (const label of ['fA', 'fA2', 'fB']) {
        await db.query(
          `insert into storage.objects (bucket_id, name) select 'campaign-assets', f.path from public.files f join test_world.labels l on l.id = f.id where l.label = $1`, [label]);
        await db.query(`update public.files f set bucket = 'campaign-assets' from test_world.labels l where l.id = f.id and l.label = $1`, [label]);
      }
      const sees = async (who: keyof World['users']) =>
        (await readAs<{ label: string }>(db, world, who,
          `select l.label from storage.objects o join public.files f on f.path = o.name join test_world.labels l on l.id = f.id order by 1`)).map((r) => r.label);
      const stored = await db.query(`select 1 from storage.objects where bucket_id = 'campaign-assets'`);
      expect(stored.rowCount).toBeGreaterThanOrEqual(5); // the three above and the two uploads
      for (const who of ['owner', 'manager', 'ownerA', 'memberA', 'ownerB', 'clipperX', 'clipperY', 'applicantZ'] as const) {
        expect(await sees(who), who).toEqual([]);
        expect(await readAs(db, world, who, 'select name from storage.objects'), who).toEqual([]);
      }
      // The record itself is still theirs to read, and the command still opens the file for them.
      expect((await readAs(db, world, 'ownerA', `select 1 from public.files f join test_world.labels l on l.id = f.id where l.label in ('fA', 'fA2')`)).length).toBe(2);
      expect((await readAs(db, world, 'clipperX', `select 1 from public.files f join test_world.labels l on l.id = f.id where l.label = 'fA'`)).length).toBe(1);
      // Nor does anyone signed in change or delete one.
      for (const who of ['manager', 'ownerA'] as const) {
        await actAs(db, world.users[who], AGENCY_STAFF.includes(who) ? { aal: 'aal2' } : {});
        expect((await db.query(`update storage.objects set metadata = '{}' where bucket_id = 'campaign-assets'`)).rowCount, who).toBe(0);
        expect((await db.query(`delete from storage.objects where bucket_id = 'campaign-assets'`)).rowCount, who).toBe(0);
        await actAsSystem(db);
      }
    });
  });

  it('never lets a campaign hold more than the content limit, counting what is still on its way', async () => {
    await inWorld(async (db, world) => {
      await db.query(`update public.settings set value = '3' where key = 'campaign_content_max_items'`); // a setting, not a constant
      const campaign = await newDraft(db, world);
      const prepare = async (who: Who = 'ownerA') => {
        const slot = await call<{ path: string }>(db, world, who, `public.cmd_campaign_prepare_upload($1, 'image/png', 1000)`, [campaign]);
        return slot.ok ? slot.value.path : slot.code;
      };
      const link = (n: number) => call(db, world, 'ownerA', `public.cmd_campaign_add_link($1, $2, 'raw', null)`, [campaign, `https://example.test/${n}`]);
      const expire = (path: string, ago: string) =>
        db.query(`update internal.upload_tickets set expires_at = now() - $2::interval where path = $1`, [path, ago]);
      const tickets = async () => (await one<{ n: number }>(db, 'select count(*)::int as n from internal.upload_tickets where campaign_id = $1', [campaign])).n;

      expect(await link(1)).toEqual(OK);
      const first = await prepare();
      const second = await prepare('manager'); // whoever asks, the count is the campaign's
      expect(await prepare()).toBe('TOO_MANY_FILES'); // one item and two paths on their way
      // An upload link made from a ticket outlives it, so an expired ticket keeps its place for as long as the link …
      await expire(first, '119 minutes');
      expect(await prepare()).toBe('TOO_MANY_FILES');
      // … and gives it up after that.
      await expire(first, '121 minutes');
      const third = await prepare();
      expect(third).toMatch(new RegExp(`^${campaign}/`));
      // It no longer counts, but it is kept: a slow upload may still be on its way, and only its ticket lets the file be registered.
      expect(await tickets()).toBe(3);

      // A file that arrived counts whether attached or not, and not twice with its ticket.
      await db.query(`insert into storage.objects (bucket_id, name, owner_id) values ('campaign-assets', $1, $2)`, [second, world.users.manager]);
      expect(await prepare()).toBe('TOO_MANY_FILES');
      await db.query(`select public.cmd_file_attest('campaign-assets', $1, 'image/png', 900)`, [second]);
      await run(db, world, 'manager', `public.cmd_campaign_add_asset($1, $2, 'brand', null)`, [campaign, second]);
      expect(await prepare()).toBe('TOO_MANY_FILES'); // a link, a file, and a path on its way
      // Another campaign's files are not this one's.
      const other = await newDraft(db, world);
      expect(await call(db, world, 'ownerA', `public.cmd_campaign_prepare_upload($1, 'image/png', 1000)`, [other])).toEqual(OK);

      // A path given back frees its place; a link takes a place too.
      await db.query(`select public.cmd_file_release('campaign-assets', $1)`, [third]);
      const fourth = await prepare();
      expect(fourth).toMatch(new RegExp(`^${campaign}/`));
      expect(await link(2)).toEqual(OK); // links count items, not what is on its way
      expect(await link(3)).toEqual(fails('TOO_MANY_FILES'));
      // The file that was on its way arrives to a full campaign, and is not attached.
      await db.query(`insert into storage.objects (bucket_id, name, owner_id) values ('campaign-assets', $1, $2)`, [fourth, world.users.ownerA]);
      await db.query(`select public.cmd_file_attest('campaign-assets', $1, 'image/png', 900)`, [fourth]);
      expect(await call(db, world, 'ownerA', `public.cmd_campaign_add_asset($1, $2, 'brand', null)`, [campaign, fourth])).toEqual(fails('TOO_MANY_FILES'));
    });
  });

  it('registers a path once, ever: not a second time while the item stands, and not again after it was removed', async () => {
    await inWorld(async (db, world) => {
      const campaign = await newDraft(db, world);
      const { path, asset, file } = await attachedFile(db, world, 'ownerA', campaign);
      const attest = (p = path) => db.query(`select public.cmd_file_attest('campaign-assets', $1, 'image/png', 900)`, [p]);
      const add = (who: Who = 'ownerA', p = path) => call<string>(db, world, who, `public.cmd_campaign_add_asset($1, $2, 'raw', 'again')`, [campaign, p]);
      const records = async (p = path) => (await one<{ n: number }>(db, 'select count(*)::int as n from public.files where path = $1', [p])).n;
      const tickets = async (p = path) => (await one<{ n: number }>(db, 'select count(*)::int as n from internal.upload_tickets where path = $1', [p])).n;

      // A second registration of a path that is registered: refused as an upload that is not
      // there, even when the server has looked at the object again. One record, the first.
      expect(await tickets()).toBe(0);
      await attest();
      expect(await add()).toEqual(fails('UPLOAD_NOT_FOUND'));
      expect(await records()).toBe(1);
      expect((await one<{ id: string }>(db, 'select id from public.files where path = $1', [path])).id).toBe(file);

      // The item is removed. Its object is still in storage for a moment: the server deletes
      // it only after cmd_file_release. In that moment the same path is offered again.
      expect(await call(db, world, 'ownerA', 'public.cmd_campaign_remove_asset($1)', [asset])).toEqual(OK);
      expect(await records()).toBe(0);
      await attest();
      expect(await add()).toEqual(fails('UPLOAD_NOT_FOUND'));
      expect(await add('manager')).toEqual(fails('UPLOAD_NOT_FOUND'));
      expect(await records()).toBe(0);
      // … and after the release, and after something new was stored at the same address.
      expect((await one<{ free: boolean }>(db, `select public.cmd_file_release('campaign-assets', $1) as free`, [path])).free).toBe(true);
      await db.query(`delete from storage.objects where bucket_id = 'campaign-assets' and name = $1`, [path]);
      await db.query(`insert into storage.objects (bucket_id, name, owner_id) values ('campaign-assets', $1, $2)`, [path, world.users.ownerA]);
      await attest();
      expect(await add()).toEqual(fails('UPLOAD_NOT_FOUND'));
      expect(await records()).toBe(0);
      expect(await readAs(db, world, 'ownerA', 'select 1 from public.campaign_content($1)', [campaign])).toEqual([]);

      // A path given back before it was ever attached (the server found the wrong type, say) is finished too.
      const { path: refused } = await run<{ path: string }>(db, world, 'ownerA', `public.cmd_campaign_prepare_upload($1, 'image/png', 1000)`, [campaign]);
      await db.query(`insert into storage.objects (bucket_id, name, owner_id) values ('campaign-assets', $1, $2)`, [refused, world.users.ownerA]);
      expect((await one<{ free: boolean }>(db, `select public.cmd_file_release('campaign-assets', $1) as free`, [refused])).free).toBe(true);
      expect(await tickets(refused)).toBe(0);
      await attest(refused);
      expect(await add('ownerA', refused)).toEqual(fails('UPLOAD_NOT_FOUND'));
      expect(await records(refused)).toBe(0);

      // A path nobody prepared has no ticket, whoever owns the object that sits there.
      const unasked = `${campaign}/${randomUUID()}`;
      await db.query(`insert into storage.objects (bucket_id, name, owner_id) values ('campaign-assets', $1, $2)`, [unasked, world.users.ownerA]);
      await attest(unasked);
      expect(await add('ownerA', unasked)).toEqual(fails('UPLOAD_NOT_FOUND'));
    });
  });

  it('keeps the ticket of a slow upload until its file can be attached, however long the sending took', async () => {
    await inWorld(async (db, world) => {
      const campaign = await newDraft(db, world);
      const prepare = async () => (await run<{ path: string }>(db, world, 'ownerA', `public.cmd_campaign_prepare_upload($1, 'video/mp4', 900000000)`, [campaign])).path;
      const expire = (path: string, ago: string) => db.query(`update internal.upload_tickets set expires_at = now() - $2::interval where path = $1`, [path, ago]);
      const kept = async (path: string) => (await one<{ n: number }>(db, 'select count(*)::int as n from internal.upload_tickets where path = $1', [path])).n === 1;
      const arrive = (path: string) => db.query(`insert into storage.objects (bucket_id, name, owner_id) values ('campaign-assets', $1, $2)`, [path, world.users.ownerA]);
      const attach = async (path: string) => {
        await db.query(`select public.cmd_file_attest('campaign-assets', $1, 'video/mp4', 900000000)`, [path]);
        return call(db, world, 'ownerA', `public.cmd_campaign_add_asset($1, $2, 'raw', 'long episode')`, [campaign, path]);
      };

      // Still being sent five hours after its time for starting ran out — long past the life of
      // the link — while other uploads to the same campaign are prepared.
      const slow = await prepare();
      await expire(slow, '5 hours');
      await prepare();
      expect(await kept(slow)).toBe(true);
      await arrive(slow);
      expect(await attach(slow)).toEqual(OK);
      expect(await kept(slow)).toBe(false); // used once

      // Arrived, and attached only days later: a ticket whose file is there is never cleared by time.
      const waiting = await prepare();
      await arrive(waiting);
      await expire(waiting, '3 days');
      await prepare();
      expect(await kept(waiting)).toBe(true);
      expect(await attach(waiting)).toEqual(OK);

      // Never sent: cleared a day after its time ran out, the next time an upload is prepared.
      const abandoned = await prepare();
      await expire(abandoned, '23 hours');
      await prepare();
      expect(await kept(abandoned)).toBe(true);
      await expire(abandoned, '25 hours');
      await prepare();
      expect(await kept(abandoned)).toBe(false);
    });
  });

  it('keeps a campaign file with the client: its uploader reads it only while on the client\u2019s team, and only while the client is active', async () => {
    await inWorld(async (db, world) => {
      await db.query(`update public.memberships set permissions = '{"request_campaign": true}' where id = $1`, [world.memberships.memberA]);
      const campaign = await newDraft(db, world);
      const { file, path } = await attachedFile(db, world, 'memberA', campaign);
      const fromAgency = await attachedFile(db, world, 'manager', campaign);
      const open = (who: Who, f = file) => call<{ path: string }>(db, world, who, 'public.cmd_file_open($1)', [f]);
      const reads = async (who: keyof World['users'], f = file) => (await readAs(db, world, who, 'select id from public.files where id = $1', [f])).length === 1;
      const openings = async () => (await one<{ n: number }>(db, `select count(*)::int as n from public.audit_log where action = 'file.opened' and entity_id = $1`, [file])).n;
      const expectOpen = async (who: keyof World['users'], yes: boolean, f = file) => {
        expect(await reads(who, f), `${who} reads the record`).toBe(yes);
        const answer = await open(who, f);
        if (yes) expect(answer, `${who} opens`).toEqual(OK);
        else expect(answer, `${who} opens`).toEqual(fails('NOT_FOUND'));
      };

      // On the team: the uploader, the client's owner, a colleague, the agency. Not another client.
      for (const who of ['memberA', 'ownerA', 'billingA', 'manager'] as const) await expectOpen(who, true);
      await expectOpen('memberA', true, fromAgency.file); // what the agency added for the client is the client's too
      await expectOpen('ownerB', false);
      expect((await open('memberA')).ok && ((await open('memberA')) as { value: { path: string } }).value.path).toBe(path);
      const before = await openings();

      // Removed from the client's team: the file they sent is not theirs to open, as often as they ask.
      const membership = await one<Record<string, unknown>>(db, 'select user_id, org_id, roles, permissions from public.memberships where id = $1', [world.memberships.memberA]);
      await db.query('delete from public.memberships where id = $1', [world.memberships.memberA]);
      await expectOpen('memberA', false);
      await expectOpen('memberA', false, fromAgency.file);
      expect(await readAs(db, world, 'memberA', 'select id from public.files')).toEqual([]);
      expect(await readAs(db, world, 'memberA', 'select name from storage.objects')).toEqual([]);
      expect(await openings()).toBe(before); // a refusal is not an opening
      for (const who of ['ownerA', 'manager'] as const) await expectOpen(who, true);

      // Back on the team, they open it again; with the client on hold nobody of the client does — the uploader included.
      await db.query('insert into public.memberships (user_id, org_id, roles, permissions) values ($1, $2, $3, $4)', [membership.user_id, membership.org_id, membership.roles, membership.permissions]);
      await expectOpen('memberA', true);
      await db.query(`update public.organizations set status = 'suspended' where id = $1`, [world.orgs.A]);
      for (const who of ['memberA', 'ownerA', 'billingA'] as const) await expectOpen(who, false);
      for (const who of ['manager', 'owner'] as const) await expectOpen(who, true);
      await db.query(`update public.organizations set status = 'active' where id = $1`, [world.orgs.A]);
      await expectOpen('memberA', true);

      // Agency staff who uploaded for a client and then left the agency keep nothing either.
      await db.query('delete from public.memberships where id = $1', [world.memberships.manager]);
      expect(await reads('manager', fromAgency.file)).toBe(false);
      expect(await call(db, world, 'manager', 'public.cmd_file_open($1)', [fromAgency.file])).toEqual(fails('NOT_FOUND'));

      // A file of another purpose is still its owner's to read: the rule above is about campaign files.
      const own = (await one<{ id: string }>(db,
        `insert into public.files (bucket, path, owner_user_id, mime, size_bytes, purpose) values ('private', $1, $2, 'image/png', 10, 'test') returning id`,
        [`own/${randomUUID()}`, world.users.clipperX])).id;
      await expectOpen('clipperX', true, own);
      await expectOpen('clipperY', false, own);
    });
  });

  it('puts the accepted types and the largest size limit on the bucket itself, and keeps them in step with the setting', async () => {
    await inWorld(async (db) => {
      const MB = 1024 * 1024;
      const types = ['video/mp4', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
      const bucket = () => one<{ size_limit: number; allowed_mime_types: string[]; public: boolean }>(db,
        `select file_size_limit::float8 as size_limit, allowed_mime_types, public from storage.buckets where id = 'campaign-assets'`);
      expect(await bucket()).toEqual({ size_limit: 1024 * MB, allowed_mime_types: types, public: false });
      // Every type the bucket takes belongs to a class, and every class has a limit.
      const classes = await db.query(`select internal.upload_class(t) as class, internal.upload_limit_bytes(t)::float8 as bytes from unnest(internal.upload_types()) t`);
      expect(classes.rows.map((r) => r.class)).toEqual(['video', 'video', 'image', 'image', 'image', 'document']);
      expect(classes.rows.map((r) => r.bytes)).toEqual([1024 * MB, 1024 * MB, 20 * MB, 20 * MB, 20 * MB, 20 * MB]);

      await db.query(`update public.settings set value = '{"video": 200, "image": 5, "document": 300}' where key = 'upload_limits_mb'`);
      expect((await bucket()).size_limit).toBe(300 * MB);
      await db.query(`update public.settings set value = '"x"' where key = 'hold_days'`); // another setting leaves it alone
      expect((await bucket()).size_limit).toBe(300 * MB);
      // Without the setting every class falls back to 20 MB, and so does the bucket.
      await db.query(`delete from public.settings where key = 'upload_limits_mb'`);
      expect((await bucket()).size_limit).toBe(20 * MB);
      await db.query(`insert into public.settings (key, value) values ('upload_limits_mb', '{"video": 64, "image": 2, "document": 2}')`);
      expect((await bucket()).size_limit).toBe(64 * MB);
      // A value that is not a number of megabytes is not stored at all.
      await db.query('savepoint limits');
      await expect(db.query(`update public.settings set value = '{"video": "big"}' where key = 'upload_limits_mb'`)).rejects.toThrow(/invalid input syntax/);
      await db.query('rollback to savepoint limits');
      expect((await bucket()).size_limit).toBe(64 * MB);
    });
  });

  it('lists for the server the stored objects that no record points at, once they are old enough', async () => {
    await inWorld(async (db, world) => {
      const folder = world.campaigns.A;
      await db.query(`insert into storage.buckets (id, name) values ('other', 'other')`);
      const put = (name: string, age: string, bucket = 'campaign-assets') =>
        db.query(`insert into storage.objects (bucket_id, name, created_at) values ($1, $2, now() - $3::interval)`, [bucket, name, age]);
      await put(`${folder}/stray-old`, '3 days');
      await put(`${folder}/stray`, '2 hours');
      await put(`${folder}/arriving`, '30 minutes');
      await put(`${folder}/elsewhere`, '3 days', 'other');
      // An object that a record points at, however old, is not a stray.
      await db.query(`update public.files f set bucket = 'campaign-assets' from test_world.labels l where l.id = f.id and l.label = 'fA'`);
      await db.query(
        `insert into storage.objects (bucket_id, name, created_at)
         select 'campaign-assets', f.path, now() - interval '9 days' from public.files f join test_world.labels l on l.id = f.id where l.label = 'fA'`);

      const strays = async (older: string) =>
        (await db.query(`select bucket, path from public.upload_orphans(${older})`)).rows.map((r) => `${r.bucket}:${r.path.split('/')[1]}`);
      expect(await strays(`interval '1 day'`)).toEqual(['campaign-assets:stray-old']);
      expect(await strays('')).toEqual(['campaign-assets:stray-old']); // a day, unless told otherwise
      expect(await strays(`interval '90 minutes'`)).toEqual(['campaign-assets:stray-old', 'campaign-assets:stray']); // oldest first
      // Whatever is asked, a file that may be on its way to being attached is left alone.
      expect(await strays(`interval '1 second'`)).toEqual(['campaign-assets:stray-old', 'campaign-assets:stray']);
      expect(await strays('null')).toEqual(['campaign-assets:stray-old']);

      // The list is the server's alone.
      for (const who of ['owner', 'manager', 'ownerA', 'clipperX'] as const) {
        expect(await call(db, world, who, 'public.upload_orphans()'), who).toEqual(fails(/permission denied/));
      }
    });
  });

  it('tells any signed-in person what may be uploaded: the types, the size limits and how many items', async () => {
    await inWorld(async (db, world) => {
      const rules = (who: Who) => call<Record<string, unknown> | null>(db, world, who, 'public.upload_rules()');
      const expected = {
        types: ['video/mp4', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
        limits_mb: { video: 1024, image: 20, document: 20 },
        max_items: 50,
      };
      for (const who of ['manager', 'memberA', 'ownerB', 'clipperX', 'applicantZ'] as const) {
        expect(await rules(who), who).toEqual({ ok: true, value: expected });
      }
      await db.query(`update public.settings set value = '{"video": 512, "image": 10, "document": 15}' where key = 'upload_limits_mb'`);
      await db.query(`update public.settings set value = '30' where key = 'campaign_content_max_items'`);
      expect(await rules('ownerA')).toEqual({ ok: true, value: { ...expected, limits_mb: { video: 512, image: 10, document: 15 }, max_items: 30 } });
      // Not for a visitor, nor for a session that is not good for anything else.
      expect(await rules(null)).toEqual(fails(/permission denied/));
      expect(await rules('suspendedA')).toEqual({ ok: true, value: null });
      expect(await rules('outsider')).toEqual({ ok: true, value: null });
    });
  });

  it('opens a file only for someone who may read its record, and writes down that they did (SECURITY-PLAN §3.7)', async () => {
    await inWorld(async (db, world) => {
      const files = (await db.query(`select f.id, l.label from public.files f join test_world.labels l on l.id = f.id order by l.label, f.id`)).rows as Array<{ id: string; label: string }>;
      expect(files.map((f) => f.label)).toEqual(['ev', 'ev', 'fA', 'fA2', 'fAudience', 'fB', 'fB2', 'fLeft']);
      const openings = async () => (await one<{ n: number }>(db, `select count(*)::int as n from public.audit_log where action = 'file.opened'`)).n;

      // The rule is the one that guards the `files` table: for every person and every file, the two agree.
      let opened = 0;
      for (const who of Object.keys(world.users) as Array<keyof World['users']>) {
        const readable = new Set((await readAs<{ id: string }>(db, world, who, 'select id from public.files')).map((r) => r.id));
        for (const file of files) {
          const result = await call(db, world, who, 'public.cmd_file_open($1)', [file.id]);
          if (readable.has(file.id)) {
            expect(result, `${who} ${file.label}`).toEqual(OK);
            opened += 1;
          } else {
            const refusal = who === 'suspendedA' || who === 'outsider' ? 'UNAUTHENTICATED' : 'NOT_FOUND';
            expect(result, `${who} ${file.label}`).toEqual(fails(refusal));
          }
        }
      }
      // 5 staff × 8 files, brand A × 3 (four people), brand B × 2, each clipper's one shown file.
      // 'fLeft' is opened by none of them as its uploader: applicantZ, who sent it, is refused.
      expect(opened).toBe(40 + 12 + 2 + 2);
      expect(await call(db, world, 'applicantZ', 'public.cmd_file_open($1)', [files.find((f) => f.label === 'fLeft')!.id])).toEqual(fails('NOT_FOUND'));
      expect(await openings()).toBe(opened); // one row for each time a file was opened, none for a refusal

      const fA = files.find((f) => f.label === 'fA')!;
      const fA2 = files.find((f) => f.label === 'fA2')!;
      await db.query(`update public.campaign_assets set title = 'الحلقة الأولى' where file_id = $1`, [fA.id]);
      const answer = await run<Record<string, unknown>>(db, world, 'clipperX', 'public.cmd_file_open($1)', [fA.id]);
      expect(answer).toEqual({
        bucket: 'private', path: expect.stringMatching(/^fA\//), mime: 'video/mp4', size_bytes: 1000,
        title: 'الحلقة الأولى', campaign_id: world.campaigns.A,
      });
      const row = await one<Record<string, unknown>>(db,
        `select actor_id, actor_role, entity, entity_id, after from public.audit_log where action = 'file.opened' order by id desc limit 1`);
      expect(row).toEqual({
        actor_id: world.users.clipperX, actor_role: 'clipper', entity: 'files', entity_id: fA.id,
        after: { campaign_id: world.campaigns.A, purpose: 'test' },
      });
      // What the agency hides from clippers is not opened by one, and a file that is not there is just not found.
      expect(await call(db, world, 'clipperX', 'public.cmd_file_open($1)', [fA2.id])).toEqual(fails('NOT_FOUND'));
      expect(await call(db, world, 'manager', 'public.cmd_file_open($1)', [randomUUID()])).toEqual(fails('NOT_FOUND'));
      expect(await call(db, world, null, 'public.cmd_file_open($1)', [fA.id])).toEqual(fails(/permission denied/));
      expect(await openings()).toBe(opened + 1);
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('funding a campaign', () => {
  it('BR-6.1 records money received: by finance, for an approved campaign, simulated only, once per key', async () => {
    await inWorld(async (db, world) => {
      const campaign = await approved(db, world);
      const record = (who: Who, amount: number, method = 'simulated', k = key('fund')) =>
        call<string>(db, world, who, 'public.cmd_funding_record($1, $2, $3, $4, $5)', [campaign, amount, method, 'REF-1', k]);
      expect(await record('manager', 1000)).toEqual(fails('FORBIDDEN'));
      expect(await record('ownerA', 1000)).toEqual(fails('NOT_FOUND'));
      expect(await record('finance', 0)).toEqual(fails('VALIDATION_FAILED'));
      expect(await record('finance', 1000, 'simulated', 'short')).toEqual(fails('VALIDATION_FAILED'));
      // D7: no real money until a provider is chosen and the ledger is switched to live.
      expect(await record('finance', 1000, 'bank_transfer')).toEqual(fails('SIMULATION_ONLY'));
      expect(await record('finance', 1000, 'provider')).toEqual(fails('SIMULATION_ONLY'));

      const funding = await account(db, 'client_funding', { org: world.orgs.A });
      const before = await balance(db, funding);
      const k = key('fund');
      const first = await record('finance', 1_000_000, 'simulated', k);
      const again = await record('finance', 1_000_000, 'simulated', k);
      expect(again).toEqual(first); // the same request twice is one payment
      expect(await balance(db, funding)).toBe(before + 1_000_000);
      expect(await record('finance', 999, 'simulated', k)).toEqual(fails('IDEMPOTENCY_KEY_REUSED'));
      const row = await one<Record<string, unknown>>(db, 'select status::text, is_simulated, recorded_by from public.funding_records where id = $1', [(first as { value: string }).value]);
      expect(row).toEqual({ status: 'pending', is_simulated: true, recorded_by: world.users.finance });
      const txn = await one<{ is_simulated: boolean }>(db, `select is_simulated from public.ledger_transactions where idempotency_key = $1`, [`funding:${(first as { value: string }).value}`]);
      expect(txn.is_simulated).toBe(true); // BR-6.17

      // Funding belongs to an approved campaign: not earlier, not later.
      const early = await inReview(db, world);
      expect(await call(db, world, 'finance', `public.cmd_funding_record($1, 1000, 'simulated', null, $2)`, [early, key('fund')])).toEqual(fails('INVALID_STATE'));
    });
  });

  it('BR-6.2, BR-6.23, BR-6.24 allocates rewards, fee and VAT in one balanced entry, for each VAT base — and exactly once', async () => {
    await inWorld(async (db, world) => {
      const cases = [
        { base: 'null', vat: 0, label: 'undecided' }, // not decided: VAT is not computed, and says so
        { base: '"fee_only"', vat: 45_000, label: 'fee_only' },
        { base: '"full"', vat: 345_000, label: 'full' },
      ];
      for (const c of cases) {
        await db.query(`update public.settings set value = $1::jsonb where key = 'vat_base'`, [c.base]);
        const campaign = await approved(db, world);
        const total = 2_000_000 + 300_000 + c.vat;
        const due = await run<{ due: Record<string, unknown>; funded: boolean }>(db, world, 'finance', 'public.campaign_funding($1)', [campaign]);
        expect(due).toMatchObject({ funded: false, simulated: true, due: { rewards: 2_000_000, fee: 300_000, vat: c.vat, total, vat_base: c.label } });

        const funding = await account(db, 'client_funding', { org: world.orgs.A });
        const fees = await account(db, 'agency_fees');
        const vat = await account(db, 'vat_payable');
        const [fundingBefore, feesBefore, vatBefore] = [await balance(db, funding), await balance(db, fees), await balance(db, vat)];
        const confirm = (who: Who) => call<Record<string, unknown>>(db, world, who, 'public.cmd_funding_confirm($1)', [campaign]);
        // The world already left 2,300,000 of client A's money unallocated.
        await run(db, world, 'finance', `public.cmd_funding_record($1, $2, 'simulated', null, $3)`, [campaign, 1, key('fund')]);
        if (fundingBefore + 1 < total) expect(await confirm('finance')).toEqual(fails('FUNDING_INSUFFICIENT'));
        await run(db, world, 'finance', `public.cmd_funding_record($1, $2, 'simulated', null, $3)`, [campaign, total, key('fund')]);
        expect(await confirm('manager')).toEqual(fails('FORBIDDEN'));
        expect(await confirm('ownerA')).toEqual(fails('NOT_FOUND'));
        expect(await confirm('finance')).toEqual({ ok: true, value: expect.objectContaining({ funded: true, total, vat: c.vat }) });
        expect(await confirm('finance')).toEqual({ ok: true, value: { funded: true, repeat: true } }); // nothing posted twice

        expect(await balance(db, await budgetAccount(db, campaign))).toBe(2_000_000);
        expect(await balance(db, fees)).toBe(feesBefore + 300_000);
        expect(await balance(db, vat)).toBe(vatBefore + c.vat);
        expect(await balance(db, funding)).toBe(fundingBefore + 1 + total - total); // the surplus stays the client's credit
        const records = await db.query(`select distinct status::text from public.funding_records where campaign_id = $1`, [campaign]);
        expect(records.rows).toEqual([{ status: 'confirmed' }]);
        expect(await call(db, world, 'finance', `public.cmd_funding_record($1, 5, 'simulated', null, $2)`, [campaign, key('fund')])).toEqual(fails('ALREADY_FUNDED'));
        expect(await reconcile(db)).toEqual([]);
      }
    });
  });

  it('BR-6.24 refuses to guess the VAT base once the ledger is live', async () => {
    await inWorld(async (db, world) => {
      const campaign = await approved(db, world);
      await run(db, world, 'finance', `public.cmd_funding_record($1, 2300000, 'simulated', null, $2)`, [campaign, key('fund')]);
      // The database itself refuses to go live over simulated entries (0026); this test looks past that.
      await db.query('alter table public.settings disable trigger settings_ledger_mode_guard');
      await db.query(`update public.settings set value = '"live"' where key = 'ledger_mode'`);
      expect(await call(db, world, 'finance', 'public.cmd_funding_confirm($1)', [campaign])).toEqual(fails('VAT_BASE_UNSET'));
    });
  });

  it('shows where funding stands to finance, the campaign manager and the client’s billing people only', async () => {
    await inWorld(async (db, world) => {
      const campaign = await approved(db, world);
      const view = (who: keyof World['users']) => run<Record<string, unknown> | null>(db, world, who, 'public.campaign_funding($1)', [campaign]);
      for (const who of ['owner', 'finance', 'manager', 'ownerA', 'billingA'] as const) expect(await view(who)).toMatchObject({ funded: false });
      for (const who of ['reviewer', 'community', 'memberA', 'teamA', 'ownerB', 'clipperX'] as const) expect(await view(who)).toBeNull();
    });
  });
});

describe('clients', () => {
  it('lets a campaign manager open and edit a client account, and the client’s owner edit their own', async () => {
    await inWorld(async (db, world) => {
      const create = (who: Who, name = 'محمصة البن الجديدة') =>
        call<string>(db, world, who, 'public.cmd_client_create($1, $2, $3, $4, $5)', [name, 'New Roastery', '1010000000', null, ' Billing@Roastery.Example ']);
      expect(await create('reviewer')).toEqual(fails('FORBIDDEN'));
      expect(await create('ownerA')).toEqual(fails('NOT_FOUND'));
      expect(await create('manager', ' ')).toEqual(fails('VALIDATION_FAILED'));
      const created = await create('manager');
      if (!created.ok) throw new Error(created.code);
      const org = await one<Record<string, unknown>>(db, 'select type::text, status::text, billing_email::text, commercial_reg from public.organizations where id = $1', [created.value]);
      expect(org).toEqual({ type: 'brand', status: 'active', billing_email: 'billing@roastery.example', commercial_reg: '1010000000' });
      // The agency runs a campaign for the new client before anyone from the client has an account (D3) …
      expect(await call(db, world, 'manager', CREATE, draftParams(created.value))).toEqual(OK);
      // … and invites the client's owner.
      expect(await call(db, world, 'manager', `public.cmd_invite_member($1, 'owner@roastery.example', '{brand_owner}')`, [created.value])).toEqual(OK);

      const update = (who: Who, org_: string, email = 'accounts@a.example') =>
        call(db, world, who, 'public.cmd_client_update($1, $2, $3, $4, $5, $6)', [org_, 'العلامة أ', 'Brand A', '1010101010', '300000000000003', email]);
      expect(await update('ownerA', world.orgs.A)).toEqual(OK);
      expect(await update('manager', world.orgs.A)).toEqual(OK);
      expect(await update('memberA', world.orgs.A)).toEqual(fails('FORBIDDEN'));
      expect(await update('ownerB', world.orgs.A)).toEqual(fails('NOT_FOUND'));
      expect(await update('ownerA', world.orgs.A, 'not-an-email')).toEqual(fails('VALIDATION_FAILED'));
      expect(await update('owner', world.orgs.agency)).toEqual(fails('NOT_FOUND')); // the agency is not a client
    });
  });

  it('closes a suspended client’s dashboard to all its members, and opens it again', async () => {
    await inWorld(async (db, world) => {
      const set = (who: Who, to: string, reason: string | null) => call(db, world, who, 'public.cmd_client_set_status($1, $2, $3)', [world.orgs.A, to, reason]);
      expect(await set('finance', 'suspended', 'سبب وجيه')).toEqual(fails('FORBIDDEN'));
      expect(await set('ownerA', 'suspended', 'سبب وجيه')).toEqual(fails('NOT_FOUND'));
      expect(await set('manager', 'suspended', null)).toEqual(fails('REASON_REQUIRED'));
      expect((await readAs(db, world, 'ownerA', 'select id from public.campaigns')).length).toBeGreaterThan(0);
      const context = (who: Who) => run<Record<string, unknown>>(db, world, who, 'public.session_context()');
      const accountA = { org_id: world.orgs.A, name_ar: 'العلامة أ', name_en: null };
      expect(await context('ownerA')).toMatchObject({ brands: [expect.objectContaining(accountA)], suspended_brands: [] });
      expect(await set('manager', 'suspended', 'فواتير متأخرة')).toEqual(OK);
      expect(await readAs(db, world, 'ownerA', 'select id from public.campaigns')).toEqual([]);
      expect(await call(db, world, 'ownerA', CREATE, draftParams(world.orgs.A))).toEqual(fails('NOT_FOUND'));
      // The application can tell "your client account is suspended" from "you have no account":
      // the suspended account is named, with nothing else about it.
      for (const who of ['ownerA', 'memberA'] as const) {
        expect(await context(who), who).toMatchObject({ brands: [], suspended_brands: [accountA] });
      }
      expect(await context('ownerB')).toMatchObject({ brands: [expect.objectContaining({ org_id: world.orgs.B })], suspended_brands: [] });
      expect(await context('manager')).toMatchObject({ brands: [], suspended_brands: [] });
      expect(await context('clipperX')).toMatchObject({ suspended_brands: [] });
      expect(await set('manager', 'active', null)).toEqual(OK);
      expect((await readAs(db, world, 'ownerA', 'select id from public.campaigns')).length).toBeGreaterThan(0);
      expect(await context('ownerA')).toMatchObject({ brands: [expect.objectContaining(accountA)], suspended_brands: [] });
    });
  });
});
