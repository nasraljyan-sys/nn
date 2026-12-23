// Whatever the order of events, the money stays right (TEST-PLAN §3.4). Random sequences from a
// fixed seed, through the real commands; after each step the invariants of BR-5 and BR-6 are checked.
import { afterAll, describe, expect, it } from 'vitest';
import { closePool, key, one, reconcile, rolledBack } from './helpers';
import {
  accept, APPROVE, balanceOf, call, clipper, record, reject, release, RESOLVE, REVERSE, rewardCampaign, run, staff, submitClip, suspendedOn, type Terms,
} from './reward-scene';

afterAll(closePool);

const RUNS = Number(process.env.REWARD_RUNS ?? 60);
const STEPS = 25;

function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('random sequences', () => {
  it(`${RUNS} campaigns of ${STEPS} events keep every balance, cap and total right`, async () => {
    for (let seed = 1; seed <= RUNS; seed++)
      await rolledBack(async (db) => {
        const next = random(seed);
        const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
        const pick = <V>(list: readonly V[]): V => list[int(0, list.length - 1)]!;
        const model = pick(['cpm', 'fixed', 'hybrid'] as const);
        const terms: Partial<Terms> = {
          pricing_model: model,
          rate_per_1000: model === 'fixed' ? null : int(1, 4000),
          fixed_reward: model === 'cpm' ? null : int(1, 9000),
          min_views: pick([0, 1000, 2500]),
          clip_cap: pick([null, int(3000, 20_000)]),
          clipper_cap: pick([null, int(8000, 40_000)]),
        };
        const budget = pick([5000, 30_000, 500_000]);
        const people = await staff(db);
        const campaign = await rewardCampaign(db, { budget, terms });
        const clippers = [await clipper(db), await clipper(db)];
        const clips: string[] = [];
        const events: string[] = [];
        for (let step = 0; step < STEPS; step++) {
          const clip = clips.length ? pick(clips) : '';
          const event = clip ? pick(['submit', 'accept', 'reject', 'reading', 'reading', 'reading', 'release', 'reverse'] as const) : 'submit';
          events.push(event);
          const status = clip ? (await one<{ s: string }>(db, 'select status::text as s from public.clips where id = $1', [clip])).s : '';
          const waiting = status === 'submitted' || status === 'in_review';
          if (event === 'submit') clips.push(await submitClip(db, campaign, pick(clippers)));
          else if (event === 'release') await release(db, pick([0, 5]));
          else if (event === 'accept' && waiting) await accept(db, people, clip);
          else if (event === 'reject' && waiting) await reject(db, people, clip);
          else if (event === 'reading' && status !== 'rejected' && status !== 'reversed') {
            const id = await record(db, people, clip, int(0, 20_000));
            const answer = await call(db, people.reviewer2, APPROVE, [id]);
            expect(answer.ok, `seed ${seed}: ${JSON.stringify(answer)}`).toBe(true);
          } else if (event === 'reverse' && status === 'approved' && next() < 0.4) {
            const flag = await suspendedOn(db, people, clip, 'other');
            // A drop in the count raises its own flag: decided first, or the reversal waits for it.
            const { rows: others } = await db.query(`select id from public.fraud_flags where clip_id = $1 and status = 'open' and id <> $2`, [clip, flag]);
            for (const other of others) await run(db, people.manager, RESOLVE, [other.id, 'cleared', 'لا مخالفة']);
            await run(db, people.manager2, RESOLVE, [flag, 'confirmed', 'ثبت']);
            await run(db, people.manager2, REVERSE, [flag, 'X1', 'سبب كاف', key()]);
          } else continue;

          const where = `seed ${seed}, step ${step}: ${events.join(' ')} ${JSON.stringify(terms)} budget ${budget}`;
          const { rows } = await db.query(
            `select c.clipper_id, c.status::text, c.approved_views::int as views, r.reserved::int, r.accrued::int, r.released::int, r.reversed::int, r.uncovered::int,
                    coalesce((select sum(h.amount) from public.reward_holds h where h.clip_id = c.id and h.status = 'held'), 0)::int as held
               from public.clips c join public.reward_accruals r on r.clip_id = c.id where c.campaign_id = $1`, [campaign.id]);
          const sum = (of: (r: (typeof rows)[number]) => number, by?: string) => rows.filter((r) => !by || r.clipper_id === by).reduce((n, r) => n + of(r), 0);
          expect(await reconcile(db), where).toEqual([]);
          const left = await balanceOf(db, 'campaign_budget', { campaign: campaign.id });
          expect(left, where).toBeGreaterThanOrEqual(0);
          expect(left, where).toBe(budget - sum((r) => r.accrued - r.reversed + r.reserved));
          expect(await balanceOf(db, 'campaign_reserved', { campaign: campaign.id }), where).toBe(sum((r) => r.reserved));
          for (const by of clippers) {
            expect(await balanceOf(db, 'clipper_pending', { clipper: by }), where).toBe(sum((r) => r.held, by));
            expect(await balanceOf(db, 'clipper_available', { clipper: by }), where).toBe(sum((r) => r.released, by));
            if (terms.clipper_cap) expect(sum((r) => r.accrued - r.reversed + r.reserved, by), where).toBeLessThanOrEqual(terms.clipper_cap);
          }
          for (const r of rows) {
            const gross =
              (model === 'fixed' || r.views < terms.min_views! ? 0 : Math.floor((r.views * terms.rate_per_1000!) / 1000)) + (model === 'cpm' ? 0 : terms.fixed_reward!);
            const most = Math.min(gross, terms.clip_cap ?? Infinity);
            const worth = r.accrued - r.reversed + r.reserved;
            expect(worth, where).toBeLessThanOrEqual(most);
            expect(r.accrued - r.reversed, where).toBe(r.held + r.released);
            if (['rejected', 'reversed'].includes(r.status)) expect([worth, r.uncovered], where).toEqual([0, 0]);
            else expect(worth + r.uncovered, where).toBeLessThanOrEqual(most);
          }
        }
      });
  }, 90_000); // 1,500 steps, each with a check of the whole ledger: slow on a busy machine
});
