// Withdrawals and refunds under load, committed for real on many connections (as rewards-concurrency.test.ts).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Db } from './helpers';
import { closePool, committed, createUser, getPool, key, one, reconcile } from './helpers';
import {
  acceptedClip, balanceOf, call, clipperOf, RAISE, reading, release, RESOLVE, REVERSE, rewardCampaign, rewardOf, run, staff, statusOf, suspendedOn, type Outcome, type Staff,
} from './reward-scene';

let people: Staff & { finance2: string };
const db = () => getPool() as unknown as Db;
const times = <V>(n: number, fn: (i: number) => Promise<V>) => Promise.all(Array.from({ length: n }, (_, i) => fn(i)));
const asOne = <V = unknown>(user: string, sql: string, params: unknown[]) => committed((c) => call<V>(c, user, sql, params));
const tally = (outcomes: Outcome<unknown>[]) => {
  const count: Record<string, number> = {};
  for (const o of outcomes) count[o.ok ? 'ok' : o.code] = (count[o.ok ? 'ok' : o.code] ?? 0) + 1;
  return count;
};
const ASK = 'public.cmd_withdrawal_request($1, $2, $3)';
const posted = async (withdrawal: string, kind: string) =>
  (await one<{ n: number }>(db(), 'select count(*)::int as n from public.ledger_transactions where withdrawal_id = $1 and kind::text = $2', [withdrawal, kind])).n;

beforeAll(async () => {
  people = await committed(async (c) => {
    const base = await staff(c);
    const finance2 = await createUser(c, 'finance');
    await c.query(`insert into public.memberships (user_id, org_id, roles) select $1, id, '{finance}' from public.organizations where type = 'agency'`, [finance2]);
    return { ...base, finance2 };
  });
});
afterAll(closePool);

/** A clipper with 150.00 available and a verified method. */
const earner = () =>
  committed(async (c) => {
    const campaign = await rewardCampaign(c);
    const clip = await acceptedClip(c, people, campaign);
    await reading(c, people, clip, 10_000);
    await release(c, 4);
    const who = await clipperOf(c, clip);
    const method = await run<string>(c, who, 'public.cmd_payout_method_add($1)', ['الاسم الكامل']);
    await run(c, people.finance, 'public.cmd_payout_method_decide($1, true, null)', [method]);
    return { campaign, clip, who, method };
  });

describe('withdrawals at the same moment', () => {
  it('W1 BR-6.18 twenty different requests at once: one is made, the balance is reserved once', async () => {
    const { who, method } = await earner();
    expect(tally(await times(20, () => asOne(who, ASK, [10_000, method, key('w')])))).toEqual({ ok: 1, WITHDRAWAL_OPEN: 19 });
    expect(await balanceOf(db(), 'clipper_available', { clipper: who })).toBe(5000);
    expect(await balanceOf(db(), 'clipper_withdrawing', { clipper: who })).toBe(10_000);
    expect(await reconcile(db())).toEqual([]);
  });

  it('W2 BR-6.14 the same request twenty times, then the same payment twenty times: each posts once and answers the same', async () => {
    const { who, method } = await earner();
    const k = key('w');
    const made = await times(20, () => asOne<string>(who, ASK, [10_000, method, k]));
    expect(new Set(made.map((r) => JSON.stringify(r))).size).toBe(1);
    const id = (made[0] as { ok: true; value: string }).value;
    expect(tally(await times(10, () => asOne(people.finance, 'public.cmd_withdrawal_approve($1)', [id])))).toEqual({ ok: 1, INVALID_STATE: 9 });
    expect(tally(await times(20, () => asOne(people.finance2, 'public.cmd_withdrawal_pay($1, $2)', [id, 'REF-1'])))).toEqual({ ok: 20 });
    expect([await posted(id, 'withdrawal_requested'), await posted(id, 'withdrawal_paid')]).toEqual([1, 1]);
    expect(await balanceOf(db(), 'clipper_withdrawing', { clipper: who })).toBe(0);
  });

  it('W3 paying, refusing and cancelling one request together: the money goes one way only', async () => {
    for (let round = 0; round < 5; round++) {
      const { who, method } = await earner();
      const id = await committed((c) => run<string>(c, who, ASK, [10_000, method, key('w')]));
      if (round % 2) await committed((c) => run(c, people.finance, 'public.cmd_withdrawal_approve($1)', [id]));
      const outcomes = await Promise.all([
        asOne(people.finance2, 'public.cmd_withdrawal_pay($1, $2)', [id, 'REF-1']),
        asOne(people.finance, 'public.cmd_withdrawal_reject($1, $2)', [id, 'الحساب مغلق']),
        asOne(who, 'public.cmd_withdrawal_cancel($1)', [id]),
      ]);
      expect(tally(outcomes).ok).toBe(1);
      const returned = (await posted(id, 'withdrawal_rejected')) + (await posted(id, 'withdrawal_cancelled'));
      expect(returned + (await posted(id, 'withdrawal_paid'))).toBe(1);
      expect(await balanceOf(db(), 'clipper_available', { clipper: who })).toBe(5000 + returned * 10_000);
    }
  });

  it('W4 a reversal beside a request for the same money: never both, and nothing is lost', async () => {
    for (let round = 0; round < 5; round++) {
      const { who, method, clip, campaign } = await earner();
      const flag = await committed((c) => suspendedOn(c, people, clip));
      await committed((c) => run(c, people.manager2, RESOLVE, [flag, 'confirmed', 'مشاهدات مصطنعة']));
      const [asked, reversed] = await Promise.all([asOne(who, ASK, [10_000, method, key('w')]), asOne(people.manager2, REVERSE, [flag, 'X1', 'مشاهدات مصطنعة', key('r')])]);
      if (asked.ok) expect(reversed).toMatchObject({ ok: false, code: 'WITHDRAWAL_OPEN' });
      else expect([asked.code, reversed.ok]).toEqual(['BALANCE_INSUFFICIENT', true]);
      const total = (await balanceOf(db(), 'clipper_available', { clipper: who })) + (await balanceOf(db(), 'clipper_withdrawing', { clipper: who })) + (await rewardOf(db(), clip)).reversed;
      expect(total).toBe(15_000);
      expect(await statusOf(db(), clip)).toBe(reversed.ok ? 'reversed' : 'suspended');
      expect((await db().query('select * from internal.ledger_checks() where ref = any ($1)', [[who, campaign.id]])).rows).toEqual([]);
    }
  });

  it('W5 BR-6.20 a flag raised beside the approval: the payment that follows is stopped', async () => {
    const { who, method, clip } = await earner();
    const id = await committed((c) => run<string>(c, who, ASK, [10_000, method, key('w')]));
    await Promise.all([asOne(people.finance, 'public.cmd_withdrawal_approve($1)', [id]), asOne(people.manager, RAISE, [clip, 'other', 'medium', 'تفاعل غير معتاد'])]);
    const paid = await asOne(people.finance2, 'public.cmd_withdrawal_pay($1, $2)', [id, 'REF-1']);
    expect(['PAYOUT_BLOCKED', 'INVALID_STATE']).toContain(paid.ok ? 'ok' : paid.code);
  });
});

it('W6 BR-6.12 one refund completed ten times at once leaves once', async () => {
  const { campaign } = await earner();
  await db().query(`select internal.ledger_transfer('campaign_settled', $1, internal.ledger_account('campaign_budget', null, $2), internal.ledger_account('client_refundable', $3), 50000, true, null, $2)`, [
    key('settle'), campaign.id, campaign.org,
  ]);
  const asked = await times(5, () => asOne<string>(people.finance, 'public.cmd_refund_request($1, $2, $3, $4, $5)', [campaign.org, 'refund', 50_000, 'المتبقي', key('rf')]));
  expect(tally(asked)).toEqual({ ok: 1, REFUND_OPEN: 4 });
  const id = asked.find((o) => o.ok) as { ok: true; value: string };
  expect(tally(await times(10, () => asOne(people.finance2, 'public.cmd_refund_complete($1, $2)', [id.value, 'TR-1'])))).toEqual({ ok: 1, INVALID_STATE: 9 });
  expect(await balanceOf(db(), 'client_refundable', { org: campaign.org })).toBe(0);
  expect(await reconcile(db())).toEqual([]);
});
