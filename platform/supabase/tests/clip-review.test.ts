// Clips, second half (migration 0019): the agency's decision (BUSINESS-RULES §3.5), the time to
// fix and its expiry (§3.6), the client's opinion (§3.7), clips of a campaign that stopped
// (§3.8, §2.8), the list of reasons, and the readers of clips. Every command is called as a
// signed-in person, the way the application calls it; test names carry the rule they prove.
// Clips are submitted through cmd_clip_submit, never written by hand.
import { afterAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { closePool, committed, getPool, one, rolledBack } from './helpers';
import { actAs, actAsAnon, actAsSystem, buildWorld, type SessionOptions, type World } from './world';

type Db = pg.PoolClient;
type Who = keyof World['users'] | null;
type Outcome<T> = { ok: true; value: T } | { ok: false; code: string; detail?: string };

const AGENCY_STAFF = ['owner', 'manager', 'reviewer', 'finance', 'community'];

function inWorld(fn: (db: Db, world: World) => Promise<void>): Promise<void> {
  return rolledBack(async (db) => fn(db, await buildWorld(db)));
}

/** Calls a command with a given session and returns its result, or the code it raised. */
async function callAs<T = unknown>(db: Db, user: string | null, session: SessionOptions, sql: string, params: unknown[] = []): Promise<Outcome<T>> {
  await db.query('savepoint cmd');
  try {
    if (user === null) await actAsAnon(db);
    else await actAs(db, user, session);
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

const sessionOf = (who: Who): SessionOptions => (who !== null && AGENCY_STAFF.includes(who) ? { aal: 'aal2' } : {});

/** The same as a persona of the test world. */
function call<T = unknown>(db: Db, world: World, who: Who, sql: string, params: unknown[] = []): Promise<Outcome<T>> {
  return callAs<T>(db, who === null ? null : world.users[who], sessionOf(who), sql, params);
}

/** The same, for a call that must succeed. */
async function run<T = unknown>(db: Db, world: World, who: Who, sql: string, params: unknown[] = []): Promise<T> {
  const result = await call<T>(db, world, who, sql, params);
  if (!result.ok) throw new Error(`${sql} failed for ${who}: ${result.code} ${result.detail ?? ''}`);
  return result.value;
}

/** A statement as the database owner, which may be refused by the table itself. */
async function asOwner(db: Db, sql: string, params: unknown[] = []): Promise<Outcome<null>> {
  await db.query('savepoint own');
  try {
    await db.query(sql, params);
    await db.query('release savepoint own');
    return { ok: true, value: null };
  } catch (error) {
    await db.query('rollback to savepoint own');
    return { ok: false, code: (error as Error).message, detail: (error as { detail?: string }).detail };
  }
}

const fails = (code: string | RegExp) => expect.objectContaining({ ok: false, code: expect.stringMatching(code) });
const OK = expect.objectContaining({ ok: true });
const NOBODY = /UNAUTHENTICATED|permission denied/;

/** Rows a persona can read, the way the Data API would return them. */
async function readAs<T = Record<string, unknown>>(db: Db, world: World, who: keyof World['users'], sql: string, params: unknown[] = []): Promise<T[]> {
  await actAs(db, world.users[who], sessionOf(who));
  const { rows } = await db.query(sql, params);
  await actAsSystem(db);
  return rows as T[];
}

const SUBMIT = 'public.cmd_clip_submit($1, $2, $3)';
const START = 'public.cmd_clip_start_review($1)';
const REVIEW = 'public.cmd_clip_review($1, $2::public.review_decision, $3, $4)';
const OPINION = 'public.cmd_clip_client_review($1, $2::public.review_decision, $3, $4)';
const RESUBMIT = 'public.cmd_clip_resubmit($1, $2)';
const SAVE_REASON = 'public.cmd_rejection_reason_save($1, $2::public.reason_kind, $3, $4, $5, $6)';
const DETAIL = 'public.clip_detail($1)';
const QUEUE = 'select * from public.clip_review_queue($1, $2, $3::public.platform_t)';
const MINE = 'select * from public.clipper_clips($1, $2)';
const CLIENT = 'select * from public.brand_clips($1, $2, $3)';
const COUNTS = 'public.clip_counts($1, $2, $3)';
const SETTLE = 'public.cmd_campaign_settle($1)';

type Submitted = { clip_id: string; platform: string; url: string };
type ClipRow = {
  status: string; submitted_at: Date; resubmitted_at: Date | null; resubmission_count: number; resubmit_note: string | null;
  review_started_by: string | null; review_started_at: Date | null; fix_deadline: Date | null; decided_at: Date | null;
  url: string; terms_version: number;
};
type Review = { reviewer_id: string | null; side: string; decision: string; reason_code: string | null; note: string | null };
type Round = { side: string; decision: string; reason_code: string | null; reason_label_en: string | null; note: string | null; by_name: string | null; by_system: boolean };
type Detail = {
  audience: string; clip: Record<string, unknown>; campaign: Record<string, unknown>; account: Record<string, unknown>;
  instructions: Record<string, unknown>; resubmit_note: string | null; rounds: Round[]; [key: string]: unknown;
};
type Listed = { clip_id: string; [key: string]: unknown };
type Counts = { total: number; waiting: number; needs_changes: number; approved: number; rejected: number; awaiting_opinion: number };

const clipRow = (db: Db, clip: string) => one<ClipRow>(db, 'select * from public.clips where id = $1', [clip]);
const statusOf = async (db: Db, clip: string) => (await clipRow(db, clip)).status;
const reviewsOf = async (db: Db, clip: string) =>
  (await db.query('select reviewer_id, reviewer_side::text as side, decision::text, reason_code, note from public.clip_reviews where clip_id = $1 order by at', [clip])).rows as Review[];
const auditOf = async (db: Db, clip: string, action: string) =>
  (await db.query(`select actor_id, actor_role, before, after from public.audit_log where entity = 'clips' and entity_id = $1 and action = $2 order by id`, [clip, action])).rows;
/** Notifications about clips, as "who: kind". */
const toldAbout = async (db: Db, clip: string) =>
  (await db.query(`select (select l.label from test_world.labels l where l.id = n.user_id) || ': ' || n.kind as line
                     from public.notifications n where n.link = $1 order by n.kind`, [`/clipper/clips/${clip}`])).rows.map((r) => r.line as string);
const ids = (rows: Listed[]) => rows.map((row) => row.clip_id);
const titleOf = async (db: Db, campaign: string) => (await one<{ title_ar: string }>(db, 'select title_ar from public.campaigns where id = $1', [campaign])).title_ar;

/** clipperX holds a verified TikTok account and submits clips to campaign A, each through the command. */
async function scene(db: Db, world: World) {
  const { account_id: account } = await run<{ account_id: string }>(db, world, 'clipperX', `public.cmd_social_account_add('tiktok', 'rayan.clips', 'consent-v1')`);
  await run(db, world, 'clipperX', 'public.cmd_social_account_request_check($1)', [account]);
  await run(db, world, 'reviewer', 'public.cmd_social_account_verify($1, true, null)', [account]);
  let n = 0;
  const submit = async () =>
    (await run<Submitted>(db, world, 'clipperX', SUBMIT, [world.campaigns.A, account, `https://www.tiktok.com/@rayan.clips/video/73012345678${String(90_000_000 + ++n)}`])).clip_id;
  return { account, submit };
}

const askForOpinion = (db: Db, campaign: string) => db.query('update public.campaigns set client_can_review = true where id = $1', [campaign]);
const expire = (db: Db, clip: string) => db.query(`update public.clips set fix_deadline = now() - interval '1 minute' where id = $1`, [clip]);
const runDue = async (db: Db) => (await one<{ n: number }>(db, 'select internal.clips_run_due() as n')).n;

// ─────────────────────────────────────────────────────────────────────────────
describe('BR-3.5 · the agency decides', () => {
  it('BR-3.5 accepts, asks for a change and rejects — a clip nobody opened and one in review alike; each decision is one review row, one audit row and one notification, to its clipper only', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      const counters = async () => ({
        ...(await one<{ clips_submitted: number; clips_approved: number }>(db, 'select clips_submitted, clips_approved from public.campaign_stats where campaign_id = $1', [world.campaigns.A])),
        clipper: (await one<{ clips_approved: number }>(db, 'select clips_approved from public.clipper_stats where clipper_id = $1', [world.users.clipperX])).clips_approved,
      });
      const cases = [
        { decision: 'approve', code: null, note: null, status: 'approved', action: 'clip.approved' },
        { decision: 'request_changes', code: 'F1', note: '  Add the campaign hashtag.  ', status: 'needs_changes', action: 'clip.changes_requested' },
        { decision: 'reject', code: 'R7', note: 'This clip is on another account.', status: 'rejected', action: 'clip.rejected' },
      ];
      for (const opened of [false, true]) {
        for (const c of cases) {
          const clip = await submit();
          if (opened) await run(db, world, 'manager', START, [clip]);
          expect(await call(db, world, 'reviewer', REVIEW, [clip, c.decision, c.code, c.note]), c.decision).toEqual(OK);

          const row = await clipRow(db, clip);
          expect(row.status).toBe(c.status);
          expect(row.decided_at !== null).toBe(c.status !== 'needs_changes');
          expect(row.fix_deadline !== null).toBe(c.status === 'needs_changes');
          // A clip sent back starts its next round with nobody on it.
          expect(row.review_started_by).toBe(opened && c.status !== 'needs_changes' ? world.users.manager : null);
          // BR-1.2: the row names who decided.
          expect(await reviewsOf(db, clip)).toEqual([{ reviewer_id: world.users.reviewer, side: 'agency', decision: c.decision, reason_code: c.code, note: c.note?.trim() ?? null }]);
          expect(await auditOf(db, clip, c.action)).toEqual([{
            actor_id: world.users.reviewer, actor_role: 'agency',
            before: { status: opened ? 'in_review' : 'submitted' }, after: { status: c.status, reason_code: c.code },
          }]);
          // BR §9: the clipper is told, and nobody else.
          expect(await toldAbout(db, clip)).toEqual([`clipperX: ${c.action}`]);
        }
      }
      // The counters follow: the world's own clip and six of these were submitted, two accepted.
      expect(await counters()).toEqual({ clips_submitted: 7, clips_approved: 2, clipper: 2 });
      // An acceptance carries no reason, whatever was sent with it.
      const clip = await submit();
      await run(db, world, 'reviewer', REVIEW, [clip, 'approve', 'R1', 'Well cut.']);
      expect(await reviewsOf(db, clip)).toMatchObject([{ decision: 'approve', reason_code: null, note: 'Well cut.' }]);
    });
  });

  it('BR-3.5 a change request or a rejection without a code or without a sentence, or with a code that is unknown, switched off, of another kind or R6, is refused — and nothing is guessed', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      const clip = await submit();
      await db.query(`update public.rejection_reasons set active = false where code = 'R2'`);
      const review = (decision: string | null, code: string | null, note: string | null, on = clip) => call(db, world, 'reviewer', REVIEW, [on, decision, code, note]);
      const sentence = 'The hashtag is missing.';

      for (const decision of ['request_changes', 'reject']) {
        const good = decision === 'reject' ? 'R1' : 'F1';
        expect(await review(decision, null, sentence), decision).toEqual(fails('REASON_REQUIRED'));
        expect(await review(decision, '  ', sentence), decision).toEqual(fails('REASON_REQUIRED'));
        expect(await review(decision, good, null), decision).toEqual(fails('REASON_REQUIRED'));
        expect(await review(decision, good, '   '), decision).toEqual(fails('REASON_REQUIRED'));
        expect(await review(decision, good, ' ab '), decision).toEqual(fails('REASON_REQUIRED'));
        expect(await review(decision, 'NOPE', sentence), decision).toEqual(fails('REASON_INVALID'));
        // A code is taken as it was sent: another case or a stray space is not that code.
        expect(await review(decision, good.toLowerCase(), sentence), decision).toEqual(fails('REASON_INVALID'));
        expect(await review(decision, ` ${good}`, sentence), decision).toEqual(fails('REASON_INVALID'));
        expect(await review(decision, 'R6', sentence), decision).toEqual(fails('REASON_INVALID'));   // the task's own
        expect(await review(decision, good, 'x'.repeat(1001)), decision).toEqual(fails('VALIDATION_FAILED'));
      }
      expect(await review('request_changes', 'R1', sentence)).toEqual(fails('REASON_INVALID'));   // a rejection's code
      expect(await review('request_changes', 'X1', sentence)).toEqual(fails('REASON_INVALID'));   // a fraud code
      expect(await review('reject', 'F1', sentence)).toEqual(fails('REASON_INVALID'));            // a fixable one
      expect(await review('reject', 'R2', sentence)).toEqual(fails('REASON_INVALID'));            // switched off
      for (const decision of [null, 'suspend', 'reinstate']) expect(await review(decision, 'R1', sentence), String(decision)).toEqual(fails('VALIDATION_FAILED'));
      expect(await review('reject', 'R1', sentence, randomUUID())).toEqual(fails('NOT_FOUND'));

      // Nothing was written by any of these.
      expect(await statusOf(db, clip)).toBe('submitted');
      expect(await reviewsOf(db, clip)).toEqual([]);
      // A rejection may carry a fraud code; and what is wrong with the reason is said before the state.
      expect(await review('reject', 'X1', sentence)).toEqual(OK);
      expect(await review('reject', null, sentence)).toEqual(fails('REASON_REQUIRED'));
      expect(await review('reject', 'R1', sentence)).toEqual(fails('INVALID_STATE'));
      expect(await review('approve', null, null)).toEqual(fails('INVALID_STATE'));   // BR-3 / O12: no way back from a decision
    });
  });

  it('BR-3.5 the reviewer, the campaign manager and the owner decide and open a review; nobody else does, nor an owner without the second step, nor a reviewer who left the agency', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      for (const who of ['reviewer', 'manager', 'owner'] as const) {
        const clip = await submit();
        expect(await call(db, world, who, START, [clip]), who).toEqual(OK);
        expect(await call(db, world, who, REVIEW, [clip, 'approve', null, null]), who).toEqual(OK);
      }
      const clip = await submit();
      const both = async (user: string | null, session: SessionOptions, code: string | RegExp, name: string) => {
        expect(await callAs(db, user, session, REVIEW, [clip, 'approve', null, null]), name).toEqual(fails(code));
        expect(await callAs(db, user, session, START, [clip]), name).toEqual(fails(code));
      };
      for (const who of ['finance', 'community'] as const) await both(world.users[who], { aal: 'aal2' }, 'FORBIDDEN', who);
      // The clip's own clipper, another clipper, the client's people: for them there is no such command to reach.
      for (const who of ['clipperX', 'clipperY', 'applicantZ', 'ownerA', 'memberA', 'ownerB'] as const) await both(world.users[who], {}, 'NOT_FOUND', who);
      for (const who of ['outsider', 'suspendedA'] as const) await both(world.users[who], {}, 'UNAUTHENTICATED', who);
      await both(null, {}, NOBODY, 'anon');
      await both(world.users.owner, { aal: 'aal1' }, 'NOT_FOUND', 'owner without the second step');
      for (const who of ['reviewer', 'manager'] as const) await both(world.users[who], { aal: 'aal1' }, 'NOT_FOUND', `${who} without the second step`);

      // Having reviewed for the agency gives nothing once the person has left it.
      await db.query('delete from public.memberships where id = $1', [world.memberships.reviewer]);
      await both(world.users.reviewer, { aal: 'aal2' }, 'NOT_FOUND', 'former reviewer');
      expect(await run(db, world, 'reviewer', DETAIL, [clip])).toBeNull();
      expect(await readAs(db, world, 'reviewer', QUEUE, ['all', null, null])).toEqual([]);
      expect(await readAs(db, world, 'reviewer', 'select id from public.clip_reviews')).toEqual([]);
      expect(await statusOf(db, clip)).toBe('submitted');
    });
  });

  it('O1 opening a review is a soft claim: it shows who is on a clip, is taken once, and holds nobody back', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      const clip = await submit();
      const onIt = async (who: 'reviewer' | 'manager') => {
        const [row] = (await readAs<Listed>(db, world, who, QUEUE, ['waiting', world.campaigns.A, null])).filter((r) => r.clip_id === clip);
        return { status: row!.status, by: row!.review_started_by_name, me: row!.review_started_by_me };
      };
      expect(await onIt('reviewer')).toEqual({ status: 'submitted', by: null, me: false });
      await run(db, world, 'reviewer', START, [clip]);
      expect(await onIt('reviewer')).toEqual({ status: 'in_review', by: 'reviewer', me: true });
      // A second person opening it changes nothing, and writes nothing.
      expect(await call(db, world, 'manager', START, [clip])).toEqual(OK);
      expect(await onIt('manager')).toEqual({ status: 'in_review', by: 'reviewer', me: false });
      expect(await auditOf(db, clip, 'clip.review_started')).toEqual([{ actor_id: world.users.reviewer, actor_role: 'agency', before: { status: 'submitted' }, after: { status: 'in_review' } }]);
      expect(await toldAbout(db, clip)).toEqual([]);

      // The claim holds nobody back: the manager sends the clip back, and its next round has nobody on it.
      await run(db, world, 'manager', REVIEW, [clip, 'request_changes', 'F2', 'The first seconds are cut off.']);
      expect(await call(db, world, 'reviewer', START, [clip])).toEqual(fails('INVALID_STATE'));
      await run(db, world, 'clipperX', RESUBMIT, [clip, null]);
      expect(await onIt('manager')).toEqual({ status: 'in_review', by: null, me: false });
      await run(db, world, 'manager', START, [clip]);   // "take it"
      expect(await onIt('manager')).toEqual({ status: 'in_review', by: 'manager', me: true });
      expect(await auditOf(db, clip, 'clip.review_started')).toHaveLength(2);

      await run(db, world, 'reviewer', REVIEW, [clip, 'approve', null, null]);
      expect(await call(db, world, 'reviewer', START, [clip])).toEqual(fails('INVALID_STATE'));
      expect(await call(db, world, 'reviewer', START, [randomUUID()])).toEqual(fails('NOT_FOUND'));
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('BR-3.6 · the time to fix', () => {
  it('BR-3.6 a change request sets the deadline from the setting; a resubmission in time returns the clip to review and keeps its first submission, its address and its instructions version', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      const campaign = world.campaigns.A;
      await db.query(`update public.settings set value = '5' where key = 'fix_window_hours'`);
      await askForOpinion(db, campaign);
      const clip = await submit();
      const first = await clipRow(db, clip);
      await run(db, world, 'reviewer', REVIEW, [clip, 'request_changes', 'F1', 'Add the campaign hashtag.']);
      const hours = await one<{ hours: number }>(db, 'select round(extract(epoch from fix_deadline - clock_timestamp()) / 3600)::int as hours from public.clips where id = $1', [clip]);
      expect(hours).toEqual({ hours: 5 });
      expect(await run<Detail>(db, world, 'clipperX', DETAIL, [clip])).toMatchObject({ fix_window_hours: 5, can_resubmit: true });

      // BR-2.12: a version published meanwhile does not reach a clip submitted before it.
      await run(db, world, 'manager', `public.cmd_campaign_publish_terms($1, 'Use the attached episodes only.', null, '{}'::jsonb, 'a clearer rule', null)`, [campaign]);
      await db.query(`update public.notifications set read_at = now() where kind = 'clip.awaiting_opinion'`);
      expect(await call(db, world, 'clipperX', RESUBMIT, [clip, '  The hashtag is in the caption now.  '])).toEqual(OK);

      const again = await clipRow(db, clip);
      expect(again).toMatchObject({
        status: 'in_review', resubmission_count: 1, resubmit_note: 'The hashtag is in the caption now.', fix_deadline: null, decided_at: null,
        review_started_by: null, review_started_at: null,
        submitted_at: first.submitted_at, url: first.url, terms_version: 1,   // BR-4.5, BR-3.2, BR-3.4
      });
      expect(again.resubmitted_at!.getTime()).toBeGreaterThan(first.submitted_at.getTime());
      expect(await auditOf(db, clip, 'clip.resubmitted')).toEqual([{
        actor_id: world.users.clipperX, actor_role: 'clipper', before: { status: 'needs_changes' }, after: { status: 'in_review', resubmission_count: 1 },
      }]);
      // BR §9: the client is told again that a clip awaits its opinion; the agency is told nothing.
      const told = await db.query(`select (select l.label from test_world.labels l where l.id = n.user_id) as who from public.notifications n where n.kind = 'clip.awaiting_opinion' and n.read_at is null`);
      expect(told.rows).toEqual([{ who: 'ownerA' }]);
      expect(await toldAbout(db, clip)).toEqual(['clipperX: clip.changes_requested']);

      // A second round: a blank note is no note, and the count goes on.
      await run(db, world, 'reviewer', REVIEW, [clip, 'request_changes', 'F2', 'The first seconds are cut off.']);
      await run(db, world, 'clipperX', RESUBMIT, [clip, '   ']);
      expect(await clipRow(db, clip)).toMatchObject({ status: 'in_review', resubmission_count: 2, resubmit_note: null, terms_version: 1 });
    });
  });

  it('BR-3.6 a resubmission after the deadline is refused even before the task has run; so is one by anyone but the clip\'s clipper, by a suspended clipper, of a clip that awaits no fix, or with a note that is too long', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      const [clip, waiting] = [await submit(), await submit()];
      const resubmit = (who: Who, on = clip, note: string | null = null) => call(db, world, who, RESUBMIT, [on, note]);
      await run(db, world, 'reviewer', REVIEW, [clip, 'request_changes', 'F1', 'Add the campaign hashtag.']);

      for (const who of ['clipperY', 'applicantZ', 'reviewer', 'manager', 'ownerA'] as const) expect(await resubmit(who), who).toEqual(fails('NOT_FOUND'));
      expect(await resubmit('clipperX', randomUUID())).toEqual(fails('NOT_FOUND'));
      expect(await resubmit('outsider')).toEqual(fails('UNAUTHENTICATED'));
      expect(await resubmit(null)).toEqual(fails(NOBODY));
      expect(await resubmit('clipperX', waiting)).toEqual(fails('INVALID_STATE'));   // awaits a decision, not a fix
      expect(await resubmit('clipperX', clip, 'x'.repeat(1001))).toEqual(fails('VALIDATION_FAILED'));

      // BR-8.4 / O10: a suspended clipper sends nothing, and the time to fix keeps running.
      await run(db, world, 'manager', `public.cmd_clipper_suspend($1, 'under review')`, [world.users.clipperX]);
      expect(await resubmit('clipperX')).toEqual(fails('CLIPPER_NOT_APPROVED'));
      expect(await resubmit('clipperX', waiting)).toEqual(fails('CLIPPER_NOT_APPROVED'));   // their standing is asked before the clip's state
      expect(await run<Detail>(db, world, 'clipperX', DETAIL, [clip])).toMatchObject({ can_resubmit: false });
      await run(db, world, 'manager', 'public.cmd_clipper_reinstate($1)', [world.users.clipperX]);

      await db.query(`update public.clips set fix_deadline = clock_timestamp() - interval '1 second' where id = $1`, [clip]);
      expect(await resubmit('clipperX')).toEqual(fails('FIX_WINDOW_CLOSED'));
      expect(await run<Detail>(db, world, 'clipperX', DETAIL, [clip])).toMatchObject({ can_resubmit: false });
      expect(await statusOf(db, clip)).toBe('needs_changes');   // the task has not come by yet
      await db.query(`update public.clips set fix_deadline = clock_timestamp() + interval '1 hour' where id = $1`, [clip]);
      expect(await resubmit('clipperX')).toEqual(OK);
      expect(await resubmit('clipperX')).toEqual(fails('INVALID_STATE'));   // once per round
    });
  });

  it('BR-3.6 the task closes a clip whose time to fix ran out: rejected with R6, by nobody, its clipper told; a second run changes nothing; and it closes clips of a completed and of a cancelled campaign too', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      const campaign = world.campaigns.A;
      const [due, later, open] = [await submit(), await submit(), await submit()];
      for (const clip of [due, later]) await run(db, world, 'reviewer', REVIEW, [clip, 'request_changes', 'F1', 'Add the campaign hashtag.']);
      await expire(db, due);

      // O9: whatever became of the campaign, the clip is closed.
      await db.query('savepoint before_end');
      await run(db, world, 'manager', 'public.cmd_campaign_complete($1)', [campaign]);
      expect(await runDue(db)).toBe(1);
      expect(await statusOf(db, due)).toBe('rejected');
      await db.query('rollback to savepoint before_end');
      await run(db, world, 'owner', `public.cmd_campaign_cancel($1, 'the client withdrew')`, [campaign]);
      expect(await runDue(db)).toBe(1);

      const label = (await one<{ label_ar: string }>(db, `select label_ar from public.rejection_reasons where code = 'R6'`)).label_ar;
      const closed = async () => ({
        row: await clipRow(db, due),
        reviews: await reviewsOf(db, due),
        audit: await auditOf(db, due, 'clip.expired'),
        told: await toldAbout(db, due),
        stats: await one(db, 'select clips_submitted, clips_approved from public.campaign_stats where campaign_id = $1', [campaign]),
      });
      const after = await closed();
      expect(after.row).toMatchObject({ status: 'rejected', fix_deadline: null });
      expect(after.row.decided_at).not.toBeNull();
      expect(after.reviews).toEqual([
        { reviewer_id: world.users.reviewer, side: 'agency', decision: 'request_changes', reason_code: 'F1', note: 'Add the campaign hashtag.' },
        { reviewer_id: null, side: 'agency', decision: 'reject', reason_code: 'R6', note: label },
      ]);
      expect(after.audit).toEqual([{ actor_id: null, actor_role: null, before: { status: 'needs_changes' }, after: { status: 'rejected', reason_code: 'R6' } }]);
      expect(after.told).toEqual(['clipperX: clip.changes_requested', 'clipperX: clip.expired']);
      // The clipper reads it as the system's step, not a person's.
      const detail = await run<Detail>(db, world, 'clipperX', DETAIL, [due]);
      expect(detail.rounds.at(-1)).toMatchObject({ side: 'system', by_system: true, by_name: null, decision: 'reject', reason_code: 'R6', reason_label_en: 'Fix window expired' });
      expect(await call(db, world, 'clipperX', RESUBMIT, [due, null])).toEqual(fails('INVALID_STATE'));

      // ARCH §3.4: running it again has no second effect; a clip still in time and one awaiting a decision are left alone.
      expect(await runDue(db)).toBe(0);
      expect(await closed()).toEqual(after);
      expect(await statusOf(db, later)).toBe('needs_changes');
      expect(await statusOf(db, open)).toBe('submitted');

      // The server's scheduler reaches the task through its own command, with the secret key only.
      await expire(db, later);
      await db.query('set local role service_role');
      expect(await one(db, 'select public.cmd_run_due_clips() as n')).toEqual({ n: 1 });
      await actAsSystem(db);
      expect(await statusOf(db, later)).toBe('rejected');
    });
  });

  it('BR-3.6 only the row of an expired clip has no reviewer: the table refuses any other', async () => {
    await inWorld(async (db, world) => {
      const insert = (side: string, decision: string, code: string | null, note: string | null) => asOwner(db,
        `insert into public.clip_reviews (clip_id, reviewer_id, reviewer_side, decision, reason_code, note)
         values ($1, null, $2::public.review_side, $3::public.review_decision, $4, $5)`, [world.clips.X, side, decision, code, note]);
      expect(await insert('agency', 'reject', 'R6', 'Fix window expired')).toEqual(OK);
      expect(await insert('agency', 'reject', 'R1', 'Does not match the brief')).toEqual(fails(/clip_reviews_reviewer_present/));
      expect(await insert('agency', 'approve', null, null)).toEqual(fails(/clip_reviews_reviewer_present/));
      expect(await insert('agency', 'request_changes', 'F1', 'Add the hashtag')).toEqual(fails(/clip_reviews_reviewer_present/));
      expect(await insert('brand', 'reject', 'R6', 'Fix window expired')).toEqual(fails(/clip_reviews_reviewer_present/));
      // The record of decisions stays append-only.
      expect(await asOwner(db, `update public.clip_reviews set note = 'changed' where clip_id = $1`, [world.clips.X])).toEqual(fails('IMMUTABLE_RECORD'));
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('BR-3.7 · the client\'s opinion', () => {
  it('BR-3.7 is taken only where the campaign asks for it, from the client\'s owner and the members who review clips — as they are now; it never changes the clip', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      const campaign = world.campaigns.A;
      const clip = await submit();
      const opinion = (who: Who, decision: string | null = 'approve', code: string | null = null, note: string | null = null, on = clip) =>
        call(db, world, who, OPINION, [on, decision, code, note]);
      await db.query(`update public.memberships set permissions = '{"review_clips": true}' where id = $1`, [world.memberships.memberA]);
      const sentence = 'This is not our tone.';

      expect(await opinion('ownerA')).toEqual(fails('CLIENT_REVIEW_OFF'));
      await askForOpinion(db, campaign);
      expect(await opinion('ownerA')).toEqual(OK);
      expect(await opinion('memberA', 'reject', 'R1', sentence)).toEqual(OK);

      for (const who of ['teamA', 'billingA'] as const) expect(await opinion(who), who).toEqual(fails('FORBIDDEN'));   // members without the permission
      for (const who of ['reviewer', 'manager', 'owner', 'finance'] as const) expect(await opinion(who), who).toEqual(fails('FORBIDDEN'));   // the agency decides, it gives no opinion
      for (const who of ['ownerB', 'clipperX', 'clipperY', 'applicantZ'] as const) expect(await opinion(who), who).toEqual(fails('NOT_FOUND'));
      for (const who of ['outsider', 'suspendedA'] as const) expect(await opinion(who), who).toEqual(fails('UNAUTHENTICATED'));
      expect(await opinion(null)).toEqual(fails(NOBODY));
      expect(await opinion('ownerA', 'approve', null, null, randomUUID())).toEqual(fails('NOT_FOUND'));

      for (const decision of [null, 'request_changes', 'suspend', 'reinstate']) expect(await opinion('ownerA', decision, 'R1', sentence), String(decision)).toEqual(fails('VALIDATION_FAILED'));
      expect(await opinion('ownerA', 'approve', null, 'x'.repeat(1001))).toEqual(fails('VALIDATION_FAILED'));
      expect(await opinion('ownerA', 'reject', null, sentence)).toEqual(fails('REASON_REQUIRED'));
      expect(await opinion('ownerA', 'reject', 'R1', ' ab ')).toEqual(fails('REASON_REQUIRED'));
      for (const code of ['X1', 'F1', 'R6', 'NOPE', 'r1']) expect(await opinion('ownerA', 'reject', code, sentence), code).toEqual(fails('REASON_INVALID'));

      // Two opinions recorded, on the client's side; the clip is as it was, and nobody was told.
      expect(await statusOf(db, clip)).toBe('submitted');
      expect(await reviewsOf(db, clip)).toEqual([
        { reviewer_id: world.users.ownerA, side: 'brand', decision: 'approve', reason_code: null, note: null },
        { reviewer_id: world.users.memberA, side: 'brand', decision: 'reject', reason_code: 'R1', note: sentence },
      ]);
      expect(await auditOf(db, clip, 'clip.client_opinion')).toEqual([
        { actor_id: world.users.ownerA, actor_role: 'brand', before: null, after: { decision: 'approve', reason_code: null } },
        { actor_id: world.users.memberA, actor_role: 'brand', before: null, after: { decision: 'reject', reason_code: 'R1' } },
      ]);
      expect(await toldAbout(db, clip)).toEqual([]);
      expect(await one(db, 'select clips_approved from public.campaign_stats where campaign_id = $1', [campaign])).toEqual({ clips_approved: 0 });
      // The later opinion is the client's opinion; the agency's queue shows it.
      const [queued] = (await readAs<Listed>(db, world, 'reviewer', QUEUE, ['waiting', campaign, null])).filter((r) => r.clip_id === clip);
      expect(queued).toMatchObject({ status: 'submitted', client_can_review: true, opinion: 'reject' });

      // What a person said for the client gives them nothing once the permission, the membership or the client's standing is gone.
      await db.query(`update public.memberships set permissions = '{}' where id = $1`, [world.memberships.memberA]);
      expect(await opinion('memberA')).toEqual(fails('FORBIDDEN'));
      await db.query('delete from public.memberships where id = $1', [world.memberships.memberA]);
      expect(await opinion('memberA')).toEqual(fails('NOT_FOUND'));
      await db.query(`update public.organizations set status = 'suspended' where id = $1`, [world.orgs.A]);
      expect(await opinion('ownerA')).toEqual(fails('NOT_FOUND'));
    });
  });

  it('BR-3.7 the client\'s opinion is never written by someone with a stake on the other side: not by a clipper of that campaign, on their own clip or on another\'s, nor by agency staff — though they are members of the client who review clips', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      const campaign = world.campaigns.A;
      await askForOpinion(db, campaign);
      const clip = await submit();
      const joinClient = (who: 'clipperX' | 'clipperY' | 'reviewer') =>
        db.query(`insert into public.memberships (user_id, org_id, roles, permissions) values ($1, $2, '{brand_member}', '{"review_clips": true}')`, [world.users[who], world.orgs.A]);
      const opinion = (who: Who, on = clip) => call(db, world, who, OPINION, [on, 'approve', null, null]);
      for (const who of ['clipperX', 'clipperY', 'reviewer'] as const) await joinClient(who);

      expect(await opinion('clipperX')).toEqual(fails('FORBIDDEN'));   // their own clip
      // A clipper who has nothing to do with this campaign is a member like any other …
      expect(await opinion('clipperY')).toEqual(OK);
      // … until they take part in it: a competitor's clip is not theirs to judge, even after they left.
      await db.query(`insert into public.campaign_participants (campaign_id, clipper_id, accepted_terms_version) values ($1, $2, 1)`, [campaign, world.users.clipperY]);
      expect(await opinion('clipperY')).toEqual(fails('FORBIDDEN'));
      for (const status of ['left', 'removed']) {
        await db.query('update public.campaign_participants set status = $3::public.participant_status where campaign_id = $1 and clipper_id = $2', [campaign, world.users.clipperY, status]);
        expect(await opinion('clipperY'), status).toEqual(fails('FORBIDDEN'));
      }
      // Agency staff, with the second step and without it: skipping it must not turn a reviewer into the client.
      expect(await opinion('reviewer')).toEqual(fails('FORBIDDEN'));
      expect(await callAs(db, world.users.reviewer, { aal: 'aal1' }, OPINION, [clip, 'approve', null, null])).toEqual(fails('FORBIDDEN'));
      expect(await opinion('ownerA')).toEqual(OK);
      expect((await reviewsOf(db, clip)).map((r) => r.reviewer_id)).toEqual([world.users.clipperY, world.users.ownerA]);
    });
  });

  it('BR-3.7 the agency\'s decision stands whatever the client said, both stay on record, and an opinion is taken only until the agency decides', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      await askForOpinion(db, world.campaigns.A);
      const [liked, disliked, sentBack] = [await submit(), await submit(), await submit()];
      const sentence = 'This is not our tone.';
      const sides = async (clip: string) => (await reviewsOf(db, clip)).map((r) => `${r.side}: ${r.decision}`);
      const awaiting = async () => ids(await readAs<Listed>(db, world, 'ownerA', CLIENT, [world.orgs.A, 'awaiting', null]));

      // The client would reject, the agency accepts.
      await run(db, world, 'ownerA', OPINION, [liked, 'reject', 'R1', sentence]);
      await run(db, world, 'reviewer', REVIEW, [liked, 'approve', null, null]);
      expect(await statusOf(db, liked)).toBe('approved');
      expect(await sides(liked)).toEqual(['brand: reject', 'agency: approve']);
      // … and the other way round.
      await run(db, world, 'ownerA', OPINION, [disliked, 'approve', null, null]);
      await run(db, world, 'reviewer', REVIEW, [disliked, 'reject', 'R3', 'The sound is not clear.']);
      expect(await statusOf(db, disliked)).toBe('rejected');
      expect(await sides(disliked)).toEqual(['brand: approve', 'agency: reject']);
      // O6: once the agency has decided there is nothing left to give an opinion on.
      for (const clip of [liked, disliked]) expect(await call(db, world, 'ownerA', OPINION, [clip, 'approve', null, null])).toEqual(fails('INVALID_STATE'));

      // An opinion belongs to its round: after a resubmission the clip awaits the client's opinion again.
      expect(await awaiting()).toEqual([sentBack]);
      await run(db, world, 'ownerA', OPINION, [sentBack, 'approve', null, null]);
      expect(await awaiting()).toEqual([]);
      await run(db, world, 'reviewer', REVIEW, [sentBack, 'request_changes', 'F1', 'Add the campaign hashtag.']);
      expect(await call(db, world, 'ownerA', OPINION, [sentBack, 'approve', null, null])).toEqual(fails('INVALID_STATE'));
      await run(db, world, 'clipperX', RESUBMIT, [sentBack, null]);
      expect(await awaiting()).toEqual([sentBack]);
      await run(db, world, 'ownerA', OPINION, [sentBack, 'reject', 'R1', sentence]);
      expect(await awaiting()).toEqual([]);
      expect(await statusOf(db, sentBack)).toBe('in_review');
      expect(await sides(sentBack)).toEqual(['brand: approve', 'agency: request_changes', 'brand: reject']);
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('BR-3.8 / BR-2.8 · clips of a campaign that stopped', () => {
  it('BR-3.8 / BR-2.5 / BR-2.10 a clip submitted while the campaign ran is reviewed after a pause, after submissions closed, after completion and after cancellation; a fix is taken from a clipper who left', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      const campaign = world.campaigns.A;
      const [paused, closed, ended] = [await submit(), await submit(), await submit()];

      await run(db, world, 'manager', `public.cmd_campaign_pause($1, 'a question from the client')`, [campaign]);
      expect(await call(db, world, 'reviewer', REVIEW, [paused, 'approve', null, null])).toEqual(OK);
      await run(db, world, 'manager', 'public.cmd_campaign_resume($1)', [campaign]);

      await db.query('update public.campaigns set submissions_closed_at = now() where id = $1', [campaign]);   // BR-2.13
      expect(await call(db, world, 'reviewer', REVIEW, [closed, 'request_changes', 'F1', 'Add the campaign hashtag.'])).toEqual(OK);
      await run(db, world, 'clipperX', 'public.cmd_campaign_leave($1)', [campaign]);
      expect(await call(db, world, 'clipperX', RESUBMIT, [closed, 'Done.'])).toEqual(OK);
      expect(await call(db, world, 'manager', REVIEW, [closed, 'approve', null, null])).toEqual(OK);

      for (const end of [['manager', 'public.cmd_campaign_complete($1)'], ['owner', `public.cmd_campaign_cancel($1, 'the client withdrew')`]] as const) {
        await db.query('savepoint before_end');
        await run(db, world, end[0], end[1], [campaign]);
        expect(await call(db, world, 'reviewer', START, [ended]), end[1]).toEqual(OK);
        expect(await call(db, world, 'reviewer', REVIEW, [ended, 'request_changes', 'F2', 'The first seconds are cut off.']), end[1]).toEqual(OK);
        expect(await call(db, world, 'clipperX', RESUBMIT, [ended, null]), end[1]).toEqual(OK);
        expect(await call(db, world, 'reviewer', REVIEW, [ended, 'reject', 'R3', 'The sound is not clear.']), end[1]).toEqual(OK);
        await db.query('rollback to savepoint before_end');
      }
      expect(await one(db, 'select clips_approved from public.campaign_stats where campaign_id = $1', [campaign])).toEqual({ clips_approved: 2 });
    });
  });

  it('BR-2.8 a completed campaign is not settled while a clip submitted through the command waits for a decision or for its fix, and is settled once every clip is decided or its time ran out', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      const campaign = world.campaigns.A;
      const [decided, fixing, accepted] = [await submit(), await submit(), await submit()];
      // The world's own records out of the way: its clip is decided, its appeal withdrawn.
      await run(db, world, 'reviewer', REVIEW, [world.clips.X, 'reject', 'R1', 'Does not match the brief.']);
      await db.query(`update public.appeals set status = 'withdrawn' where clip_id = $1`, [world.clips.X]);
      await run(db, world, 'manager', 'public.cmd_campaign_complete($1)', [campaign]);
      const settle = () => call(db, world, 'finance', SETTLE, [campaign]);
      const blocked = (detail: string) => expect.objectContaining({ ok: false, code: 'SETTLE_BLOCKED', detail });

      expect(await settle()).toEqual(blocked('clips_in_review'));   // three clips await a decision
      await run(db, world, 'reviewer', REVIEW, [accepted, 'approve', null, null]);
      await run(db, world, 'reviewer', START, [decided]);
      expect(await settle()).toEqual(blocked('clips_in_review,earning_window'));   // one in review, one unopened
      await run(db, world, 'reviewer', REVIEW, [decided, 'reject', 'R3', 'The sound is not clear.']);
      expect(await settle()).toEqual(blocked('clips_in_review,earning_window'));
      await run(db, world, 'reviewer', REVIEW, [fixing, 'request_changes', 'F1', 'Add the campaign hashtag.']);
      expect(await settle()).toEqual(blocked('clips_in_review,earning_window'));   // awaiting its fix
      await run(db, world, 'clipperX', RESUBMIT, [fixing, null]);
      expect(await settle()).toEqual(blocked('clips_in_review,earning_window'));   // back in review
      await run(db, world, 'reviewer', REVIEW, [fixing, 'request_changes', 'F1', 'The hashtag is still missing.']);
      // The clipper never answers: the task closes the clip, so the campaign cannot hang on it.
      await expire(db, fixing);
      expect(await settle()).toEqual(blocked('clips_in_review,earning_window'));
      expect(await runDue(db)).toBe(1);
      // Every clip is decided. What still holds the campaign is the accepted clip's earning window — the next module's matter.
      expect(await settle()).toEqual(blocked('earning_window'));
      await db.query(`update public.clips set submitted_at = now() - interval '40 days' where id = $1`, [accepted]);
      expect(await settle()).toEqual(OK);
      expect(await one(db, 'select status::text, settled_at is not null as settled from public.campaigns where id = $1', [campaign])).toEqual({ status: 'settled', settled: true });
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('BR-3.5 · the list of reasons', () => {
  it('BR §3 the reasons are saved by the campaign manager and the owner only; a kind that a decision relies on, and R6, are kept', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      const save = (who: Who, code: string | null, kind: string | null = 'reject', ar: string | null = 'A new reason (ar)', en: string | null = 'A new reason', active: boolean | null = true, sort: number | null = 96) =>
        call(db, world, who, SAVE_REASON, [code, kind, ar, en, active, sort]);
      const reason = (code: string) => one(db, 'select kind::text, label_en, active, sort from public.rejection_reasons where code = $1', [code]);

      expect(await save('manager', 'R8')).toEqual(OK);
      expect(await reason('R8')).toEqual({ kind: 'reject', label_en: 'A new reason', active: true, sort: 96 });
      expect(await save('owner', 'R8', 'fixable', 'An edited reason (ar)', '  An edited reason  ', false, 97)).toEqual(OK);   // nothing uses it yet
      expect(await reason('R8')).toEqual({ kind: 'fixable', label_en: 'An edited reason', active: false, sort: 97 });
      const audit = await db.query(`select actor_id, before -> 'kind' as was, after -> 'kind' as is from public.audit_log where action = 'rejection_reason.saved' order by id`);
      expect(audit.rows).toEqual([{ actor_id: world.users.manager, was: null, is: 'reject' }, { actor_id: world.users.owner, was: 'reject', is: 'fixable' }]);

      for (const who of ['reviewer', 'finance', 'community'] as const) expect(await save(who, 'R9'), who).toEqual(fails('FORBIDDEN'));
      for (const who of ['ownerA', 'clipperX'] as const) expect(await save(who, 'R9'), who).toEqual(fails('NOT_FOUND'));
      expect(await save('outsider', 'R9')).toEqual(fails('UNAUTHENTICATED'));
      expect(await save(null, 'R9')).toEqual(fails(NOBODY));

      for (const code of [null, '', 'r9', 'R', 'R123', 'RR1', ' R9']) expect(await save('manager', code), String(code)).toEqual(fails('VALIDATION_FAILED'));
      expect(await save('manager', 'R9', null)).toEqual(fails('VALIDATION_FAILED'));
      expect(await save('manager', 'R9', 'reject', '  ')).toEqual(fails('VALIDATION_FAILED'));
      expect(await save('manager', 'R9', 'reject', 'A reason (ar)', 'ab')).toEqual(fails('VALIDATION_FAILED'));
      expect(await save('manager', 'R9', 'reject', 'A reason (ar)', 'x'.repeat(121))).toEqual(fails('VALIDATION_FAILED'));
      expect(await save('manager', 'R9', 'reject', 'A reason (ar)', 'A reason', null)).toEqual(fails('VALIDATION_FAILED'));
      expect(await save('manager', 'R9', 'reject', 'A reason (ar)', 'A reason', true, null)).toEqual(fails('VALIDATION_FAILED'));
      expect((await db.query(`select 1 from public.rejection_reasons where code = 'R9'`)).rowCount).toBe(0);

      // R6 is the task's own: its words may change, its kind and its being in use may not.
      expect(await save('manager', 'R6', 'reject', 'The time to fix ran out (ar)', 'The time to fix ran out', true, 90)).toEqual(OK);
      expect(await save('manager', 'R6', 'reject', 'The time to fix ran out (ar)', 'The time to fix ran out', false, 90)).toMatchObject({ code: 'INVALID_STATE', detail: 'active' });
      expect(await save('manager', 'R6', 'fixable', 'The time to fix ran out (ar)', 'The time to fix ran out', true, 90)).toMatchObject({ code: 'INVALID_STATE', detail: 'kind' });

      // A code a decision carries keeps its kind; it may be switched off, and is then no longer offered.
      const [first, second] = [await submit(), await submit()];
      await run(db, world, 'reviewer', REVIEW, [first, 'reject', 'R1', 'Does not match the brief.']);
      expect(await save('manager', 'R1', 'fixable', 'Does not match the brief (ar)', 'Does not match the brief')).toMatchObject({ code: 'INVALID_STATE', detail: 'kind' });
      expect(await save('manager', 'R1', 'reject', 'Does not match the brief (ar)', 'Does not match the brief', false, 40)).toEqual(OK);
      expect(await call(db, world, 'reviewer', REVIEW, [second, 'reject', 'R1', 'Does not match the brief.'])).toEqual(fails('REASON_INVALID'));
      expect(await readAs(db, world, 'clipperX', `select code from public.rejection_reasons where code in ('R1', 'R7') order by 1`)).toEqual([{ code: 'R1' }, { code: 'R7' }]);
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('who reads what of a clip', () => {
  it('TP §4 the record of decisions is read directly by the agency only: not by the clip\'s clipper, not by the client', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      await askForOpinion(db, world.campaigns.A);
      const clip = await submit();
      await run(db, world, 'ownerA', OPINION, [clip, 'reject', 'R1', 'This is not our tone.']);
      await run(db, world, 'reviewer', REVIEW, [clip, 'request_changes', 'F1', 'Add the campaign hashtag.']);
      const direct = (who: keyof World['users']) => readAs(db, world, who, 'select reviewer_id, note from public.clip_reviews where clip_id = $1', [clip]);
      for (const who of ['reviewer', 'manager', 'owner', 'finance', 'community'] as const) expect(await direct(who), who).toHaveLength(2);
      for (const who of ['clipperX', 'clipperY', 'ownerA', 'memberA', 'ownerB', 'applicantZ', 'outsider'] as const) expect(await direct(who), who).toEqual([]);
      // … and of the clip's own row, neither reads who opened it or what the clipper wrote to the reviewer.
      for (const column of ['review_started_by', 'resubmit_note']) {
        expect(await call(db, world, 'clipperX', `(select ${column}::text from public.clips where id = $1)`, [clip]), column).toEqual(fails(/permission denied/));
        expect(await call(db, world, 'ownerA', `(select ${column}::text from public.clips where id = $1)`, [clip]), column).toEqual(fails(/permission denied/));
      }
    });
  });

  it('the review queue answers the people who review: the longest wait first, with the client\'s opinion; filtered by state, campaign and platform; nobody else gets a row', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      const { A, B } = world.campaigns;
      const [first, second, third] = [await submit(), await submit(), await submit()];
      const queue = (who: keyof World['users'], show: string | null = 'waiting', campaign: string | null = A, platform: string | null = null) =>
        readAs<Listed>(db, world, who, QUEUE, [show, campaign, platform]);

      // The world's own clip X was written before these three.
      expect(ids(await queue('reviewer'))).toEqual([world.clips.X, first, second, third]);
      const row = (await queue('manager'))[1]!;
      const stored = await clipRow(db, first);
      expect(row).toEqual({
        clip_id: first, status: 'submitted', platform: 'tiktok', url: stored.url,
        campaign_id: A, campaign_code: expect.any(String), campaign_title_ar: await titleOf(db, A), campaign_title_en: null,
        clipper_name: 'clipperX', handle: 'rayan.clips', submitted_at: stored.submitted_at, waiting_since: stored.submitted_at, resubmission_count: 0,
        review_started_at: null, review_started_by_name: null, review_started_by_me: false,
        fix_deadline: null, decided_at: null, client_can_review: false, opinion: null, reason_code: null,
      });

      // A resubmitted clip waits from its resubmission; a decided one leaves the waiting list.
      await run(db, world, 'reviewer', REVIEW, [second, 'request_changes', 'F1', 'Add the campaign hashtag.']);
      expect(ids(await queue('reviewer'))).toEqual([world.clips.X, first, third]);
      expect(await queue('reviewer', 'needs_changes')).toMatchObject([{ clip_id: second, reason_code: 'F1', fix_deadline: expect.any(Date) }]);
      await run(db, world, 'clipperX', RESUBMIT, [second, null]);
      await run(db, world, 'reviewer', REVIEW, [third, 'approve', null, null]);
      await run(db, world, 'reviewer', REVIEW, [first, 'reject', 'R7', 'This clip is on another account.']);
      expect(ids(await queue('owner'))).toEqual([world.clips.X, second]);
      expect((await queue('owner'))[1]).toMatchObject({ status: 'in_review', resubmission_count: 1 });
      expect(await queue('reviewer', 'approved')).toMatchObject([{ clip_id: third, reason_code: null, decided_at: expect.any(Date) }]);
      expect(await queue('reviewer', 'rejected')).toMatchObject([{ clip_id: first, reason_code: 'R7' }]);
      expect(ids(await queue('reviewer', 'all'))).toEqual([third, second, first, world.clips.X]); // newest first
      // Without a campaign: every campaign's clips (other test files commit clips of their own, so only the world's are counted).
      expect(ids((await queue('reviewer', 'all', null)).filter((r) => r.campaign_id === A || r.campaign_id === B))).toHaveLength(5);
      expect(ids(await queue('reviewer', 'all', B))).toEqual([world.clips.Y]);
      expect(ids(await queue('reviewer', 'all', A, 'tiktok'))).toHaveLength(4);
      expect(await queue('reviewer', 'all', A, 'youtube')).toEqual([]);
      for (const word of ['awaiting', 'nonsense', '', null]) expect(await queue('reviewer', word), String(word)).toEqual([]);

      for (const who of ['finance', 'community', 'ownerA', 'memberA', 'ownerB', 'clipperX', 'clipperY', 'applicantZ', 'outsider', 'suspendedA'] as const) {
        expect(await queue(who, 'all', null), who).toEqual([]);
      }
      expect(await call(db, world, null, '(select count(*) from public.clip_review_queue())')).toEqual(fails(/permission denied/));
    });
  });

  it('a clip\'s page: the people who review read all of it; its clipper reads the agency\'s decisions without a name and nothing of the client\'s opinion; nobody else reads it, the client included', async () => {
    await inWorld(async (db, world) => {
      const { account, submit } = await scene(db, world);
      await askForOpinion(db, world.campaigns.A);
      const clip = await submit();
      await run(db, world, 'ownerA', OPINION, [clip, 'reject', 'R1', 'This is not our tone.']);
      await run(db, world, 'reviewer', REVIEW, [clip, 'request_changes', 'F1', 'Add the campaign hashtag.']);
      await run(db, world, 'clipperX', RESUBMIT, [clip, 'It is in the caption now.']);
      await run(db, world, 'ownerA', OPINION, [clip, 'approve', null, null]);
      await run(db, world, 'reviewer', START, [clip]);
      const detail = (who: Who, id = clip) => call<Detail | null>(db, world, who, DETAIL, [id]);
      const page = async (who: Who) => (await detail(who) as { value: Detail }).value;

      const agency = await page('manager');
      expect(Object.keys(agency).sort()).toEqual(['account', 'audience', 'campaign', 'clip', 'clipper', 'instructions', 'link_named_account',
        'opinion', 'resubmit_note', 'review_started_at', 'review_started_by_me', 'review_started_by_name', 'rounds']);
      expect(agency).toMatchObject({
        audience: 'agency',
        clip: { id: clip, status: 'in_review', platform: 'tiktok', resubmission_count: 1, fix_deadline: null, decided_at: null, terms_version: 1, is_demo: false },
        campaign: { id: world.campaigns.A, title_ar: await titleOf(db, world.campaigns.A), status: 'active', platforms: ['tiktok'], code: expect.any(String), client_can_review: true },
        account: { id: account, platform: 'tiktok', handle: 'rayan.clips', profile_url: 'https://www.tiktok.com/@rayan.clips', verified_at: expect.any(String) },
        clipper: { id: world.users.clipperX, display_name: 'clipperX', status: 'approved' },
        link_named_account: true, resubmit_note: 'It is in the caption now.',
        review_started_by_name: 'reviewer', review_started_by_me: false, opinion: 'approve',
      });
      expect(agency.rounds.map(({ side, decision, reason_code, reason_label_en, note, by_name, by_system }) => ({ side, decision, reason_code, reason_label_en, note, by_name, by_system }))).toEqual([
        { side: 'brand', decision: 'reject', reason_code: 'R1', reason_label_en: 'Not from the approved sources', note: 'This is not our tone.', by_name: 'ownerA', by_system: false },
        { side: 'agency', decision: 'request_changes', reason_code: 'F1', reason_label_en: 'Missing caption or hashtag', note: 'Add the campaign hashtag.', by_name: 'reviewer', by_system: false },
        { side: 'brand', decision: 'approve', reason_code: null, reason_label_en: null, note: null, by_name: 'ownerA', by_system: false },
      ]);
      // BR-8.3: the instructions of the clip's version, with the columns a clipper may read — never the commercial terms.
      expect(Object.keys(agency.instructions).sort()).toEqual(['body_ar', 'body_en', 'campaign_id', 'change_note', 'published_at', 'requirements', 'version']);
      expect((await page('reviewer')).review_started_by_me).toBe(true);

      const own = await page('clipperX');
      expect(Object.keys(own).sort()).toEqual(['account', 'audience', 'campaign', 'can_resubmit', 'clip', 'fix_window_hours', 'instructions', 'resubmit_note', 'rounds']);
      expect(own).toMatchObject({ audience: 'clipper', clip: agency.clip, instructions: agency.instructions, resubmit_note: 'It is in the caption now.', fix_window_hours: 72, can_resubmit: false });
      expect(Object.keys(own.campaign).sort()).toEqual(['id', 'platforms', 'status', 'title_ar', 'title_en']);
      expect(Object.keys(own.account).sort()).toEqual(['handle', 'id', 'platform', 'profile_url']);
      expect(own.rounds).toEqual([expect.objectContaining({ side: 'agency', decision: 'request_changes', reason_code: 'F1', note: 'Add the campaign hashtag.', by_name: null, by_system: false })]);
      // O7 / S4: no reviewer, by name or by id, and nothing the client's people wrote.
      const text = JSON.stringify(own);
      for (const secret of ['reviewer', world.users.reviewer, world.users.ownerA, 'ownerA', 'This is not our tone.']) expect(text, secret).not.toContain(secret);

      for (const who of ['ownerA', 'memberA', 'ownerB', 'clipperY', 'applicantZ', 'finance', 'community', 'outsider', 'suspendedA'] as const) {
        expect(await detail(who), who).toEqual({ ok: true, value: null });
      }
      expect(await detail('reviewer', randomUUID())).toEqual({ ok: true, value: null });
      expect(await detail(null)).toEqual(fails(/permission denied/));
      // A clip stays its clipper's to read whatever their standing.
      await run(db, world, 'manager', `public.cmd_clipper_suspend($1, 'under review')`, [world.users.clipperX]);
      expect(await page('clipperX')).toMatchObject({ audience: 'clipper', clip: { id: clip }, can_resubmit: false });
    });
  });

  it('BR-3.9 a suspension or a reinstatement on record reaches neither the clipper nor the client: not its note, not its row, not its reason', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      const clip = await submit();
      await run(db, world, 'reviewer', REVIEW, [clip, 'approve', null, 'Well cut.']);
      const secret = 'internal: views from a bot farm';
      for (const decision of ['suspend', 'reinstate']) {
        await db.query(`insert into public.clip_reviews (clip_id, reviewer_id, reviewer_side, decision, reason_code, note)
                        values ($1, $2, 'agency', $3::public.review_decision, 'X1', $4)`, [clip, world.users.reviewer, decision, secret]);
      }
      const own = (await call<Detail>(db, world, 'clipperX', DETAIL, [clip]) as { value: Detail }).value;
      expect(own.rounds).toEqual([expect.objectContaining({ decision: 'approve', note: 'Well cut.' })]);
      expect(JSON.stringify(own)).not.toContain(secret);
      const [mine] = (await readAs<Listed>(db, world, 'clipperX', MINE, ['all', null])).filter((r) => r.clip_id === clip);
      const [theirs] = (await readAs<Listed>(db, world, 'ownerA', CLIENT, [world.orgs.A, 'all', null])).filter((r) => r.clip_id === clip);
      expect([mine!.reason_code, theirs!.reason_code]).toEqual([null, null]);
      const agency = (await call<Detail>(db, world, 'manager', DETAIL, [clip]) as { value: Detail }).value;
      expect(agency.rounds.map((r) => r.decision)).toEqual(['approve', 'suspend', 'reinstate']);   // the people who review read all of it
    });
  });

  it('a clipper\'s list holds their own clips and no one else\'s, newest first, in any standing, also of a cancelled campaign; the counts agree', async () => {
    await inWorld(async (db, world) => {
      const { submit } = await scene(db, world);
      const { A, B } = world.campaigns;
      const [older, newer] = [await submit(), await submit()];
      const mine = (who: keyof World['users'], show: string | null = 'all', campaign: string | null = null) => readAs<Listed>(db, world, who, MINE, [show, campaign]);
      const counts = (who: Who, side: string, campaign: string | null = null, org: string | null = null) => run<Counts | null>(db, world, who, COUNTS, [side, campaign, org]);

      expect(ids(await mine('clipperX'))).toEqual([newer, older, world.clips.X]);
      expect(ids(await mine('clipperY'))).toEqual([world.clips.Y]);
      const stored = await clipRow(db, newer);
      expect((await mine('clipperX'))[0]).toEqual({
        clip_id: newer, status: 'submitted', platform: 'tiktok', url: stored.url, handle: 'rayan.clips',
        campaign_id: A, campaign_title_ar: await titleOf(db, A), campaign_title_en: null,
        submitted_at: stored.submitted_at, waiting_since: stored.submitted_at, fix_deadline: null, decided_at: null, reason_code: null,
      });

      await run(db, world, 'reviewer', REVIEW, [older, 'reject', 'R7', 'This clip is on another account.']);
      await run(db, world, 'reviewer', REVIEW, [newer, 'request_changes', 'F1', 'Add the campaign hashtag.']);
      expect(await mine('clipperX', 'rejected')).toMatchObject([{ clip_id: older, reason_code: 'R7', decided_at: expect.any(Date) }]);
      expect(await mine('clipperX', 'needs_changes')).toMatchObject([{ clip_id: newer, reason_code: 'F1', fix_deadline: expect.any(Date) }]);
      expect(ids(await mine('clipperX', 'waiting'))).toEqual([world.clips.X]);
      expect(await mine('clipperX', 'approved')).toEqual([]);
      expect(await mine('clipperX', 'all', B)).toEqual([]);
      for (const word of ['awaiting', 'nonsense', null]) expect(await mine('clipperX', word), String(word)).toEqual([]);
      expect(await counts('clipperX', 'clipper')).toEqual({ total: 3, waiting: 1, needs_changes: 1, approved: 0, rejected: 1, awaiting_opinion: 0 });
      expect(await counts('clipperX', 'clipper', B)).toEqual({ total: 0, waiting: 0, needs_changes: 0, approved: 0, rejected: 0, awaiting_opinion: 0 });
      expect(await counts('clipperY', 'clipper')).toMatchObject({ total: 1, waiting: 1 });

      // Cancelled campaigns leave the clipper's list of campaigns; their clips stay in the list of clips.
      await run(db, world, 'owner', `public.cmd_campaign_cancel($1, 'the client withdrew')`, [A]);
      await run(db, world, 'manager', `public.cmd_clipper_suspend($1, 'under review')`, [world.users.clipperX]);
      expect(ids(await mine('clipperX'))).toEqual([newer, older, world.clips.X]);

      for (const who of ['applicantZ', 'reviewer', 'manager', 'ownerA', 'outsider'] as const) expect(await mine(who), who).toEqual([]);
      expect(await call(db, world, null, '(select count(*) from public.clipper_clips())')).toEqual(fails(/permission denied/));
      for (const who of ['reviewer', 'ownerA', 'outsider'] as const) expect(await counts(who, 'clipper'), who).toBeNull();
    });
  });

  it('DB §9 a client\'s list holds the clips of its own campaigns with the visible handle and nothing else of the clipper, and no note written to the clipper; another client, a client on hold and a former member read nothing', async () => {
    await inWorld(async (db, world) => {
      const { account, submit } = await scene(db, world);
      const { A, B } = world.campaigns;
      await askForOpinion(db, A);
      const [first, second] = [await submit(), await submit()];
      const list = (who: keyof World['users'], org = world.orgs.A, show: string | null = 'all', campaign: string | null = null) => readAs<Listed>(db, world, who, CLIENT, [org, show, campaign]);
      const counts = (who: Who, side: string | null, campaign: string | null = null, org: string | null = null) => run<Counts | null>(db, world, who, COUNTS, [side, campaign, org]);
      await run(db, world, 'ownerA', OPINION, [first, 'approve', null, null]);
      await run(db, world, 'reviewer', START, [second]);

      // Newest wait first. The world's clip X already carries an opinion of the client.
      const rows = await list('ownerA');
      expect(ids(rows)).toEqual([second, first, world.clips.X]);
      const stored = await clipRow(db, second);
      expect(rows[0]).toEqual({
        clip_id: second, status: 'in_review', platform: 'tiktok', url: stored.url, handle: 'rayan.clips',
        campaign_id: A, campaign_title_ar: await titleOf(db, A), campaign_title_en: null, client_can_review: true,
        submitted_at: stored.submitted_at, waiting_since: stored.submitted_at, decided_at: null, reason_code: null,
        opinion: null, awaiting_opinion: true,
      });
      expect(rows[1]).toMatchObject({ clip_id: first, opinion: 'approve', awaiting_opinion: false });
      expect(ids(await list('ownerA', world.orgs.A, 'awaiting'))).toEqual([second]);
      expect(await counts('ownerA', 'brand')).toEqual({ total: 3, waiting: 3, needs_changes: 0, approved: 0, rejected: 0, awaiting_opinion: 1 });
      // Every member of the client reads its clips; giving an opinion is another matter.
      expect(ids(await list('memberA'))).toEqual([second, first, world.clips.X]);

      // The agency rejects with a note for the clipper: the client reads the decision and the reason, not the note, nor anyone's id.
      await run(db, world, 'reviewer', REVIEW, [second, 'reject', 'R3', 'A note for the clipper only.']);
      const after = await list('ownerA', world.orgs.A, 'rejected');
      expect(after).toMatchObject([{ clip_id: second, status: 'rejected', reason_code: 'R3', decided_at: expect.any(Date), awaiting_opinion: false }]);
      const text = JSON.stringify(await list('ownerA'));
      for (const secret of ['A note for the clipper only.', account, world.users.clipperX, world.users.reviewer, 'clipperX']) expect(text, secret).not.toContain(secret);
      expect(ids(await list('ownerA', world.orgs.A, 'all', A))).toHaveLength(3);
      expect(await list('ownerA', world.orgs.A, 'all', B)).toEqual([]);
      for (const word of ['nonsense', null]) expect(await list('ownerA', world.orgs.A, word), String(word)).toEqual([]);

      // Another client, and people who are no member of this one.
      expect(ids(await list('ownerB', world.orgs.B))).toEqual([world.clips.Y]);
      for (const who of ['ownerB', 'clipperX', 'reviewer', 'manager', 'applicantZ', 'outsider', 'suspendedA'] as const) expect(await list(who), who).toEqual([]);
      expect(await list('ownerA', world.orgs.B)).toEqual([]);
      expect(await call(db, world, null, '(select count(*) from public.brand_clips($1))', [world.orgs.A])).toEqual(fails(/permission denied/));

      // Counts, per side.
      expect(await counts('ownerB', 'brand', null, world.orgs.A)).toBeNull();
      expect(await counts('ownerB', 'brand')).toEqual({ total: 1, waiting: 1, needs_changes: 0, approved: 0, rejected: 0, awaiting_opinion: 0 });
      expect(await counts('ownerA', 'brand', B)).toMatchObject({ total: 0 });
      for (const who of ['finance', 'community', 'reviewer', 'manager'] as const) {
        expect(await counts(who, 'agency', A), who).toEqual({ total: 3, waiting: 2, needs_changes: 0, approved: 0, rejected: 1, awaiting_opinion: 0 });
      }
      expect(await counts('owner', 'agency', null, world.orgs.B)).toMatchObject({ total: 1, waiting: 1 });
      // Every campaign's clips (other test files commit clips of their own: at least the world's four).
      expect((await counts('finance', 'agency'))!.total).toBeGreaterThanOrEqual(4);
      for (const who of ['ownerA', 'clipperX', 'outsider'] as const) expect(await counts(who, 'agency'), who).toBeNull();
      for (const who of ['clipperX', 'reviewer', 'outsider'] as const) expect(await counts(who, 'brand'), who).toBeNull();
      for (const side of ['nonsense', null]) expect(await counts('owner', side), String(side)).toBeNull();
      expect(await call(db, world, null, COUNTS, ['agency', null, null])).toEqual(fails(/permission denied/));

      // Having been a member gives nothing afterwards; nor does a membership of a client on hold.
      await db.query('delete from public.memberships where id = $1', [world.memberships.memberA]);
      expect(await list('memberA')).toEqual([]);
      expect(await counts('memberA', 'brand')).toBeNull();
      await db.query(`update public.organizations set status = 'suspended' where id = $1`, [world.orgs.A]);
      expect(await list('ownerA')).toEqual([]);
      expect(await counts('ownerA', 'brand')).toBeNull();
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Two things at the same moment, each in a session and a transaction of its own: the only
// honest way to test a lock. What they leave behind is put out of the way of the other test
// files at the end.
describe('at the same moment', () => {
  const made = { campaigns: [] as string[], memberships: [] as string[] };

  afterAll(async () => {
    await getPool().query(`update public.campaigns set status = 'cancelled' where id = any ($1::uuid[]) and status = 'active'`, [made.campaigns]);
    await getPool().query('delete from public.memberships where id = any ($1::uuid[])', [made.memberships]);
  });

  /** One command in a session and a transaction of its own, committed. */
  function alone<T>(user: string, session: SessionOptions, sql: string, params: unknown[]): Promise<Outcome<T>> {
    return committed(async (db) => {
      await actAs(db, user, session);
      const { rows } = await db.query(`select ${sql} as value`, params);
      return { ok: true as const, value: rows[0]?.value as T };
    }).catch((error: Error & { detail?: string }) => ({ ok: false as const, code: error.message, detail: error.detail }));
  }

  /** A running campaign, a reviewer and a campaign manager, and `clips` clips of one clipper, each submitted through the command. */
  async function waitingClips(clips: number) {
    const built = await committed(async (db) => {
      const person = async (name: string) => {
        const id = randomUUID();
        await db.query('insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())', [id, `${name}-${id.slice(0, 8)}@example.test`]);
        await db.query('insert into public.profiles (id, full_name) values ($1, $2)', [id, name]);
        return id;
      };
      const staff = async (role: string) => {
        const id = await person(role);
        const { id: membership } = await one<{ id: string }>(db,
          `insert into public.memberships (user_id, org_id, roles) select $1, o.id, $2::public.member_role[] from public.organizations o where o.type = 'agency' returning id`, [id, `{${role}}`]);
        made.memberships.push(membership);
        return id;
      };
      const org = (await one<{ id: string }>(db, `insert into public.organizations (type, name_ar) values ('brand', 'Concurrency client') returning id`)).id;
      const { id: campaign } = await one<{ id: string }>(db,
        `insert into public.campaigns (org_id, title_ar, platforms, status, pricing_model, rate_per_1000, rewards_budget, fee_amount, requested_budget, starts_at, ends_at, current_terms_version)
         values ($1, 'Concurrency campaign', '{youtube}', 'active', 'cpm', 500, 2000000, 300000, 2500000, now() - interval '1 day', now() + interval '20 days', 1) returning id`, [org]);
      const manager = await staff('campaign_manager');
      await db.query(`insert into public.campaign_terms_versions (campaign_id, version, body_ar, terms, published_by) values ($1, 1, 'The instructions', '{}', $2)`, [campaign, manager]);
      const clipper = await person('clipper');
      await db.query(`insert into public.clipper_profiles (user_id, display_name, status) values ($1, 'Concurrent clipper', 'approved')`, [clipper]);
      await db.query('insert into public.campaign_participants (campaign_id, clipper_id, accepted_terms_version) values ($1, $2, 1)', [campaign, clipper]);
      const { id: account } = await one<{ id: string }>(db,
        `insert into public.social_accounts (clipper_id, platform, handle, verification, verified_at) values ($1, 'youtube', $2, 'manual', now()) returning id`, [clipper, `yt_${clipper.slice(0, 13)}`]);
      return { campaign, clipper, account, manager, reviewer: await staff('reviewer') };
    });
    made.campaigns.push(built.campaign);
    const ids: string[] = [];
    for (let i = 0; i < clips; i += 1) {
      const sent = await alone<Submitted>(built.clipper, {}, SUBMIT, [built.campaign, built.account, `https://youtu.be/${randomUUID().replace(/-/g, '').slice(0, 10) + 'A'}`]);
      if (!sent.ok) throw new Error(`submit failed: ${sent.code}`);
      ids.push(sent.value.clip_id);
    }
    return { ...built, clips: ids };
  }

  const rowsOf = async <T>(sql: string, params: unknown[]) => (await getPool().query(sql, params)).rows as T[];

  it('BR-3.5 two reviewers decide the same clip at the same moment, one accepting and one rejecting: one decision stands, every other is refused with INVALID_STATE', async () => {
    const { clips, reviewer, manager, campaign, clipper } = await waitingClips(6);
    for (const clip of clips) {
      const results = await Promise.all([
        alone(reviewer, { aal: 'aal2' }, REVIEW, [clip, 'approve', null, null]),
        alone(manager, { aal: 'aal2' }, REVIEW, [clip, 'reject', 'R3', 'The sound is not clear.']),
        alone(reviewer, { aal: 'aal2' }, REVIEW, [clip, 'request_changes', 'F1', 'Add the campaign hashtag.']),
        alone(manager, { aal: 'aal2' }, REVIEW, [clip, 'approve', null, null]),
      ]);
      expect(results.filter((r) => r.ok)).toHaveLength(1);
      for (const lost of results.filter((r) => !r.ok)) expect(lost).toMatchObject({ code: 'INVALID_STATE' });
      // One row in the record, one in the audit log, one notification — and the clip agrees with them.
      const reviews = await rowsOf<{ decision: string }>('select decision::text from public.clip_reviews where clip_id = $1', [clip]);
      expect(reviews).toHaveLength(1);
      const state = { approve: 'approved', reject: 'rejected', request_changes: 'needs_changes' }[reviews[0]!.decision];
      expect(await rowsOf('select status::text from public.clips where id = $1', [clip])).toEqual([{ status: state }]);
      expect(await rowsOf(`select 1 from public.audit_log where entity = 'clips' and entity_id = $1 and action <> 'clip.submitted'`, [clip])).toHaveLength(1);
      expect(await rowsOf('select 1 from public.notifications where user_id = $1 and link = $2', [clipper, `/clipper/clips/${clip}`])).toHaveLength(1);
    }
    // The counters were recounted under their lock: they agree with the clips.
    const [stats] = await rowsOf<{ counted: number; real: number }>(
      `select s.clips_approved as counted, (select count(*)::int from public.clips k where k.campaign_id = s.campaign_id and k.status = 'approved') as real
         from public.campaign_stats s where s.campaign_id = $1`, [campaign]);
    expect(stats!.counted).toBe(stats!.real);
  });

  it('BR-3.6 a resubmission and the task arrive at the deadline together: for every clip exactly one of the two wins, and a later run changes nothing', async () => {
    const { clips, reviewer, clipper } = await waitingClips(12);
    for (const clip of clips) {
      const asked = await alone(reviewer, { aal: 'aal2' }, REVIEW, [clip, 'request_changes', 'F1', 'Add the campaign hashtag.']);
      expect(asked).toEqual(OK);
    }
    const task = () => committed(async (db) => runDue(db));
    const at = <T>(moment: number, fn: () => Promise<T>): Promise<T> => new Promise<void>((resolve) => { setTimeout(resolve, Math.max(0, moment - Date.now())); }).then(fn);

    // Every clip's time to fix ends at the same instant; the resubmissions land around it, a few
    // milliseconds apart, and the task runs through the middle of them.
    const deadline = Date.now() + 400;
    await getPool().query('update public.clips set fix_deadline = to_timestamp($2::double precision / 1000) where id = any ($1::uuid[])', [clips, deadline]);
    const [answers, runs] = await Promise.all([
      Promise.all(clips.map((clip, i) => at(deadline - 30 + i * 6, () => alone(clipper, {}, RESUBMIT, [clip, null])))),
      Promise.all([0, 12, 35].map((delay) => at(deadline + delay, task))),
    ]);
    const closedLater = await task();   // whatever was locked while the task passed
    expect(await task()).toBe(0);

    let rejected = 0;
    for (const [i, clip] of clips.entries()) {
      const [row] = await rowsOf<{ status: string; resubmission_count: number }>('select status::text, resubmission_count from public.clips where id = $1', [clip]);
      const expired = await rowsOf<{ reviewer_id: string | null }>(`select reviewer_id from public.clip_reviews where clip_id = $1 and reason_code = 'R6'`, [clip]);
      const told = await rowsOf(`select 1 from public.notifications where user_id = $1 and link = $2 and kind = 'clip.expired'`, [clipper, `/clipper/clips/${clip}`]);
      const logged = await rowsOf(`select 1 from public.audit_log where entity = 'clips' and entity_id = $1 and action = 'clip.expired'`, [clip]);
      const answer = answers[i]!;
      if (answer.ok) {
        // The resubmission won: the clip is back in review and was never closed.
        expect(row).toEqual({ status: 'in_review', resubmission_count: 1 });
        expect([expired.length, told.length, logged.length]).toEqual([0, 0, 0]);
      } else {
        // The task won: closed once, by nobody, and the clipper's attempt was refused.
        expect(answer.code).toMatch(/^(FIX_WINDOW_CLOSED|INVALID_STATE)$/);
        expect(row).toEqual({ status: 'rejected', resubmission_count: 0 });
        expect(expired).toEqual([{ reviewer_id: null }]);
        expect([told.length, logged.length]).toEqual([1, 1]);
        rejected += 1;
      }
    }
    expect(runs.reduce((sum, n) => sum + n, 0) + closedLater).toBe(rejected);
  });

  it('BR-3.6 a resubmission that holds the clip is not undone by the task passing at that moment, and a clip the task holds is not resubmitted', async () => {
    const { clips, reviewer, clipper } = await waitingClips(2);
    for (const clip of clips) await alone(reviewer, { aal: 'aal2' }, REVIEW, [clip, 'request_changes', 'F1', 'Add the campaign hashtag.']);
    const [kept, closed] = clips as [string, string];
    const pause = (ms: number) => new Promise<void>((resolve) => { setTimeout(resolve, ms); });
    const task = () => committed(async (db) => runDue(db));

    // 1. The clipper resubmits in time and their transaction is still open when the deadline
    //    passes and the task comes by: the task leaves the clip alone, then and afterwards.
    await getPool().query(`update public.clips set fix_deadline = clock_timestamp() + interval '250 milliseconds' where id = $1`, [kept]);
    const session = await getPool().connect();
    try {
      await session.query('begin');
      await actAs(session, clipper);
      await session.query(`select ${RESUBMIT}`, [kept, null]);
      await pause(350);
      expect(await task()).toBe(0);
      await session.query('commit');
    } finally {
      await session.query('rollback').catch(() => undefined);
      session.release();
    }
    expect(await task()).toBe(0);
    expect(await rowsOf('select status::text, resubmission_count from public.clips where id = $1', [kept])).toEqual([{ status: 'in_review', resubmission_count: 1 }]);

    // 2. The task holds a clip whose time ran out; the clipper's resubmission waits for it and is refused.
    await getPool().query(`update public.clips set fix_deadline = clock_timestamp() - interval '1 second' where id = $1`, [closed]);
    const system = await getPool().connect();
    try {
      await system.query('begin');
      expect(await runDue(system)).toBe(1);
      const waiting = alone(clipper, {}, RESUBMIT, [closed, null]);
      await pause(150);
      await system.query('commit');
      expect(await waiting).toMatchObject({ ok: false, code: 'INVALID_STATE' });
    } finally {
      await system.query('rollback').catch(() => undefined);
      system.release();
    }
    expect(await rowsOf('select status::text, resubmission_count from public.clips where id = $1', [closed])).toEqual([{ status: 'rejected', resubmission_count: 0 }]);
    expect(await rowsOf(`select 1 from public.clip_reviews where clip_id = $1 and reason_code = 'R6'`, [closed])).toHaveLength(1);
  });
});

afterAll(closePool);
