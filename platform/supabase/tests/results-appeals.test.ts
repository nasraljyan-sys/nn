// What a clipper and a client read of their own results (0023), and appeals (BR-7.5 to 7.8).
// The figures themselves are proven in rewards.test.ts: here, that they reach the right
// person whole, with their source, and that nothing of the agency's goes with them.
import { afterAll, describe, expect, it } from 'vitest';
import { closePool, one, rolledBack, type Db } from './helpers';
import {
  accept, acceptedClip, balanceOf, call, clipperOf, clipper, reading, record, reject, release, RESOLVE, REVERSE, rewardCampaign, rewardOf, rowsAs, run, staff,
  statusOf, submitClip, suspendedOn, type Outcome, type Staff,
} from './reward-scene';

afterAll(closePool);

const within = (fn: (db: Db, people: Staff) => Promise<void>) => rolledBack(async (db) => fn(db, await staff(db)));
const fails = (code: string, detail?: string) => expect.objectContaining({ ok: false, code, ...(detail === undefined ? {} : { detail }) });
const code = (result: Outcome<unknown>) => (result.ok ? 'ok' : result.code);
const OPEN = 'public.cmd_appeal_open($1, $2)';
const DECIDE = 'public.cmd_appeal_decide($1, $2, $3)';
const BODY = 'المقطع من الحلقة نفسها، والرابط يفتح عليها.';
const key = (n: string) => `results-${n}-key`;

describe('results', () => {
  it('D8 a clipper reads their views with source and time, the money and nothing of the agency’s', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      const me = await clipperOf(db, clip);
      await reading(db, people, clip, 5000);
      await record(db, people, clip, 9000);
      const results = await run<Record<string, unknown>>(db, me, 'public.clipper_clip_results($1)', [clip]);
      expect(results).toMatchObject({
        figure: { views: 5000, source: 'manual' },
        window_open: true,
        reward: { reserved: 0, held: 7500, released: 0, reversed: 0, uncovered: 0, is_simulated: true },
        can_appeal: false,
        appeals: [],
      });
      expect((results.readings as unknown[]).length).toBe(1);
      expect(JSON.stringify(results)).not.toMatch(/recorded_by|approved_by|proof|evidence|flag|blocked/);
      expect(await run(db, me, 'public.clipper_overview()')).toMatchObject({ pending: 7500, available: 0, views: { views: 5000, clips: 1, source: 'manual' }, recent: [{ clip_id: clip, figure: { views: 5000 } }] });
      expect(await rowsAs(db, me, `select clip_id, amount::int, status from public.clipper_rewards('held')`)).toEqual([{ clip_id: clip, amount: 7500, status: 'held' }]);
      await release(db, 4);
      expect(await run(db, me, 'public.clipper_overview()')).toMatchObject({ pending: 0, available: 7500 });
      expect(await rowsAs(db, me, `select clip_id, earned::int, figure ->> 'source' as source from public.clip_figures('clipper', array[$1]::uuid[])`, [clip])).toEqual([{ clip_id: clip, earned: 7500, source: 'manual' }]);
    }));

  it('a client reads what its campaigns came to; the parts add up to the budget; nobody else reads them', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      const second = await acceptedClip(db, people, campaign);
      const waiting = await submitClip(db, campaign);
      await db.query(`insert into public.campaign_stats (campaign_id) values ($1) on conflict do nothing`, [campaign.id]);
      await reading(db, people, clip, 5000);
      await reading(db, people, second, 3000);
      const read = (who: string, org = campaign.org) => run<Record<string, number>>(db, who, 'public.brand_performance($1, $2)', [org, campaign.id]);
      const result = await read(campaign.owner);
      expect(result).toMatchObject({ campaigns: 1, views: { views: 8000, clips: 2, source: 'manual' }, spent: 12_000, reserved: 0, remaining: 88_000, budget: 100_000, cost_per_1000: 1500 });
      expect(result.spent! + result.reserved! + result.remaining!).toBe(result.budget);
      expect(result).toMatchObject({ platforms: [{ platform: 'tiktok', figure: { views: 8000 } }], top: [{ clip_id: clip }, { clip_id: second }] });
      const other = await rewardCampaign(db);
      expect(await read(other.owner)).toBeNull();
      expect(await read(other.owner, other.org)).toBeNull();
      expect(await read(people.manager)).toBeNull();
      expect(await read(await clipperOf(db, clip))).toBeNull();
      // The client's list says views and never what a clipper earned; no side reads another's.
      const figures = (who: string, side: string) => rowsAs<{ clip_id: string; earned: string | null }>(db, who, 'select clip_id, earned from public.clip_figures($1, $2::uuid[]) order by earned', [side, [clip, waiting]]);
      expect((await figures(campaign.owner, 'brand')).map(({ earned }) => earned)).toEqual([null, null]);
      expect([await figures(campaign.owner, 'clipper'), await figures(other.owner, 'brand'), await figures(await clipperOf(db, clip), 'brand')]).toEqual([[], [], []]);
      expect((await figures(await clipperOf(db, clip), 'clipper')).map((row) => row.clip_id)).toEqual([clip]);
      await db.query(`update public.organizations set status = 'suspended' where id = $1`, [campaign.org]);
      expect(await read(campaign.owner)).toBeNull();
    }));
});

describe('appeals', () => {
  it('BR-7.5 the clipper appeals a rejection once, within its time; nobody else does', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await submitClip(db, campaign);
      const me = await clipperOf(db, clip);
      expect(await call(db, me, OPEN, [clip, BODY])).toEqual(fails('INVALID_STATE'));
      await reject(db, people, clip);
      expect(await run(db, me, 'public.clipper_clip_results($1)', [clip])).toMatchObject({ can_appeal: true });
      expect(code(await call(db, await clipper(db), OPEN, [clip, BODY]))).toBe('NOT_FOUND');
      expect(await call(db, me, OPEN, [clip, 'قصير'])).toEqual(fails('VALIDATION_FAILED', 'body'));
      const appeal = await run<string>(db, me, OPEN, [clip, BODY]);
      expect(code(await call(db, me, OPEN, [clip, BODY]))).toBe('APPEAL_EXISTS');
      // Taken back, it may be sent again; decided, it may not.
      await run(db, me, 'public.cmd_appeal_withdraw($1)', [appeal]);
      const again = await run<string>(db, me, OPEN, [clip, BODY]);
      expect(code(await call(db, await clipper(db), 'public.cmd_appeal_withdraw($1)', [again]))).toBe('NOT_FOUND');
      await run(db, people.manager, DECIDE, [again, 'upheld', 'المقطع خارج المصادر']);
      expect(code(await call(db, me, OPEN, [clip, BODY]))).toBe('APPEAL_EXISTS');
      expect(await statusOf(db, clip)).toBe('rejected');
      expect(await run(db, me, 'public.clipper_clip_results($1)', [clip])).toMatchObject({ can_appeal: false, appeals: [{ status: 'upheld', decision_note: 'المقطع خارج المصادر' }, { status: 'withdrawn' }] });
      await db.query('alter table public.clip_reviews disable trigger user');
      const late = await submitClip(db, campaign, me);
      await reject(db, people, late);
      await db.query(`update public.clip_reviews set at = at - interval '8 days' where clip_id = $1`, [late]);
      expect(code(await call(db, me, OPEN, [late, BODY]))).toBe('APPEAL_WINDOW_CLOSED');
    }));

  it('BR-7.6 whoever rejected does not judge; an accepted appeal pays by the engine', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db, { terms: { pricing_model: 'hybrid', fixed_reward: 2000 } });
      const clip = await submitClip(db, campaign);
      await run(db, people.manager, `public.cmd_clip_review($1, 'reject', 'R1', 'ليس من المصادر')`, [clip]);
      const appeal = await run<string>(db, await clipperOf(db, clip), OPEN, [clip, BODY]);
      expect(await call(db, people.manager, DECIDE, [appeal, 'overturned', 'كاف'])).toEqual(fails('DUAL_CONTROL_REQUIRED'));
      expect(code(await call(db, people.reviewer, DECIDE, [appeal, 'overturned', 'كاف']))).toBe('FORBIDDEN');
      expect(code(await call(db, people.manager2, DECIDE, [appeal, 'overturned', ' ']))).toBe('REASON_REQUIRED');
      const queue = (who: string) => rowsAs(db, who, `select appeal_id, against, can_decide, own_decision from public.appeals_queue('open')`);
      expect(await queue(people.manager)).toEqual([{ appeal_id: appeal, against: 'rejected', can_decide: false, own_decision: true }]);
      expect(await queue(people.manager2)).toEqual([{ appeal_id: appeal, against: 'rejected', can_decide: true, own_decision: false }]);
      expect([(await queue(people.reviewer)).length, (await queue(people.finance)).length, (await queue(campaign.owner)).length]).toEqual([1, 0, 0]);
      expect(await run(db, people.manager2, DECIDE, [appeal, 'overturned', 'المقطع من المصادر فعلاً'])).toMatchObject({ status: 'overturned', owed: 0 });
      expect([await statusOf(db, clip), (await rewardOf(db, clip)).accrued]).toEqual(['approved', 2000]);
      expect(code(await call(db, people.manager2, DECIDE, [appeal, 'upheld', 'مرة ثانية']))).toBe('INVALID_STATE');
    }));

  it('BR-7.6 a reversal is judged by neither who confirmed nor who reversed; accepted, its reward comes back once', () =>
    within(async (db, people) => {
      const third = (await staff(db)).manager;
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      await reading(db, people, clip, 5000);
      const flag = await suspendedOn(db, people, clip);
      await run(db, people.manager2, RESOLVE, [flag, 'confirmed', 'ثبت']);
      await run(db, third, REVERSE, [flag, 'X1', 'مشاهدات مصطنعة', key('a')]);
      const appeal = await run<string>(db, await clipperOf(db, clip), OPEN, [clip, BODY]);
      for (const who of [people.manager2, third]) expect(code(await call(db, who, DECIDE, [appeal, 'overturned', 'سبب كاف']))).toBe('DUAL_CONTROL_REQUIRED');
      await run(db, people.manager, DECIDE, [appeal, 'overturned', 'ثبتت صحة المشاهدات']);
      expect(await rewardOf(db, clip)).toMatchObject({ accrued: 15_000, reversed: 7500 });
      expect([await balanceOf(db, 'clipper_pending', { clipper: await clipperOf(db, clip) }), await balanceOf(db, 'campaign_budget', { campaign: campaign.id })]).toEqual([7500, 92_500]);
    }));

  it('BR-7.7 what the budget cannot cover, or a settled campaign cannot pay, is written down as owed and moves nothing', () =>
    within(async (db, people) => {
      const terms = { pricing_model: 'fixed' as const, rate_per_1000: null, fixed_reward: 6000 };
      const campaign = await rewardCampaign(db, { budget: 10_000, terms });
      const [first, second] = [await submitClip(db, campaign), await submitClip(db, campaign)];
      await reject(db, people, second);
      await accept(db, people, first);
      const appeal = await run<string>(db, await clipperOf(db, second), OPEN, [second, BODY]);
      expect(await run(db, people.manager, DECIDE, [appeal, 'overturned', 'مقبول بعد النظر'])).toMatchObject({ owed: 2000 });
      expect(await rewardOf(db, second)).toMatchObject({ accrued: 4000, uncovered: 2000 });

      const settled = await rewardCampaign(db, { terms });
      const clip = await submitClip(db, settled, undefined, 40);
      await reject(db, people, clip);
      const me = await clipperOf(db, clip);
      await db.query(`update public.campaigns set status = 'completed' where id = $1`, [settled.id]);
      const open = await run<string>(db, me, OPEN, [clip, BODY]);
      // BR-7.8
      expect(await call(db, people.finance, 'public.cmd_campaign_settle($1)', [settled.id])).toEqual(fails('SETTLE_BLOCKED', 'open_appeals'));
      await run(db, me, 'public.cmd_appeal_withdraw($1)', [open]);
      await run(db, people.finance, 'public.cmd_campaign_settle($1)', [settled.id]);
      const late = await run<string>(db, me, OPEN, [clip, BODY]);
      expect(await run(db, people.manager, DECIDE, [late, 'overturned', 'مقبول بعد النظر'])).toMatchObject({ owed: 6000 });
      expect(await balanceOf(db, 'clipper_pending', { clipper: me })).toBe(0);
      expect((await one<{ n: number }>(db, `select count(*)::int as n from public.notifications where kind = 'appeal.overturned' and user_id = $1`, [me])).n).toBe(1);
    }));
});
