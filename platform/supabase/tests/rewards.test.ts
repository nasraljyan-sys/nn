// Views and rewards (migrations 0020 to 0022): who enters and approves a reading (BR-4), the
// calculation table of TEST-PLAN §3.3 row by row (BR-5), holds, flags, suspension and reversal
// (BR-7, BR-5.6). Money is asserted to the halala, and the ledger is reconciled after each row.
import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import type { Db } from './helpers';
import { closePool, createUser, key, one, reconcile, rolledBack } from './helpers';
import {
  accept, acceptedClip, APPROVE, balanceOf, call, clipper, clipperOf, proof, RAISE, reading, record, RECORD, reject, release, RESOLVE, REVERSE,
  rewardCampaign, rewardOf, rowsAs, run, staff, statusOf, submitClip, suspendedOn, T, type Campaign, type Staff, type Terms,
} from './reward-scene';

afterAll(closePool);

const within = (fn: (db: Db, people: Staff) => Promise<void>) => rolledBack(async (db) => fn(db, await staff(db)));
const fails = (code: string, detail?: string) => expect.objectContaining({ ok: false, code, ...(detail === undefined ? {} : { detail }) });
const DAY = 24 * 60 * 60 * 1000;
const ago = (days: number) => new Date(Date.now() - days * DAY);

/** Counted for the clip, set aside for it, not covered by the budget, and the budget left. */
async function figures(db: Db, campaign: Campaign, clip: string) {
  const { accrued, reserved, uncovered } = await rewardOf(db, clip);
  expect(await reconcile(db)).toEqual([]);
  expect(await balanceOf(db, 'campaign_reserved', { campaign: campaign.id })).toBe(reserved);
  return { accrued, reserved, uncovered, budget: await balanceOf(db, 'campaign_budget', { campaign: campaign.id }) };
}

describe('BR-4 · readings', () => {
  it('BR-4.1, 4.2 a reading is a new row with its source, time, recorder and proof, and is never changed or deleted', async () => {
    await within(async (db, people) => {
      const clip = await acceptedClip(db, people, await rewardCampaign(db));
      const id = await record(db, people, clip, 5000, ago(0.5));
      const row = await one(db, 'select views::int, source::text, status::text, recorded_by, evidence_file_id is not null as proof, counted from public.view_snapshots where id = $1', [id]);
      expect(row).toEqual({ views: 5000, source: 'manual', status: 'recorded', recorded_by: people.reviewer, proof: true, counted: null });
      for (const sql of ['update public.view_snapshots set views = 9 where id = $1', 'delete from public.view_snapshots where id = $1']) {
        await db.query('savepoint s');
        await expect(db.query(sql, [id])).rejects.toThrow('IMMUTABLE_RECORD');
        await db.query('rollback to savepoint s');
      }
    });
  });

  it('BR-4.2 takes no reading without a proof of its own: no file, another person’s, another clip’s, one nobody looked inside, or one used already', async () => {
    await within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      const other = await acceptedClip(db, people, campaign);
      const at = ago(0.1).toISOString();
      const enter = (path: string | null, by = people.reviewer) => call(db, by, RECORD, [clip, 5000, at, path]);
      expect(await enter(null)).toEqual(fails('UPLOAD_NOT_FOUND'));
      expect(await enter(`${clip}/${randomUUID()}`)).toEqual(fails('UPLOAD_NOT_FOUND'));
      expect(await enter(await proof(db, people.reviewer2, clip))).toEqual(fails('UPLOAD_NOT_FOUND'));
      expect(await enter(await proof(db, people.reviewer, other))).toEqual(fails('UPLOAD_NOT_FOUND'));
      const unchecked = await proof(db, people.reviewer, clip);
      await db.query('delete from internal.upload_checks where path = $1', [unchecked]);
      expect(await enter(unchecked)).toEqual(fails('UPLOAD_NOT_FOUND'));
      const good = await proof(db, people.reviewer, clip);
      expect((await enter(good)).ok).toBe(true);
      expect(await enter(good)).toEqual(fails('UPLOAD_NOT_FOUND'));
      expect(await call(db, people.reviewer, 'public.cmd_view_proof_prepare($1, $2, 10)', [clip, 'application/pdf'])).toEqual(fails('FILE_TYPE_NOT_ALLOWED'));
      expect(await call(db, people.reviewer, 'public.cmd_view_proof_prepare($1, $2, 99999999999)', [clip, 'image/png'])).toEqual(fails('FILE_TOO_LARGE'));
    });
  });

  it('refuses a count or a moment that cannot be', async () => {
    await within(async (db, people) => {
      const clip = await acceptedClip(db, people, await rewardCampaign(db));
      const path = await proof(db, people.reviewer, clip);
      const now = ago(0.1).toISOString();
      for (const [views, at, detail] of [
        [null, now, 'views'], [-1, now, 'views'], [1_000_000_000_001, now, 'views'],
        [1, 'tomorrow', 'captured_at'], [1, '2026-12-01T10:00', 'captured_at'], [1, '2026-13-41T10:00Z', 'captured_at'], [1, null, 'captured_at'],
        [1, new Date(Date.now() + DAY).toISOString(), 'captured_at'], [1, ago(5).toISOString(), 'captured_at'],
      ]) expect(await call(db, people.reviewer, RECORD, [clip, views, at, path])).toEqual(fails('VALIDATION_FAILED', detail as string));
    });
  });

  it('BR-4.3 only a reviewer enters and decides; a waiting reading changes nothing and is the agency’s alone', async () => {
    await within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      const owner = await clipperOf(db, clip);
      const id = await record(db, people, clip, 5000);
      expect(await figures(db, campaign, clip)).toMatchObject({ accrued: 0 });
      for (const who of [people.manager, people.finance, people.community]) expect(await call(db, who, APPROVE, [id])).toEqual(fails('FORBIDDEN'));
      for (const who of [owner, campaign.owner]) {
        expect(await call(db, who, APPROVE, [id])).toEqual(fails('NOT_FOUND'));
        expect(await rowsAs(db, who, 'select id from public.view_snapshots', [], 'aal1')).toEqual([]);
        for (const reader of ['public.view_readings_queue()', 'public.clips_due_reading()', 'public.reward_holds_list()', 'public.fraud_flags_queue()'])
          expect(await rowsAs(db, who, `select * from ${reader}`)).toEqual([]);
        expect(await run(db, who, 'public.clip_reward_detail($1)', [clip])).toBeNull();
      }
      await run(db, people.reviewer2, APPROVE, [id]);
      for (const who of [owner, campaign.owner]) expect(await rowsAs(db, who, 'select views::int from public.view_snapshots', [], 'aal1')).toEqual([{ views: 5000 }]);
      await db.query('delete from public.memberships where user_id = $1', [people.reviewer2]);
      expect(await call(db, people.reviewer2, APPROVE, [id])).toEqual(fails('NOT_FOUND'));
    });
  });

  it('BR-1.2 whoever entered a reading does not approve it, unless the setting is off, and then the record says so', async () => {
    await within(async (db, people) => {
      const clip = await acceptedClip(db, people, await rewardCampaign(db));
      const id = await record(db, people, clip, 5000);
      expect(await call(db, people.reviewer, APPROVE, [id])).toEqual(fails('DUAL_CONTROL_REQUIRED'));
      await db.query(`update public.settings set value = 'false' where key = 'require_dual_control'`);
      expect((await call(db, people.reviewer, APPROVE, [id])).ok).toBe(true);
      const { after } = await one<{ after: { same_person: boolean } }>(db, `select after from public.audit_log where action = 'reading.approved' and entity_id = $1`, [id]);
      expect(after.same_person).toBe(true);
    });
  });

  it('rejects a reading with a reason, by its recorder too; a decided one stays decided', async () => {
    await within(async (db, people) => {
      const clip = await acceptedClip(db, people, await rewardCampaign(db));
      const id = await record(db, people, clip, 5000);
      const no = 'public.cmd_view_reading_reject($1, $2)';
      expect(await call(db, people.reviewer, no, [id, ' '])).toEqual(fails('REASON_REQUIRED'));
      expect((await call(db, people.reviewer, no, [id, 'رقم خاطئ'])).ok).toBe(true);
      expect((await call(db, people.reviewer2, no, [id, 'مرة أخرى'])).ok).toBe(true);   // the same answer
      expect(await call(db, people.reviewer2, APPROVE, [id])).toEqual(fails('INVALID_STATE'));
      const kept = await reading(db, people, clip, 2000);
      expect(await call(db, people.reviewer2, no, [kept, 'متأخر'])).toEqual(fails('INVALID_STATE'));
      expect((await one<{ n: number }>(db, `select count(*)::int as n from public.audit_log where action = 'reading.rejected'`)).n).toBe(1);
    });
  });

  it('a proof is opened by the agency’s staff only, as they are at that moment, and every opening is recorded', async () => {
    await within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      const path = await proof(db, people.reviewer, clip);
      const { file_id: file } = await run<{ file_id: string }>(db, people.reviewer, RECORD, [clip, 5000, ago(0.1).toISOString(), path]);
      expect((await call(db, people.finance, 'public.cmd_file_open($1)', [file])).ok).toBe(true);
      expect((await one<{ n: number }>(db, `select count(*)::int as n from public.audit_log where action = 'file.opened' and entity_id = $1`, [file])).n).toBe(1);
      await db.query('delete from public.memberships where user_id = $1', [people.reviewer]);
      for (const who of [await clipperOf(db, clip), campaign.owner, people.reviewer]) expect(await call(db, who, 'public.cmd_file_open($1)', [file])).toEqual(fails('NOT_FOUND'));
      expect(await rowsAs(db, people.finance, `select id from storage.objects where bucket_id = 'view-proofs'`)).toEqual([]);
    });
  });

  it('storage takes a proof only at a path given to that reviewer, for a clip that can still be read', async () => {
    await within(async (db, people) => {
      const clip = await submitClip(db, await rewardCampaign(db));
      const { path } = await run<{ path: string }>(db, people.reviewer, 'public.cmd_view_proof_prepare($1, $2, 1000)', [clip, 'image/png']);
      const may = (who: string, name: string) => run<boolean>(db, who, 'authz.can_upload_proof($1)', [name]);
      expect(await may(people.reviewer, path)).toBe(true);
      expect(await may(people.reviewer2, path)).toBe(false);
      expect(await may(people.reviewer, `${clip}/${randomUUID()}`)).toBe(false);
      expect(await may(people.reviewer, 'no such name')).toBe(false);
      await reject(db, people, clip);
      expect(await may(people.reviewer, path)).toBe(false);
    });
  });
});

describe('BR-5 · the calculation table (TEST-PLAN §3.3)', () => {
  /** An accepted clip under these terms, given these counts one after the other. */
  const after = (terms: Partial<Terms>, views: number[], budget?: number) => async (db: Db, people: Staff) => {
    const campaign = await rewardCampaign(db, { terms, budget });
    const clip = await acceptedClip(db, people, campaign);
    for (const count of views) await reading(db, people, clip, count);
    return figures(db, campaign, clip);
  };
  const row = (name: string, terms: Partial<Terms>, views: number[], expected: object, budget?: number) =>
    it(name, () => within(async (db, people) => expect(await after(terms, views, budget)(db, people)).toMatchObject(expected)));

  row('C1 below the minimum: nothing', {}, [999], { accrued: 0, budget: 100_000 });
  row('C2 exactly the minimum: every view counts', {}, [1000], { accrued: 1500, budget: 98_500 });
  row('BR-5.1 C3 two readings: only the difference', {}, [2000, 5000], { accrued: 7500, budget: 92_500 });
  row('C5 over the clip’s cap', {}, [30_000], { accrued: 30_000, uncovered: 0, budget: 70_000 });
  row('C7 the budget runs out: what is left is counted, the rest is noted', {}, [2000, 4000], { accrued: 2000, uncovered: 4000, budget: 0 }, 2000);
  row('C8 a lower reading takes nothing back', {}, [5000, 3000], { accrued: 7500, budget: 92_500 });
  row('C12b hybrid below the minimum: the fixed part alone', { pricing_model: 'hybrid', fixed_reward: 5000 }, [999], { accrued: 5000, budget: 95_000 });
  row('C13 a fixed reward above the clip’s cap', { pricing_model: 'fixed', fixed_reward: 5000, clip_cap: 4000 }, [], { accrued: 4000, budget: 96_000 });
  for (const [rate, views, expected] of [[1500, 1001, 1501], [333, 1000, 333], [333, 1999, 665], [1, 1999, 1], [1, 999, 0]] as const)
    row(`C10 rounding down: ${views} views at ${rate}`, { rate_per_1000: rate, min_views: 0 }, [views], { accrued: expected, budget: 100_000 - expected });
  row('BR-5.7 C10 three readings add up to one rounding, not three', { min_views: 0 }, [1001, 1002, 1003], { accrued: 1504, budget: 98_496 });

  it('C2x the other mode: only the views above the minimum', () =>
    within(async (db, people) => {
      await db.query(`update public.settings set value = '"excess"' where key = 'min_views_mode'`);
      expect(await after({}, [1000])(db, people)).toMatchObject({ accrued: 0 });
      expect(await after({}, [1000, 1500])(db, people)).toMatchObject({ accrued: 750 });
    }));

  it('C4 approving the same reading twice answers the same and posts once', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      const id = await record(db, people, clip, 5000);
      const first = await run(db, people.reviewer2, APPROVE, [id]);
      expect(await run(db, people.reviewer2, APPROVE, [id])).toEqual(first);
      expect(await figures(db, campaign, clip)).toMatchObject({ accrued: 7500 });
      const { n } = await one<{ n: number }>(db, `select count(*)::int as n from public.ledger_transactions where clip_id = $1`, [clip]);
      expect(n).toBe(1);
    }));

  it('C6 over the clipper’s cap across their clips', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const by = await clipper(db);
      const counted: number[] = [];
      for (const views of [30_000, 20_000, 5000]) {
        const clip = await acceptedClip(db, people, campaign, by);
        await reading(db, people, clip, views);
        counted.push((await rewardOf(db, clip)).accrued);
      }
      expect(counted).toEqual([30_000, 20_000, 0]);
      expect(await balanceOf(db, 'campaign_budget', { campaign: campaign.id })).toBe(50_000);
    }));

  it('C9 BR-4.5 a reading taken after the window, or approved after settlement, is kept and not counted', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await submitClip(db, campaign, undefined, 40);
      await accept(db, people, clip);
      await reading(db, people, clip, 5000, ago(12));
      const late = await reading(db, people, clip, 9000, ago(9));
      expect(await one(db, 'select status::text, counted from public.view_snapshots where id = $1', [late])).toEqual({ status: 'approved', counted: false });
      expect(await figures(db, campaign, clip)).toMatchObject({ accrued: 7500 });
      const last = await record(db, people, clip, 9000, ago(11));
      await db.query('update public.campaigns set settled_at = now() where id = $1', [campaign.id]);
      expect(await run(db, people.reviewer2, APPROVE, [last])).toMatchObject({ counted: false, approved_views: 5000 });
      expect(await figures(db, campaign, clip)).toMatchObject({ accrued: 7500 });
    }));

  it('C11 fixed: set aside when submitted, counted once when accepted, whatever the views', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db, { terms: { pricing_model: 'fixed', fixed_reward: 5000 } });
      const clip = await submitClip(db, campaign);
      expect(await figures(db, campaign, clip)).toEqual({ accrued: 0, reserved: 5000, uncovered: 0, budget: 95_000 });
      await accept(db, people, clip);
      await reading(db, people, clip, 1_000_000);
      expect(await figures(db, campaign, clip)).toEqual({ accrued: 5000, reserved: 0, uncovered: 0, budget: 95_000 });
      expect((await one<{ n: number }>(db, 'select count(*)::int as n from public.reward_holds where clip_id = $1', [clip])).n).toBe(1);
    }));

  it('BR-5.4, 6.4 C11r, C14 rejected or expired, what was set aside returns; accepted after an appeal, it is counted', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db, { terms: { pricing_model: 'fixed', fixed_reward: 5000 } });
      const clip = await submitClip(db, campaign);
      await reject(db, people, clip);
      expect(await figures(db, campaign, clip)).toEqual({ accrued: 0, reserved: 0, uncovered: 0, budget: 100_000 });
      await db.query(`select internal.clip_transition($1, 'approved')`, [clip]);
      expect(await figures(db, campaign, clip)).toMatchObject({ accrued: 5000, budget: 95_000 });

      const late = await submitClip(db, campaign);
      await run(db, people.reviewer, `public.cmd_clip_review($1, 'request_changes', 'F1', 'أضف الوسم')`, [late]);
      expect((await rewardOf(db, late)).reserved).toBe(5000);
      await db.query(`update public.clips set fix_deadline = now() - interval '1 minute' where id = $1`, [late]);
      await db.query('select internal.clips_run_due()');
      expect(await figures(db, campaign, late)).toMatchObject({ reserved: 0, budget: 95_000 });
    }));

  it('C12 hybrid: views approved during review are set aside, and the fixed part is counted once', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db, { terms: { pricing_model: 'hybrid', fixed_reward: 5000 } });
      const clip = await submitClip(db, campaign);
      const steps: unknown[] = [await figures(db, campaign, clip)];
      await reading(db, people, clip, 2000);
      steps.push(await figures(db, campaign, clip));
      await accept(db, people, clip);
      steps.push(await figures(db, campaign, clip));
      await reading(db, people, clip, 4000);
      steps.push(await figures(db, campaign, clip));
      expect(steps).toMatchObject([
        { accrued: 0, reserved: 5000, budget: 95_000 },
        { accrued: 0, reserved: 8000, budget: 92_000 },
        { accrued: 8000, reserved: 0, budget: 92_000 },
        { accrued: 11_000, reserved: 0, budget: 89_000 },
      ]);
    }));

  it('BR-5.8 the formula alone: no caps, and the fixed part only for an accepted clip', () =>
    within(async (db) => {
      const target = async (terms: Partial<Terms>, views: number, accepted: boolean, room: number | null = null) =>
        Number((await one<{ v: string }>(db, `select internal.reward_target($1, $2, $3, 'threshold', $4) as v`, [JSON.stringify({ ...T, ...terms }), views, accepted, room])).v);
      const free = { clip_cap: null, clipper_cap: null };
      expect(await target(free, 1_000_000_000_000, true)).toBe(1_500_000_000_000);
      expect(await target({ ...free, pricing_model: 'hybrid', fixed_reward: 5000 }, 2000, false)).toBe(3000);
      expect(await target({ ...free, pricing_model: 'fixed', fixed_reward: 5000 }, 0, false)).toBe(0);
      expect(await target(free, 2000, true, -10)).toBe(0);
      expect(await one(db, 'select internal.effective_cpm(7500, 5000)::int as a, internal.effective_cpm(1, 3)::int as b, internal.effective_cpm(5, 0) as c')).toEqual({ a: 1500, b: 333, c: null });
    }));

  it('a version of the instructions without terms computes nothing, and a reading for it is not approved', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      await db.query(`insert into public.campaign_terms_versions (campaign_id, version, body_ar) values ($1, 2, 'بلا شروط')`, [campaign.id]);
      const by = await clipper(db);
      const { id } = await one<{ id: string }>(
        db,
        `insert into public.clips (campaign_id, clipper_id, social_account_id, platform, url, platform_video_id, terms_version, submitted_at)
         select $1, $2, a.id, 'tiktok', 'https://www.tiktok.com/@h/video/1', $3, 2, now() - interval '1 day' from public.social_accounts a where a.clipper_id = $2 returning id`,
        [campaign.id, by, randomUUID()],
      );
      await accept(db, people, id);
      const entry = await record(db, people, id, 5000);
      expect(await call(db, people.reviewer2, APPROVE, [entry])).toEqual(fails('TERMS_INCOMPLETE'));
    }));

  it('BR-2.13, BR §9 closes submissions at the set share, and tells the client once at 70 and at 90 percent', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db, { budget: 10_000, closeAt: 80, terms: { clip_cap: null, clipper_cap: null } });
      const clip = await acceptedClip(db, people, campaign);
      const told = async () => (await db.query(`select kind from public.notifications where user_id = $1 and kind like 'campaign.budget%' order by kind`, [campaign.owner])).rows.map((r) => r.kind);
      const closed = async () => (await one<{ at: Date | null }>(db, 'select submissions_closed_at as at from public.campaigns where id = $1', [campaign.id])).at !== null;
      await reading(db, people, clip, 4600);
      expect([await told(), await closed()]).toEqual([[], false]);
      await reading(db, people, clip, 5000);
      expect([await told(), await closed()]).toEqual([['campaign.budget_70'], false]);
      await reading(db, people, clip, 6400);
      expect([await told(), await closed()]).toEqual([['campaign.budget_70', 'campaign.budget_90'], true]);
      await reading(db, people, clip, 6500);
      expect(await told()).toHaveLength(2);
    }));
});

describe('BR-5.5 · holds', () => {
  it('BR-6.5, 6.6, 6.17 an accrual waits its days, is released once, and each step is simulated money in the right direction', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      await reading(db, people, clip, 5000);
      const by = await clipperOf(db, clip);
      const purse = async () => [await balanceOf(db, 'clipper_pending', { clipper: by }), await balanceOf(db, 'clipper_available', { clipper: by })];
      expect(await release(db, 2)).toBe(0);
      expect(await purse()).toEqual([7500, 0]);
      expect(await release(db, 4)).toBe(1);
      expect(await release(db, 4)).toBe(0);
      expect(await purse()).toEqual([0, 7500]);
      expect(await rewardOf(db, clip)).toMatchObject({ accrued: 7500, released: 7500 });
      expect(await one(db, 'select pending::int, available::int, approved_views::int from public.clipper_stats where clipper_id = $1', [by])).toEqual({ pending: 0, available: 7500, approved_views: 5000 });
      expect(await one(db, 'select spent::int, reserved::int, remaining::int, approved_views::int from public.campaign_stats where campaign_id = $1', [campaign.id]))
        .toEqual({ spent: 7500, reserved: 0, remaining: 92_500, approved_views: 5000 });
      const { rows } = await db.query(`select kind::text, is_simulated from public.ledger_transactions where clip_id = $1 order by created_at, kind`, [clip]);
      expect(rows).toHaveLength(2);
      expect(rows.every((r) => r.is_simulated)).toBe(true);
      expect((await one<{ n: number }>(db, `select count(*)::int as n from public.notifications where user_id = $1 and kind = 'reward.released'`, [by])).n).toBe(1);
      expect(await call(db, people.finance, 'public.cmd_run_due_rewards()')).toMatchObject({ ok: false });
      expect(await reconcile(db)).toEqual([]);
    }));

  it('BR-7.2, 3.9 holds back while a flag is open, while the clip is stopped, and for a clipper under a high flag; and the list says which', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const by = await clipper(db);
      const clip = await acceptedClip(db, people, campaign, by);
      await reading(db, people, clip, 2000);
      const blocked = async () => (await rowsAs<{ blocked: string | null }>(db, people.finance, 'select blocked from public.reward_holds_list($1, $2)', ['held', campaign.id])).map((r) => r.blocked);
      const { flag_id: flag } = await run<{ flag_id: string }>(db, people.reviewer, RAISE, [clip, 'views_jump', 'low', 'قفزة كبيرة']);
      expect([await blocked(), await release(db, 9)]).toEqual([['flag'], 0]);
      await run(db, people.manager, 'public.cmd_clip_suspend($1, $2)', [clip, 'للتحقق']);
      expect([await blocked(), await release(db, 9)]).toEqual([['suspended'], 0]);
      await run(db, people.manager, RESOLVE, [flag, 'cleared', 'لا مخالفة']);
      await run(db, people.manager, 'public.cmd_clip_reinstate($1, $2)', [clip, 'سليم']);
      const second = await acceptedClip(db, people, campaign, by);
      const { flag_id: high } = await run<{ flag_id: string }>(db, people.manager, RAISE, [second, 'other', 'high', 'حساب مشبوه']);
      expect([await blocked(), await release(db, 9)]).toEqual([['clipper_flag'], 0]);
      await run(db, people.manager, 'public.cmd_fraud_flag_escalate($1, $2::public.flag_severity, $3)', [high, 'low', 'أقل مما بدا']);
      expect(await release(db, 9)).toBe(1);
    }));
});

describe('BR-7 · flags, stopping a clip, reversing its reward', () => {
  it('BR-4.4, 7.1, 7.4 a drop opens a flag by itself and decides nothing; a jump does only once a threshold is set; a second one is the first', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      const flags = async () => (await db.query('select signal, severity::text, raised_by from public.fraud_flags where clip_id = $1 order by created_at', [clip])).rows;
      await reading(db, people, clip, 2000);
      await reading(db, people, clip, 9000);
      expect(await flags()).toEqual([]);
      await reading(db, people, clip, 8000);
      await reading(db, people, clip, 7000);
      expect(await flags()).toEqual([{ signal: 'views_dropped', severity: 'low', raised_by: null }]);
      expect([await statusOf(db, clip), (await rewardOf(db, clip)).accrued]).toEqual(['approved', 13_500]);
      await db.query(`update public.settings set value = '{"view_jump_pct": 100}' where key = 'fraud_thresholds'`);
      await reading(db, people, clip, 18_000);
      expect(await flags()).toHaveLength(1);
      await reading(db, people, clip, 36_001);
      expect((await flags()).map((f) => f.signal)).toEqual(['views_dropped', 'views_jump']);
    }));

  it('who may do what, and in which order: stopping needs a flag, confirming needs the clip stopped, reinstating needs every flag decided', () =>
    within(async (db, people) => {
      const clip = await acceptedClip(db, people, await rewardCampaign(db));
      const suspend = 'public.cmd_clip_suspend($1, $2)';
      const reinstate = 'public.cmd_clip_reinstate($1, $2)';
      expect(await call(db, people.manager, suspend, [clip, 'سبب كاف'])).toEqual(fails('FLAG_REQUIRED'));
      expect(await call(db, people.reviewer, RAISE, [clip, 'nonsense', 'low', 'سبب كاف'])).toEqual(fails('VALIDATION_FAILED', 'signal'));
      expect(await call(db, people.reviewer, RAISE, [clip, 'other', 'low', ''])).toEqual(fails('REASON_REQUIRED'));
      expect(await call(db, await clipperOf(db, clip), RAISE, [clip, 'other', 'low', 'سبب كاف'])).toEqual(fails('NOT_FOUND'));
      const { flag_id: flag } = await run<{ flag_id: string }>(db, people.manager, RAISE, [clip, 'other', 'low', 'سبب كاف']);
      // The same question again is the same flag, and what the second person noticed is kept.
      expect(await run(db, people.reviewer, RAISE, [clip, 'other', 'high', 'ملاحظة ثانية'])).toEqual({ flag_id: flag });
      expect((await db.query(`select after ->> 'note' as note from public.audit_log where action = 'fraud.flag_repeated' and entity_id = $1`, [flag])).rows).toEqual([{ note: 'ملاحظة ثانية' }]);
      expect(await call(db, people.manager2, RESOLVE, [flag, 'confirmed', 'ثبت'])).toEqual(fails('INVALID_STATE', 'not_suspended'));
      for (const who of [people.reviewer, people.finance, people.community]) {
        expect(await call(db, who, suspend, [clip, 'سبب كاف'])).toEqual(fails('FORBIDDEN'));
        expect(await call(db, who, RESOLVE, [flag, 'cleared', 'سبب كاف'])).toEqual(fails('FORBIDDEN'));
      }
      const waiting = await record(db, people, clip, 5000);
      await run(db, people.manager, suspend, [clip, 'ملاحظة داخلية']);
      expect(await call(db, people.reviewer2, APPROVE, [waiting])).toEqual(fails('CLIP_SUSPENDED'));
      expect(await call(db, people.manager, reinstate, [clip, 'سبب كاف'])).toEqual(fails('FLAGS_OPEN'));
      expect(await call(db, people.manager, RESOLVE, [flag, 'confirmed', 'ثبت'])).toEqual(fails('DUAL_CONTROL_REQUIRED'));
      await run(db, people.manager, RESOLVE, [flag, 'cleared', 'لا مخالفة']);
      expect(await call(db, people.manager2, RESOLVE, [flag, 'cleared', 'لا مخالفة'])).toEqual(fails('INVALID_STATE'));
      await run(db, people.manager, reinstate, [clip, 'سليم']);
      await run(db, people.reviewer2, APPROVE, [waiting]);
      expect(await rewardOf(db, clip)).toMatchObject({ accrued: 7500 });
      // The clipper reads that the clip was stopped, never the note (Module 5, finding 2).
      const seen = await run(db, await clipperOf(db, clip), 'public.clip_detail($1)', [clip]);
      expect(JSON.stringify(seen)).not.toContain('ملاحظة داخلية');
    }));

  it('BR-5.6, 6.7 a reversal takes back what is on hold and what was released, by one opposite entry; the first entries stand, a repeat answers the same', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      const by = await clipperOf(db, clip);
      await reading(db, people, clip, 2000);
      await release(db, 4);
      await reading(db, people, clip, 5000);
      const flag = await suspendedOn(db, people, clip);
      const k = key('reversal');
      const args = [flag, 'X1', 'مشاهدات مصطنعة', k];
      expect(await call(db, people.manager2, REVERSE, args)).toEqual(fails('INVALID_STATE', 'flag'));
      await run(db, people.manager2, RESOLVE, [flag, 'confirmed', 'ثبت التلاعب']);
      expect(await call(db, people.manager, REVERSE, args)).toEqual(fails('DUAL_CONTROL_REQUIRED'));
      expect(await call(db, people.reviewer, REVERSE, args)).toEqual(fails('FORBIDDEN'));
      expect(await call(db, people.manager2, REVERSE, [flag, 'R1', 'سبب كاف', k])).toEqual(fails('REASON_INVALID'));
      expect(await call(db, people.manager2, REVERSE, [flag, 'X1', '', k])).toEqual(fails('REASON_REQUIRED'));
      expect(await call(db, people.manager2, REVERSE, [flag, 'X1', 'سبب كاف', 'short'])).toEqual(fails('VALIDATION_FAILED', 'idempotency_key'));
      const before = (await db.query('select * from public.ledger_entries order by id')).rows;
      const reply = await run(db, people.manager2, REVERSE, args);
      expect(reply).toMatchObject({ from_pending: 4500, from_available: 3000, shortfall: 0, returned: 7500, is_simulated: true });
      expect(await run(db, people.manager2, REVERSE, args)).toEqual(reply);
      expect(await call(db, people.manager2, REVERSE, [flag, 'X1', 'سبب كاف', key('other')])).toEqual(fails('INVALID_STATE', 'flag'));
      const entries = (await db.query('select * from public.ledger_entries order by id')).rows;
      expect(entries.slice(0, before.length)).toEqual(before);
      expect(entries).toHaveLength(before.length + 3);
      expect(await figures(db, campaign, clip)).toMatchObject({ budget: 100_000, reserved: 0, uncovered: 0 });
      expect([await balanceOf(db, 'clipper_pending', { clipper: by }), await balanceOf(db, 'clipper_available', { clipper: by })]).toEqual([0, 0]);
      expect(await rewardOf(db, clip)).toMatchObject({ accrued: 7500, released: 0, reversed: 7500 });
      expect(await statusOf(db, clip)).toBe('reversed');
      expect(JSON.stringify(await run(db, by, 'public.clip_detail($1)', [clip]))).toContain('مشاهدات مصطنعة');
      expect(await release(db, 9)).toBe(0);
      // BR-7.7: accepted again after an appeal, the reward is reckoned afresh.
      await db.query(`select internal.clip_transition($1, 'approved')`, [clip]);
      expect(await figures(db, campaign, clip)).toMatchObject({ accrued: 15_000, budget: 92_500 });
    }));

  it('what the clipper no longer holds is a shortfall, never a negative balance', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      const by = await clipperOf(db, clip);
      await reading(db, people, clip, 5000);
      await release(db, 4);
      await db.query(`select internal.ledger_transfer('withdrawal_requested', $1, internal.ledger_account('clipper_available', null, null, $2), internal.ledger_account('clipper_withdrawing', null, null, $2), 6000, true)`, [key(), by]);
      const flag = await suspendedOn(db, people, clip);
      await run(db, people.manager2, RESOLVE, [flag, 'confirmed', 'ثبت']);
      expect(await run(db, people.manager2, REVERSE, [flag, 'X1', 'سبب كاف', key()])).toMatchObject({ from_available: 1500, shortfall: 6000, returned: 1500 });
      expect(await rewardOf(db, clip)).toMatchObject({ accrued: 7500, released: 6000, reversed: 1500 });
      expect(await reconcile(db)).toEqual([]);
    }));

  it('settling waits for a reading to be decided and for a stopped clip; a reversal afterwards goes on to the client', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db, { terms: { earning_window_days: 30 } });
      const clip = await submitClip(db, campaign, undefined, 40);
      await accept(db, people, clip);
      await reading(db, people, clip, 5000, ago(12));
      const waiting = await record(db, people, clip, 6000, ago(11));
      await db.query(`update public.campaigns set status = 'completed' where id = $1`, [campaign.id]);
      const settle = () => call(db, people.finance, 'public.cmd_campaign_settle($1)', [campaign.id]);
      expect(await settle()).toEqual(fails('SETTLE_BLOCKED', 'readings_waiting'));
      await run(db, people.reviewer, 'public.cmd_view_reading_reject($1, $2)', [waiting, 'رقم خاطئ']);
      const { flag_id: flag } = await run<{ flag_id: string }>(db, people.manager, RAISE, [clip, 'other', 'low', 'سبب كاف']);
      await run(db, people.manager, 'public.cmd_clip_suspend($1, $2)', [clip, 'للتحقق']);
      expect(await settle()).toEqual(fails('SETTLE_BLOCKED', 'suspended_clips'));
      // Settled by hand here, as if the flag had come later.
      await db.query(`select internal.clip_transition($1, 'approved')`, [clip]);
      expect((await settle()).ok).toBe(true);
      await run(db, people.manager, 'public.cmd_clip_suspend($1, $2)', [clip, 'للتحقق']);
      await run(db, people.manager2, RESOLVE, [flag, 'confirmed', 'ثبت']);
      await run(db, people.manager2, REVERSE, [flag, 'X1', 'سبب كاف', key()]);
      expect([await balanceOf(db, 'campaign_budget', { campaign: campaign.id }), await balanceOf(db, 'client_refundable', { org: campaign.org })]).toEqual([0, 100_000]);
      expect(await reconcile(db)).toEqual([]);
    }));
});

describe('readers', () => {
  it('each answers its audience and gives nobody else a row', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      await reading(db, people, clip, 5000);
      await record(db, people, clip, 6000);
      await run(db, people.reviewer, RAISE, [clip, 'other', 'medium', 'سبب كاف']);
      const count = async (who: string, sql: string) => (await rowsAs(db, who, `select * from ${sql}`)).length;
      const outsider = await createUser(db);
      for (const [sql, audience] of [
        [`public.view_readings_queue('all', '${campaign.id}')`, ['reviewer', 'manager']],
        [`public.clips_due_reading('${campaign.id}')`, ['reviewer', 'manager']],
        [`public.fraud_flags_queue('open', '${campaign.id}')`, ['reviewer', 'manager']],
        [`public.reward_holds_list('held', '${campaign.id}')`, ['finance', 'manager']],
      ] as const) {
        for (const role of ['reviewer', 'manager', 'finance', 'community'] as const) expect(await count(people[role], sql) > 0, `${sql} ${role}`).toBe((audience as readonly string[]).includes(role));
        expect(await count(outsider, sql)).toBe(0);
      }
      // A page is a cut of the same list, in the same order.
      const readings = (page: string) => rowsAs<{ snapshot_id: string }>(db, people.reviewer, `select snapshot_id from public.view_readings_queue('all', '${campaign.id}'${page})`);
      const whole = await readings('');
      expect(whole).toHaveLength(2);
      expect([await readings(', 1, 0'), await readings(', 1, 1'), await readings(', 1, 2')]).toEqual([[whole[0]], [whole[1]], []]);
      const queue = (who: string) => rowsAs<{ can_decide: boolean; recorded_by_me: boolean }>(db, who, `select can_decide, recorded_by_me from public.view_readings_queue('waiting', $1)`, [campaign.id]);
      expect(await queue(people.reviewer)).toEqual([{ can_decide: false, recorded_by_me: true }]);
      expect(await queue(people.reviewer2)).toEqual([{ can_decide: true, recorded_by_me: false }]);
      expect(await queue(people.manager)).toEqual([{ can_decide: false, recorded_by_me: false }]);
      expect(await run(db, people.finance, 'public.reward_totals($1)', [campaign.id])).toEqual({ reserved: 0, held: 7500, released: 0, reversed: 0, uncovered: 0, is_simulated: true });
      expect(await run(db, people.reviewer, 'public.reward_totals($1)', [campaign.id])).toBeNull();
      expect(await run(db, people.finance, 'public.clip_reward_detail($1)', [clip])).toBeNull();
      expect(await run(db, people.reviewer, 'public.clip_reward_detail($1)', [clip])).toMatchObject({
        approved_views: 5000, reward: { target: 7500, held: 7500, clipper_room: 50_000, budget_left: 92_500 }, can: { record: true, manage: false },
      });
    }));
});
