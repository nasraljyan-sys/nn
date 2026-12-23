// Readings, rewards, holds and reversals under load. Committed for real, on many connections at
// once (as ledger-concurrency.test.ts): the only honest way to test the locks of migrations 0020–0022.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Db } from './helpers';
import { closePool, committed, getPool, key, one, reconcile } from './helpers';
import {
  accept, acceptedClip, APPROVE, balanceOf, call, clipper, clipperOf, RAISE, reading, record, reject, release, RESOLVE, REVERSE,
  rewardCampaign, rewardOf, run, staff, statusOf, submitClip, suspendedOn, type Campaign, type Outcome, type Staff,
} from './reward-scene';

let people: Staff;
const db = () => getPool() as unknown as Db;
const times = <V>(n: number, fn: (i: number) => Promise<V>) => Promise.all(Array.from({ length: n }, (_, i) => fn(i)));
const asOne = <V = Record<string, unknown>>(user: string, sql: string, params: unknown[]) => committed((c) => call<V>(c, user, sql, params));
const ok = (outcomes: Outcome<unknown>[]) => outcomes.filter((o) => o.ok).length;
const codes = (outcomes: Outcome<unknown>[]) => outcomes.map((o) => (o.ok ? 'ok' : `${o.code}${o.detail ? `:${o.detail}` : ''}`)).sort();
const posted = async (clip: string, kind: string) =>
  (await one<{ n: number }>(db(), 'select count(*)::int as n from public.ledger_transactions where clip_id = $1 and kind::text = $2', [clip, kind])).n;

beforeAll(async () => {
  people = await committed((c) => staff(c));
});
afterAll(closePool);

/** The budget, the reserve and every clip's figures agree, and no balance is below zero. */
async function sound(campaign: Campaign) {
  expect(await reconcile(db())).toEqual([]);
  const row = await one<{ counted: number; reserved: number }>(
    db(), 'select coalesce(sum(accrued - reversed), 0)::int as counted, coalesce(sum(reserved), 0)::int as reserved from public.reward_accruals r join public.clips c on c.id = r.clip_id where c.campaign_id = $1', [campaign.id]);
  expect(await balanceOf(db(), 'campaign_reserved', { campaign: campaign.id })).toBe(row.reserved);
  expect(await balanceOf(db(), 'campaign_budget', { campaign: campaign.id })).toBe(campaign.budget - row.counted - row.reserved);
  return row;
}

describe('readings and rewards at the same moment', () => {
  it('K1 BR-6.13 50 approvals against a budget for 10: every one answers, 10 are paid, the budget stops at zero', async () => {
    const campaign = await committed((c) => rewardCampaign(c, { budget: 15_000 }));
    const entries = await committed(async (c) => {
      const made: { clip: string; id: string }[] = [];
      for (let i = 0; i < 50; i++) {
        const clip = await acceptedClip(c, people, campaign);
        made.push({ clip, id: await record(c, people, clip, 1000) });
      }
      return made;
    });
    expect(ok(await times(50, (i) => asOne(people.reviewer2, APPROVE, [entries[i]!.id])))).toBe(50);
    const { rows } = await db().query('select accrued::int, uncovered::int from public.reward_accruals r join public.clips c on c.id = r.clip_id where c.campaign_id = $1', [campaign.id]);
    expect(rows.filter((r) => r.accrued === 1500 && r.uncovered === 0)).toHaveLength(10);
    expect(rows.filter((r) => r.accrued === 0 && r.uncovered === 1500)).toHaveLength(40);
    expect(await sound(campaign)).toEqual({ counted: 15_000, reserved: 0 });
  });

  it('K2 BR-6.14 one reading approved 20 times at once posts once and answers the same', async () => {
    const campaign = await committed((c) => rewardCampaign(c));
    const { clip, id } = await committed(async (c) => {
      const made = await acceptedClip(c, people, campaign);
      return { clip: made, id: await record(c, people, made, 5000) };
    });
    const replies = await times(20, () => asOne(people.reviewer2, APPROVE, [id]));
    expect(ok(replies)).toBe(20);
    expect(new Set(replies.map((r) => JSON.stringify(r))).size).toBe(1);
    expect(await posted(clip, 'reward_accrued')).toBe(1);
    expect((await sound(campaign)).counted).toBe(7500);
  });

  it('K3 two readings of one clip approved together count the higher once', async () => {
    const campaign = await committed((c) => rewardCampaign(c));
    for (let round = 0; round < 5; round++) {
      const ids = await committed(async (c) => {
        const clip = await acceptedClip(c, people, campaign);
        return [clip, await record(c, people, clip, 2000), await record(c, people, clip, 5000)];
      });
      expect(ok(await times(2, (i) => asOne(people.reviewer2, APPROVE, [ids[i + 1]])))).toBe(2);
      expect((await rewardOf(db(), ids[0]!)).accrued).toBe(7500);
    }
    await sound(campaign);
  });

  it('K4 BR-5.2 several clips of one clipper together never pass the clipper’s cap', async () => {
    const campaign = await committed((c) => rewardCampaign(c));
    const ids = await committed(async (c) => {
      const by = await clipper(c);
      const made: string[] = [];
      for (let i = 0; i < 4; i++) made.push(await record(c, people, await acceptedClip(c, people, campaign, by), 12_000));
      return made;
    });
    expect(ok(await times(4, (i) => asOne(people.reviewer2, APPROVE, [ids[i]])))).toBe(4);
    expect((await sound(campaign)).counted).toBe(50_000);
  });

  it('K5, K6 the release run twice at once, beside an approval on the same clip, releases each hold once', async () => {
    const campaign = await committed((c) => rewardCampaign(c));
    const clip = await committed(async (c) => {
      const made = await acceptedClip(c, people, campaign);
      await reading(c, people, made, 2000);
      return made;
    });
    const next = await committed((c) => record(c, people, clip, 5000));
    await Promise.all([committed((c) => release(c, 5)), committed((c) => release(c, 5)), asOne(people.reviewer2, APPROVE, [next])]);
    await committed((c) => release(c, 5));
    expect(await rewardOf(db(), clip)).toMatchObject({ accrued: 7500, released: 7500 });
    expect(await posted(clip, 'reward_released')).toBe(2);
    const by = await clipperOf(db(), clip);
    expect([await balanceOf(db(), 'clipper_pending', { clipper: by }), await balanceOf(db(), 'clipper_available', { clipper: by })]).toEqual([0, 7500]);
    await sound(campaign);
  });

  it('K7 the expiry run beside submissions, decisions and approvals of one campaign: nobody deadlocks, the reserve is exact', async () => {
    const campaign = await committed((c) => rewardCampaign(c, { budget: 1_000_000, terms: { pricing_model: 'hybrid', fixed_reward: 5000, clipper_cap: null } }));
    const { late, open, entries } = await committed(async (c) => {
      const made = { late: [] as string[], open: [] as string[], entries: [] as string[] };
      for (let i = 0; i < 8; i++) {
        const expiring = await submitClip(c, campaign);
        await run(c, people.reviewer, `public.cmd_clip_review($1, 'request_changes', 'F1', 'أضف الوسم')`, [expiring]);
        await c.query(`update public.clips set fix_deadline = now() - interval '1 minute' where id = $1`, [expiring]);
        made.late.push(expiring);
        made.open.push(await submitClip(c, campaign));
        made.entries.push(await record(c, people, await acceptedClip(c, people, campaign), 2000));
      }
      return made;
    });
    const settled = await Promise.allSettled([
      ...open.map((clip, i) => committed((c) => (i % 2 ? accept(c, people, clip) : reject(c, people, clip)))),
      ...entries.map((id) => committed((c) => run(c, people.reviewer2, APPROVE, [id]))),
      ...[1, 2, 3].map(() => committed((c) => c.query('select internal.clips_run_due()'))),
      ...[1, 2, 3, 4].map(() => committed((c) => submitClip(c, campaign))),
    ]);
    expect(settled.filter((s) => s.status === 'rejected')).toEqual([]);
    await committed((c) => c.query('select internal.clips_run_due()'));
    expect(await Promise.all(late.map((clip) => statusOf(db(), clip)))).toEqual(late.map(() => 'rejected'));
    // 8 accepted with 2000 views, 4 accepted without, 4 new ones waiting.
    expect(await sound(campaign)).toEqual({ counted: 8 * 8000 + 4 * 5000, reserved: 4 * 5000 });
  });

  it('K8 BR-6.3 clips born together against a small budget set aside no more than there is', async () => {
    const campaign = await committed((c) => rewardCampaign(c, { budget: 12_000, terms: { pricing_model: 'fixed', fixed_reward: 5000 } }));
    await times(10, () => committed((c) => submitClip(c, campaign)));
    expect(await sound(campaign)).toEqual({ counted: 0, reserved: 12_000 });
  });
});

describe('flags and reversals at the same moment', () => {
  it('K9 BR-7.2 approving beside suspending: counted before the stop, or refused, never counted on a stopped clip', async () => {
    const campaign = await committed((c) => rewardCampaign(c, { budget: 1_000_000 }));
    for (let round = 0; round < 6; round++) {
      const { clip, id } = await committed(async (c) => {
        const made = await acceptedClip(c, people, campaign);
        await run(c, people.manager, RAISE, [made, 'other', 'low', 'سبب كاف']);
        return { clip: made, id: await record(c, people, made, 5000) };
      });
      const [approved, stopped] = await Promise.all([
        asOne(people.reviewer2, APPROVE, [id]),
        asOne(people.manager, 'public.cmd_clip_suspend($1, $2)', [clip, 'للتحقق']),
      ]);
      expect(stopped.ok).toBe(true);
      expect(codes([approved])[0]).toMatch(/^(ok|CLIP_SUSPENDED)$/);
      expect((await rewardOf(db(), clip)).accrued).toBe(approved.ok ? 7500 : 0);
    }
    await sound(campaign);
  });

  it('K10 BR-6.14 one reversal asked for 20 times at once is one, and answers the same', async () => {
    const campaign = await committed((c) => rewardCampaign(c));
    const { clip, flag } = await committed(async (c) => {
      const made = await acceptedClip(c, people, campaign);
      await reading(c, people, made, 5000);
      const raised = await suspendedOn(c, people, made);
      await run(c, people.manager2, RESOLVE, [raised, 'confirmed', 'ثبت']);
      return { clip: made, flag: raised };
    });
    const k = key('reverse');
    const replies = await times(20, () => asOne(people.manager2, REVERSE, [flag, 'X1', 'مشاهدات مصطنعة', k]));
    expect(ok(replies)).toBe(20);
    expect(new Set(replies.map((r) => JSON.stringify(r))).size).toBe(1);
    expect(await posted(clip, 'reward_reversed')).toBe(1);
    expect((await sound(campaign)).counted).toBe(0);
  });

  it('K11 reversals of several clips of one clipper beside the release of their other holds: all returned, no deadlock', async () => {
    const campaign = await committed((c) => rewardCampaign(c, { budget: 1_000_000, terms: { clipper_cap: null } }));
    const { by, flags } = await committed(async (c) => {
      const person = await clipper(c);
      const made: string[] = [];
      for (let i = 0; i < 6; i++) {
        const clip = await acceptedClip(c, people, campaign, person);
        await reading(c, people, clip, 2000);
        if (i < 3) made.push(await suspendedOn(c, people, clip));
      }
      for (const flag of made) await run(c, people.manager2, RESOLVE, [flag, 'confirmed', 'ثبت']);
      return { by: person, flags: made };
    });
    const settled = await Promise.allSettled([
      ...flags.map((flag) => committed((c) => run(c, people.manager2, REVERSE, [flag, 'X1', 'سبب كاف', key()]))),
      ...[1, 2, 3].map(() => committed((c) => release(c, 5))),
    ]);
    expect(settled.filter((s) => s.status === 'rejected')).toEqual([]);
    await committed((c) => release(c, 5));
    expect((await sound(campaign)).counted).toBe(9000);
    expect([await balanceOf(db(), 'clipper_pending', { clipper: by }), await balanceOf(db(), 'clipper_available', { clipper: by })]).toEqual([0, 9000]);
  });

  it('K12, K13 the same signal raised together is one flag, and two managers decide it once', async () => {
    const clip = await committed(async (c) => acceptedClip(c, people, await rewardCampaign(c)));
    const raised = await times(8, (i) => asOne<{ flag_id: string }>(i % 2 ? people.manager : people.reviewer, RAISE, [clip, 'views_jump', 'low', 'سبب كاف']));
    expect(ok(raised)).toBe(8);
    const ids = new Set(raised.map((r) => (r.ok ? r.value.flag_id : '')));
    expect(ids.size).toBe(1);
    const [flag] = ids;
    const decided = await times(2, (i) => asOne(i ? people.manager : people.manager2, RESOLVE, [flag, 'cleared', 'لا مخالفة']));
    expect(codes(decided)).toEqual(['INVALID_STATE', 'ok']);
  });
});
