// The agency's administration (0024): settings changed by the owner and what each of them
// changes, the audit log, a clipper's file and the permanent stop, the operations room, and
// who runs a campaign. A setting whose effect is proven elsewhere is named at the end.
import { afterAll, describe, expect, it } from 'vitest';
import { closePool, createUser, one, rolledBack, type Db } from './helpers';
import {
  accept, acceptedClip, call, clipper, clipperOf, proof, reading, record, reject, rewardCampaign, rewardOf, rowsAs, run, staff, submitClip, suspendedOn, T,
  type Outcome, type Staff,
} from './reward-scene';
import { actAs, actAsSystem } from './world';

afterAll(closePool);

type People = Staff & { owner: string };
const within = (fn: (db: Db, people: People) => Promise<void>) =>
  rolledBack(async (db) => {
    const people = await staff(db);
    const owner = await createUser(db, 'owner');
    await db.query(`insert into public.memberships (user_id, org_id, roles) select $1, id, '{agency_owner}' from public.organizations where type = 'agency'`, [owner]);
    await fn(db, { ...people, owner });
  });
const fails = (code: string, detail?: string) => expect.objectContaining({ ok: false, code, ...(detail === undefined ? {} : { detail }) });
const code = (result: Outcome<unknown>) => (result.ok ? 'ok' : result.code);
const SET = 'public.cmd_setting_update($1, $2::jsonb)';
const set = (db: Db, by: string, key: string, value: unknown) => call(db, by, SET, [key, JSON.stringify(value)]);
const change = (db: Db, people: People, key: string, value: unknown) => run(db, people.owner, SET, [key, JSON.stringify(value)]);
const valueOf = async (db: Db, key: string) => (await one<{ value: unknown }>(db, 'select value from public.settings where key = $1', [key])).value;

describe('settings', () => {
  it('only the owner changes one, with the second step and a recent proof of identity; what was and what is are recorded', () =>
    within(async (db, people) => {
      for (const who of [people.manager, people.finance, people.reviewer, people.community]) expect(await set(db, who, 'hold_days', 5)).toEqual(fails('FORBIDDEN'));
      expect(await set(db, await clipper(db), 'hold_days', 5)).toEqual(fails('NOT_FOUND'));
      expect(await call(db, people.owner, SET, ['hold_days', '5'], 'aal1')).toEqual(fails('NOT_FOUND'));
      await actAs(db, people.owner, { aal: 'aal2', authAgeSeconds: 16 * 60 });
      await db.query('savepoint s');
      await expect(db.query(`select ${SET}`, ['hold_days', '5'])).rejects.toThrow('REAUTH_REQUIRED');
      await db.query('rollback to savepoint s');
      await actAsSystem(db);
      expect(await valueOf(db, 'hold_days')).toBe(3);

      await change(db, people, 'hold_days', 5);
      await change(db, people, 'hold_days', 5); // the same again is no change
      expect(await one(db, `select value, updated_by from public.settings where key = 'hold_days'`)).toEqual({ value: 5, updated_by: people.owner });
      const { rows } = await db.query(`select actor_id, before, after from public.audit_log where action = 'setting.updated'`);
      expect(rows).toEqual([{ actor_id: people.owner, before: { key: 'hold_days', value: 3 }, after: { key: 'hold_days', value: 5 } }]);
    }));

  it('the owner reads them all with their limits; the ones that cannot be changed have none', () =>
    within(async (db, people) => {
      await change(db, people, 'hold_days', 5);
      const read = (who: string) => rowsAs<{ key: string }>(db, who, 'select key, value, kind, rule, updated_by_name from public.settings_list()');
      const rows = await read(people.owner);
      expect(rows.find((row) => row.key === 'hold_days')).toEqual({ key: 'hold_days', value: 5, kind: 'int', rule: { min: 0, max: 90 }, updated_by_name: 'owner' });
      expect(rows.find((row) => row.key === 'ledger_mode')).toMatchObject({ kind: null, rule: null });
      expect(await read(people.manager)).toEqual([]);
    }));

  it('D7 the ledger’s mode, the provider and settings of parts that do not exist are not changed here', () =>
    within(async (db, people) => {
      for (const key of ['ledger_mode', 'payment_provider', 'leaderboard_enabled', 'referrals_enabled']) expect(await set(db, people.owner, key, true)).toEqual(fails('SETTING_LOCKED'));
      expect(await set(db, people.owner, 'nothing', 1)).toEqual(fails('NOT_FOUND'));
      expect(await valueOf(db, 'ledger_mode')).toBe('simulated');
    }));

  it('refuses a value outside its limits or of another kind', () =>
    within(async (db, people) => {
      const wrong: [string, unknown][] = [
        ['hold_days', 91], ['hold_days', -1], ['hold_days', 2.5], ['hold_days', '3'], ['hold_days', null], ['close_submissions_pct', 0], ['close_submissions_pct', 101],
        ['require_dual_control', 'false'], ['min_views_mode', 'other'], ['min_views_mode', null], ['vat_base', 'half'], ['vat_rate', 101], ['vat_rate', 15.123], ['vat_rate', 'x'],
        ['clipper_signup', 'open'], ['upload_limits_mb', { audio: 5 }], ['upload_limits_mb', { image: 0 }], ['upload_limits_mb', {}], ['upload_limits_mb', 5],
        ['fraud_thresholds', { view_jump_pct: 0 }], ['fraud_thresholds', { other: 5 }], ['rate_limits', { sign_in: { max: 0, window_minutes: 1 } }],
        ['rate_limits', { sign_in: { max: 5 } }], ['rate_limits', { unknown: { max: 5, window_minutes: 1 } }], ['rate_limits', { sign_in: { max: 5, window_minutes: 1, x: 1 } }],
      ];
      for (const [key, value] of wrong) expect(await set(db, people.owner, key, value), `${key} ${JSON.stringify(value)}`).toEqual(fails('VALIDATION_FAILED', 'value'));
    }));

  it('a setting of several figures changes only the ones given; clearing is allowed where nothing is a value', () =>
    within(async (db, people) => {
      const before = (await valueOf(db, 'rate_limits')) as Record<string, unknown>;
      await change(db, people, 'rate_limits', { sign_in: { max: 7, window_minutes: 20 } });
      expect(await valueOf(db, 'rate_limits')).toEqual({ ...before, sign_in: { max: 7, window_minutes: 20 } });
      await change(db, people, 'upload_limits_mb', { image: 9 });
      expect(await valueOf(db, 'upload_limits_mb')).toEqual({ image: 9, video: 1024, document: 20 });
      expect((await one<{ n: string }>(db, `select file_size_limit::text as n from storage.buckets where id = 'campaign-assets'`)).n).toBe(String(1024 * 1024 * 1024));
      await change(db, people, 'vat_base', 'fee_only');
      await change(db, people, 'vat_base', null);
      expect(await valueOf(db, 'vat_base')).toBeNull();
    }));
});

describe('what a setting changes', () => {
  /** A campaign in review whose three optional terms are left to the agency's settings. */
  const reviewed = async (db: Db, people: People, terms: Record<string, unknown> = {}) => {
    const org = (await rewardCampaign(db)).org;
    const { id } = await one<{ id: string }>(db, `insert into public.campaigns (org_id, title_ar, platforms, status) values ($1, 'حملة', '{tiktok}', 'in_review') returning id`, [org]);
    await run(db, people.manager, 'public.cmd_campaign_set_terms($1, $2::jsonb)', [id, JSON.stringify({
      pricing_model: 'cpm', rate_per_1000: 1500, min_views: 1000, rewards_budget: 100_000, fee_model: { type: 'percent', percent: 10 },
      starts_at: new Date(Date.now() - 3_600_000).toISOString(), ends_at: new Date(Date.now() + 864e6).toISOString(), ...terms,
    })]);
    await run(db, people.manager, `public.cmd_campaign_publish_terms($1, $2, null, '{}'::jsonb, null, null)`, [id, 'استخدم المقاطع المرفقة فقط، وأضف الوسم.']);
    return id;
  };

  it('close_submissions_pct, earning_window_days, hold_days: what a new campaign starts from', () =>
    within(async (db, people) => {
      await change(db, people, 'close_submissions_pct', 80);
      await change(db, people, 'earning_window_days', 14);
      await change(db, people, 'hold_days', 7);
      const id = await reviewed(db, people);
      expect(await one(db, 'select close_submissions_pct::int as pct, earning_window_days as days, hold_days as hold from public.campaigns where id = $1', [id])).toEqual({ pct: 80, days: 14, hold: 7 });
    }));

  it('BR-5.3 min_views_mode reaches campaigns approved afterwards, and never one that was agreed before', () =>
    within(async (db, people) => {
      const first = await reviewed(db, people);
      await run(db, people.manager, 'public.cmd_campaign_approve($1)', [first]);
      await change(db, people, 'min_views_mode', 'excess');
      const second = await reviewed(db, people);
      await run(db, people.manager, 'public.cmd_campaign_approve($1)', [second]);
      await run(db, people.manager, `public.cmd_campaign_publish_terms($1, $2, null, '{}'::jsonb, 'توضيح', null)`, [first, 'استخدم المقاطع المرفقة فقط، وأضف الوسم الثاني.']);
      const modes = await db.query(`select campaign_id, version, terms ->> 'min_views_mode' as mode from public.campaign_terms_versions where campaign_id = any ($1) order by version, terms ->> 'min_views_mode'`, [[first, second]]);
      expect(modes.rows).toEqual([
        { campaign_id: second, version: 1, mode: 'excess' }, { campaign_id: first, version: 1, mode: 'threshold' }, { campaign_id: first, version: 2, mode: 'threshold' },
      ]);

      // The engine follows the version, whatever the setting says now.
      const kept = await rewardCampaign(db, { terms: { ...T, min_views_mode: 'threshold' } as typeof T });
      const clip = await acceptedClip(db, people, kept);
      await reading(db, people, clip, 5000);
      expect(await rewardOf(db, clip)).toMatchObject({ accrued: 7500 });
      const other = await rewardCampaign(db, { terms: { ...T, min_views_mode: 'excess' } as typeof T });
      const less = await acceptedClip(db, people, other);
      await reading(db, people, less, 5000);
      expect(await rewardOf(db, less)).toMatchObject({ accrued: 6000 });
    }));

  it('appeal_window_days: how long a rejection may be appealed', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await submitClip(db, campaign);
      await reject(db, people, clip);
      const me = await clipperOf(db, clip);
      const until = async () => new Date((await run<{ appeal_until: string }>(db, me, 'public.clipper_clip_results($1)', [clip])).appeal_until).getTime();
      const before = await until();
      await change(db, people, 'appeal_window_days', 2);
      expect(Math.round((before - (await until())) / 864e5)).toBe(5);
    }));

  it('fix_window_hours, fraud_thresholds, require_dual_control: a deadline, a flag by itself, and one person doing both steps', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      await change(db, people, 'fix_window_hours', 10);
      const fix = await submitClip(db, campaign);
      await run(db, people.reviewer, `public.cmd_clip_review($1, 'request_changes', 'F1', 'أضف الوسم')`, [fix]);
      const { hours } = await one<{ hours: number }>(db, `select round(extract(epoch from fix_deadline - now()) / 3600)::int as hours from public.clips where id = $1`, [fix]);
      expect(hours).toBe(10);

      await change(db, people, 'fraud_thresholds', { view_jump_pct: 100 });
      const clip = await acceptedClip(db, people, campaign);
      await reading(db, people, clip, 1000, new Date(Date.now() - 60_000));
      const second = await record(db, people, clip, 2500);
      const own = () => call(db, people.reviewer, 'public.cmd_view_reading_approve($1, null)', [second]);
      expect(await own()).toEqual(fails('DUAL_CONTROL_REQUIRED'));
      await change(db, people, 'require_dual_control', false);
      expect(code(await own())).toBe('ok');
      expect((await one<{ signal: string }>(db, 'select signal from public.fraud_flags where clip_id = $1', [clip])).signal).toBe('views_jump');
    }));

  it('vat_rate and vat_base: what a campaign must receive', () =>
    within(async (db, people) => {
      const id = await reviewed(db, people);
      await run(db, people.manager, 'public.cmd_campaign_approve($1)', [id]);
      const due = async () => (await run<{ due: { vat: number | null; total: number | null } }>(db, people.finance, 'public.campaign_funding($1)', [id])).due;
      await change(db, people, 'vat_base', 'fee_only');
      expect(await due()).toMatchObject({ vat: 1500, total: 111_500 });
      await change(db, people, 'vat_rate', 5);
      expect(await due()).toMatchObject({ vat: 500, total: 110_500 });
      await change(db, people, 'vat_base', 'full');
      expect(await due()).toMatchObject({ vat: 5500, total: 115_500 });
    }));

  it('invite_ttl_days and reauth_window_minutes: how long an invitation and a proof of identity last', () =>
    within(async (db, people) => {
      const { org } = await rewardCampaign(db);
      await change(db, people, 'invite_ttl_days', 2);
      await run(db, people.owner, `public.cmd_invite_member($1, 'someone@example.test', '{brand_member}', '{}'::jsonb)`, [org]);
      const { days } = await one<{ days: number }>(db, 'select round(extract(epoch from expires_at - now()) / 86400)::int as days from public.invitations where org_id = $1', [org]);
      expect(days).toBe(2);
      await change(db, people, 'reauth_window_minutes', 60);
      await actAs(db, people.owner, { aal: 'aal2', authAgeSeconds: 50 * 60 });
      await db.query(`select ${SET}`, ['hold_days', '4']);
      await actAsSystem(db);
      expect(await valueOf(db, 'hold_days')).toBe(4);
    }));

  it('session_idle_minutes_other: when a clipper’s idle session ends', () =>
    within(async (db, people) => {
      const user = await clipper(db);
      const limit = async () => (await one<{ m: number }>(db, 'select internal.session_idle_minutes($1) as m', [user])).m;
      expect(await limit()).toBe(43_200);
      await change(db, people, 'session_idle_minutes_other', 60);
      expect(await limit()).toBe(60);
    }));

  it('clipper_signup, clipper_min_age: whether and from what age a clipper may apply', () =>
    within(async (db, people) => {
      await change(db, people, 'clipper_signup', 'invite_only');
      await change(db, people, 'clipper_min_age', 21);
      expect(await one(db, `select public.signup_options() as o`)).toMatchObject({ o: { clipper_signup: 'invite_only' } });
      expect(await run(db, await clipper(db), 'public.clipper_application_options()')).toMatchObject({ min_age: 21 });
    }));

  it('evidence_retention_months: when a proof is removed, and only then', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      await reading(db, people, clip, 5000);
      const open = await rewardCampaign(db);
      await proof(db, people.reviewer, await submitClip(db, open));
      const due = async () => (await db.query('select file_id, path from public.expired_proofs()')).rows as { file_id: string; path: string }[];
      const { id: file } = await one<{ id: string }>(db, `select evidence_file_id as id from public.view_snapshots where clip_id = $1`, [clip]);
      await db.query(`update public.campaigns set status = 'completed' where id = $1`, [campaign.id]);
      await db.query(`update public.campaigns set status = 'settled', settled_at = now() - interval '100 days' where id = $1`, [campaign.id]);
      expect(await due()).toEqual([]);
      expect((await one<{ ok: boolean }>(db, 'select public.cmd_proof_removed($1) as ok', [file])).ok).toBe(false);
      await change(db, people, 'evidence_retention_months', 3);
      expect(await due()).toMatchObject([{ file_id: file }]);
      expect(code(await call(db, people.reviewer, 'public.cmd_file_open($1)', [file]))).toBe('ok');
      expect((await one<{ ok: boolean }>(db, 'select public.cmd_proof_removed($1) as ok', [file])).ok).toBe(true);
      expect(await due()).toEqual([]);
      expect(await call(db, people.reviewer, 'public.cmd_file_open($1)', [file])).toEqual(fails('NOT_FOUND'));
      const detail = await run<{ readings: { views: number; proof: unknown }[] }>(db, people.reviewer, 'public.clip_reward_detail($1)', [clip]);
      expect(detail.readings).toMatchObject([{ views: 5000, proof: null }]); // the count and its approval stay
    }));

  // Proven with the part they belong to: social_accounts_max, social_account_claim_hours and the
  // limit on submissions (clip-submission), campaign_content_max_items and upload_limits_mb
  // (campaigns, storage), rate_limits and session_idle_minutes_agency (identity-commands).
});

describe('the audit log', () => {
  it('is read by the owner alone, newest first, by part, person, record and day', () =>
    within(async (db, people) => {
      await change(db, people, 'hold_days', 5);
      const user = await clipper(db);
      await run(db, people.manager, 'public.cmd_clipper_suspend($1, $2)', [user, 'يحتاج تحققاً']);
      const read = (who: string, args = '') => rowsAs<{ id: string; action: string; actor_name: string }>(db, who, `select id, action, actor_name from public.audit_entries(${args})`);
      const all = await read(people.owner);
      expect(all.slice(0, 2)).toMatchObject([{ action: 'clipper.suspended', actor_name: 'campaign_manager' }, { action: 'setting.updated', actor_name: 'owner' }]);
      expect(await read(people.owner, `p_group => 'setting'`)).toHaveLength(1);
      expect(await read(people.owner, `p_actor => '${people.manager}', p_entity => '${user}'`)).toHaveLength(1);
      expect(await read(people.owner, `p_to => now() - interval '1 day'`)).toEqual([]);
      expect((await read(people.owner, `p_before => ${all[0]!.id}`))[0]).toMatchObject({ action: 'setting.updated' });
      for (const who of [people.manager, people.finance, people.reviewer, people.community, user]) expect(await read(who)).toEqual([]);
    }));
});

describe('clippers', () => {
  it('BR-7.3 a manager stops one for good with a reason; only the owner takes that back, and only as far as suspended', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      const user = await clipperOf(db, clip);
      await reading(db, people, clip, 5000);
      const BAN = 'public.cmd_clipper_ban($1, $2)';
      const UNBAN = 'public.cmd_clipper_unban($1, $2)';
      for (const who of [people.community, people.reviewer, people.finance]) expect(await call(db, who, BAN, [user, 'سبب واضح'])).toEqual(fails('FORBIDDEN'));
      expect(await call(db, people.manager, BAN, [user, ' '])).toEqual(fails('REASON_REQUIRED'));
      await run(db, people.manager, BAN, [user, 'مشاهدات مصطنعة متكررة']);
      expect(await call(db, people.manager, BAN, [user, 'مرة أخرى'])).toEqual(fails('INVALID_STATE'));
      expect(await call(db, people.manager, 'public.cmd_clipper_reinstate($1)', [user])).toEqual(fails('INVALID_STATE'));
      expect(await call(db, user, `public.cmd_clip_submit($1, (select id from public.social_accounts where clipper_id = $2 limit 1), 'https://www.tiktok.com/@h/video/1')`, [campaign.id, user])).toMatchObject({ ok: false });
      expect(await rewardOf(db, clip)).toMatchObject({ accrued: 7500, reversed: 0 }); // BR-8.4
      expect(await call(db, people.manager, UNBAN, [user, 'بالخطأ'])).toEqual(fails('FORBIDDEN'));
      await run(db, people.owner, UNBAN, [user, 'أُوقف بالخطأ']);
      expect((await one<{ status: string }>(db, 'select status::text from public.clipper_profiles where user_id = $1', [user])).status).toBe('suspended');
      await run(db, people.manager, 'public.cmd_clipper_reinstate($1)', [user]);
      const file = await run<{ history: { action: string; note: string | null }[] }>(db, people.community, 'public.clipper_file($1)', [user]);
      expect(file.history.map((step) => step.action)).toEqual(['clipper.reinstated', 'clipper.unbanned', 'clipper.banned']);
      expect(file.history[2]).toMatchObject({ note: 'مشاهدات مصطنعة متكررة' });
    }));

  it('the file holds their contact, clips, money and campaigns; flags are for managers; nobody else reads it', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      const user = await clipperOf(db, clip);
      await db.query(`insert into public.campaign_participants (campaign_id, clipper_id, accepted_terms_version) values ($1, $2, 1)`, [campaign.id, user]);
      await reading(db, people, clip, 5000);
      await suspendedOn(db, people, clip);
      const read = (who: string) => run<Record<string, unknown> | null>(db, who, 'public.clipper_file($1)', [user]);
      expect(await read(people.manager)).toMatchObject({
        clipper: { id: user, status: 'approved', email: expect.stringContaining('@') }, money: { pending: 7500, available: 0, paid: 0, is_simulated: true },
        views: { views: 5000, source: 'manual' }, clips: { total: 1, suspended: 1, approved: 0 }, flags: { open: 1, confirmed: 0 },
        accounts: [{ platform: 'tiktok', verified: true }], campaigns: [{ id: campaign.id, clips: 1, participation: 'joined' }], recent: [{ id: clip }], can: { manage: true, unban: false },
      });
      expect(await read(people.community)).toMatchObject({ flags: null, can: { manage: false, unban: false } });
      for (const who of [people.finance, people.reviewer, user, campaign.owner]) expect(await read(who)).toBeNull();
    }));
});

describe('the operations room', () => {
  it('gives each role the queues it works, with how many wait and since when', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const waiting = await submitClip(db, campaign, undefined, 2);
      const clip = await acceptedClip(db, people, campaign);
      await record(db, people, clip, 5000);
      // The list shows the eight that end first, and other files leave campaigns behind.
      await db.query(`set local session_replication_role = replica`);
      await db.query(`update public.campaigns set ends_at = now() + interval '1 hour' where id = $1`, [campaign.id]);
      await db.query(`set local session_replication_role = origin`);
      type Room = { queues: { queue: string; count: number; since: string | null }[]; daily: { clips: number }[] | null; running: { id: string; budget: number }[] | null };
      const read = (who: string) => run<Room | null>(db, who, 'public.operations_overview()');
      const names = (room: Room | null) => room!.queues.map((q) => q.queue).sort();
      const manager = await read(people.manager);
      expect(names(manager)).toEqual(['appeals', 'applications', 'campaigns', 'clips', 'flags', 'funding', 'pauses', 'requests', 'tickets']);
      expect(names(await read(people.reviewer))).toEqual(['accounts', 'clips', 'flags', 'readings']);
      expect(names(await read(people.finance))).toEqual(['funding', 'methods', 'refunds', 'withdrawals']);
      expect(names(await read(people.community))).toEqual(['accounts', 'applications', 'requests', 'tickets']);
      expect(names(await read(people.owner))).toHaveLength(14);
      const { at } = await one<{ at: Date }>(db, 'select submitted_at as at from public.clips where id = $1', [waiting]);
      const clips = manager!.queues.find((q) => q.queue === 'clips')!;
      expect(clips.count).toBe((await one<{ n: number }>(db, `select count(*)::int as n from public.clips where status in ('submitted', 'in_review')`)).n);
      expect(new Date(clips.since!).getTime()).toBeLessThanOrEqual(at.getTime());
      expect(manager!.daily).toHaveLength(14);
      expect(manager!.running).toEqual(expect.arrayContaining([expect.objectContaining({ id: campaign.id, budget: 100_000 })]));
      expect(await read(people.community)).toMatchObject({ daily: null, running: null });
      for (const who of [campaign.owner, await clipperOf(db, clip)]) expect(await read(who)).toBeNull();
    }));
});

describe('who runs a campaign', () => {
  it('a manager hands it to another manager, who is told; nobody else is offered or accepted', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const ASSIGN = 'public.cmd_campaign_assign_manager($1, $2)';
      const offered = await rowsAs<{ user_id: string }>(db, people.manager, 'select user_id from public.campaign_managers()');
      expect(offered.map((row) => row.user_id)).toEqual(expect.arrayContaining([people.manager, people.manager2, people.owner]));
      expect(offered.map((row) => row.user_id)).not.toContain(people.finance);
      expect(await rowsAs(db, people.finance, 'select user_id from public.campaign_managers()')).toEqual([]);
      expect(await call(db, people.finance, ASSIGN, [campaign.id, people.manager2])).toEqual(fails('FORBIDDEN'));
      expect(await call(db, people.manager, ASSIGN, [campaign.id, people.finance])).toEqual(fails('VALIDATION_FAILED', 'manager'));
      await run(db, people.manager, ASSIGN, [campaign.id, people.manager2]);
      expect((await one<{ m: string }>(db, 'select managed_by as m from public.campaigns where id = $1', [campaign.id])).m).toBe(people.manager2);
      expect((await one<{ n: number }>(db, `select count(*)::int as n from public.notifications where user_id = $1 and kind = 'campaign.assigned'`, [people.manager2])).n).toBe(1);
      await accept(db, people, await submitClip(db, campaign));
    }));
});
