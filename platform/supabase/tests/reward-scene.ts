// What the tests of views and rewards share: staff in pairs (BR-1.2 needs two), a funded
// campaign whose instructions carry the given terms, clips in it, and readings entered and
// approved through the real commands. The figures are test figures, not decisions.
import { randomUUID } from 'node:crypto';
import type { Db } from './helpers';
import { account, createBrand, createUser, one, transfer } from './helpers';
import { actAs, actAsSystem } from './world';

export type Outcome<T> = { ok: true; value: T } | { ok: false; code: string; detail?: string };

/** Calls one function as a signed-in person and gives its result, or the code it raised. */
export async function call<T = unknown>(db: Db, user: string, sql: string, params: unknown[] = [], aal: 'aal1' | 'aal2' = 'aal2'): Promise<Outcome<T>> {
  await db.query('savepoint cmd');
  try {
    await actAs(db, user, { aal });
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
export async function run<T = unknown>(db: Db, user: string, sql: string, params: unknown[] = []): Promise<T> {
  const result = await call<T>(db, user, sql, params);
  if (!result.ok) throw new Error(`${sql}: ${result.code} ${result.detail ?? ''}`);
  return result.value;
}

/** Rows as this person may read them. */
export async function rowsAs<T = Record<string, unknown>>(db: Db, user: string, sql: string, params: unknown[] = [], aal: 'aal1' | 'aal2' = 'aal2'): Promise<T[]> {
  await actAs(db, user, { aal });
  const { rows } = await db.query(sql, params);
  await actAsSystem(db);
  return rows as T[];
}

export interface Staff {
  reviewer: string;
  reviewer2: string;
  manager: string;
  manager2: string;
  finance: string;
  community: string;
}

export async function staff(db: Db): Promise<Staff> {
  const member = async (role: string) => {
    const user = await createUser(db, role);
    await db.query(
      `insert into public.memberships (user_id, org_id, roles) select $1, id, array[$2]::public.member_role[] from public.organizations where type = 'agency'`,
      [user, role],
    );
    return user;
  };
  return {
    reviewer: await member('reviewer'),
    reviewer2: await member('reviewer'),
    manager: await member('campaign_manager'),
    manager2: await member('campaign_manager'),
    finance: await member('finance'),
    community: await member('community'),
  };
}

export interface Terms {
  pricing_model: 'cpm' | 'fixed' | 'hybrid';
  rate_per_1000: number | null;
  fixed_reward: number | null;
  min_views: number;
  clip_cap: number | null;
  clipper_cap: number | null;
  hold_days: number;
  earning_window_days: number;
}
export const T: Terms = { pricing_model: 'cpm', rate_per_1000: 1500, fixed_reward: null, min_views: 1000, clip_cap: 30_000, clipper_cap: 50_000, hold_days: 3, earning_window_days: 30 };

export interface Campaign {
  id: string;
  org: string;
  owner: string;
  budget: number;
}

/** A running campaign, paid for, with these terms in the version clips are submitted under. */
export async function rewardCampaign(db: Db, { budget = 100_000, terms = {}, closeAt = null }: { budget?: number; terms?: Partial<Terms>; closeAt?: number | null } = {}): Promise<Campaign> {
  const t = { ...T, ...terms };
  const org = await createBrand(db);
  const owner = await createUser(db, 'client');
  await db.query(`insert into public.memberships (user_id, org_id, roles) values ($1, $2, '{brand_owner}')`, [owner, org]);
  const { id } = await one<{ id: string }>(
    db,
    `insert into public.campaigns (org_id, title_ar, platforms, status, pricing_model, rate_per_1000, fixed_reward, min_views, clip_cap, clipper_cap,
                                   hold_days, earning_window_days, rewards_budget, fee_amount, starts_at, ends_at, current_terms_version, close_submissions_pct)
     values ($1, 'حملة اختبار', '{tiktok}', 'active', $2, $3, $4, $5, $6, $7, $8, $9, $10, 0, now() - interval '60 days', now() + interval '60 days', 1, $11) returning id`,
    [org, t.pricing_model, t.rate_per_1000, t.fixed_reward, t.min_views, t.clip_cap, t.clipper_cap, t.hold_days, t.earning_window_days, budget, closeAt],
  );
  await db.query(`insert into public.campaign_terms_versions (campaign_id, version, body_ar, terms) values ($1, 1, 'التعليمات', $2)`, [id, JSON.stringify(t)]);
  const funding = await account(db, 'client_funding', { org });
  await transfer(db, await account(db, 'external'), funding, budget, { kind: 'funding_recorded' });
  await db.query(`select internal.ledger_transfer('campaign_funded', $1, $2, $3, $4, true, null, $5)`, [`funded-${id}`, funding, await account(db, 'campaign_budget', { campaign: id }), budget, id]);
  return { id, org, owner, budget };
}

/** An approved clipper with a verified account. */
export async function clipper(db: Db): Promise<string> {
  const user = await createUser(db, 'clipper');
  await db.query(`insert into public.clipper_profiles (user_id, display_name, status) values ($1, 'كليبر اختبار', 'approved')`, [user]);
  await db.query(`insert into public.social_accounts (clipper_id, platform, handle, verified_at) values ($1, 'tiktok', $2, now())`, [user, `h_${user.slice(0, 8)}`]);
  return user;
}

/** A clip waiting for review. Its row is written directly: submitting is Module 5's to prove. */
export async function submitClip(db: Db, campaign: Campaign, by?: string, daysAgo = 1): Promise<string> {
  const user = by ?? (await clipper(db));
  const key = randomUUID();
  const { id } = await one<{ id: string }>(
    db,
    `insert into public.clips (campaign_id, clipper_id, social_account_id, platform, url, platform_video_id, terms_version, submitted_at)
     select $1, $2, a.id, 'tiktok', 'https://www.tiktok.com/@h/video/' || $3::text, $3, 1, now() - make_interval(days => $4)
       from public.social_accounts a where a.clipper_id = $2 returning id`,
    [campaign.id, user, key, daysAgo],
  );
  return id;
}

export const accept = (db: Db, people: Staff, clip: string) => run(db, people.reviewer, `public.cmd_clip_review($1, 'approve')`, [clip]);
export const reject = (db: Db, people: Staff, clip: string) => run(db, people.reviewer, `public.cmd_clip_review($1, 'reject', 'R1', 'ليس من المصادر')`, [clip]);

export async function acceptedClip(db: Db, people: Staff, campaign: Campaign, by?: string): Promise<string> {
  const id = await submitClip(db, campaign, by);
  await accept(db, people, id);
  return id;
}

/** A proof as it stands once the file was sent and looked at: its path. */
export async function proof(db: Db, by: string, clip: string, mime = 'image/png'): Promise<string> {
  const { path } = await run<{ path: string }>(db, by, 'public.cmd_view_proof_prepare($1, $2, 1000)', [clip, mime]);
  await db.query(`insert into storage.objects (bucket_id, name, owner_id) values ('view-proofs', $1, $2)`, [path, by]);
  await db.query(`select public.cmd_file_attest('view-proofs', $1, $2, 1000)`, [path, mime]);
  return path;
}

export const RECORD = 'public.cmd_view_reading_record($1, $2, $3, $4)';
export const APPROVE = 'public.cmd_view_reading_approve($1, null)';

/**
 * A reading entered by the first reviewer, taken a minute ago: the database measures "not in the
 * future" from the start of the transaction, which on a slow machine is seconds behind the clock.
 */
export async function record(db: Db, people: Staff, clip: string, views: number, at: Date = new Date(Date.now() - 60_000)): Promise<string> {
  const path = await proof(db, people.reviewer, clip);
  return (await run<{ snapshot_id: string }>(db, people.reviewer, RECORD, [clip, views, at.toISOString(), path])).snapshot_id;
}

/** Entered by the first reviewer and approved by the second. */
export async function reading(db: Db, people: Staff, clip: string, views: number, at?: Date): Promise<string> {
  const id = await record(db, people, clip, views, at);
  await run(db, people.reviewer2, APPROVE, [id]);
  return id;
}

export interface Reward {
  reserved: number;
  accrued: number;
  released: number;
  reversed: number;
  uncovered: number;
}
export const rewardOf = (db: Db, clip: string) =>
  one<Reward>(db, 'select reserved::int, accrued::int, released::int, reversed::int, uncovered::int from public.reward_accruals where clip_id = $1', [clip]);

export async function balanceOf(db: Db, kind: string, scope: { org?: string; campaign?: string; clipper?: string } = {}): Promise<number> {
  const { value } = await one<{ value: string }>(db, 'select internal.ledger_balance_of($1, $2, $3, $4) as value', [kind, scope.org ?? null, scope.campaign ?? null, scope.clipper ?? null]);
  return Number(value);
}
export const statusOf = async (db: Db, clip: string) => (await one<{ status: string }>(db, 'select status::text from public.clips where id = $1', [clip])).status;
export const clipperOf = async (db: Db, clip: string) => (await one<{ clipper_id: string }>(db, 'select clipper_id from public.clips where id = $1', [clip])).clipper_id;
/** The periodic release, as if this many days had passed. */
export const release = async (db: Db, days = 0) => (await one<{ n: number }>(db, 'select internal.rewards_run_due(now() + make_interval(days => $1)) as n', [days])).n;

export const RAISE = 'public.cmd_fraud_flag_raise($1, $2, $3::public.flag_severity, $4)';
export const RESOLVE = 'public.cmd_fraud_flag_resolve($1, $2, $3)';
export const REVERSE = 'public.cmd_clip_reverse($1, $2, $3, $4)';

/** Flagged by the first manager and stopped by them. Returns the flag. */
export async function suspendedOn(db: Db, people: Staff, clip: string, signal = 'other'): Promise<string> {
  const { flag_id } = await run<{ flag_id: string }>(db, people.manager, RAISE, [clip, signal, 'medium', 'تفاعل غير معتاد']);
  await run(db, people.manager, 'public.cmd_clip_suspend($1, $2)', [clip, 'للتحقق من المشاهدات']);
  return flag_id;
}
