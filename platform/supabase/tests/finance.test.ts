// Money leaving the agency's books and the books themselves (0026, 0027): payout methods,
// withdrawals by two people, corrections, refunds, invoices, reports and the reconciliation.
import { afterAll, describe, expect, it } from 'vitest';
import type { Db } from './helpers';
import { account, closePool, createBrand, createUser, key, one, reconcile, rolledBack, transfer } from './helpers';
import {
  acceptedClip, balanceOf, call, clipper, clipperOf, RAISE, reading, release, RESOLVE, REVERSE, rewardCampaign, rewardOf, rowsAs, run, staff, submitClip,
  suspendedOn, type Campaign, type Staff,
} from './reward-scene';

afterAll(closePool);

interface People extends Staff {
  owner: string;
  finance2: string;
}
async function agency(db: Db): Promise<People> {
  const people = await staff(db);
  const join = async (role: string) => {
    const user = await createUser(db, role);
    await db.query(`insert into public.memberships (user_id, org_id, roles) select $1, id, array[$2]::public.member_role[] from public.organizations where type = 'agency'`, [user, role]);
    return user;
  };
  return { ...people, owner: await join('agency_owner'), finance2: await join('finance') };
}
const within = (fn: (db: Db, people: People) => Promise<void>) => rolledBack(async (db) => fn(db, await agency(db)));
const fails = (code: string, detail?: string) => (detail === undefined ? expect.objectContaining({ ok: false, code }) : { ok: false, code, detail });
const setting = (db: Db, name: string, value: string) => db.query('update public.settings set value = $2::jsonb where key = $1', [name, value]);

const ASK = 'public.cmd_withdrawal_request($1, $2, $3)';
const OK = 'public.cmd_withdrawal_approve($1)';
const PAY = 'public.cmd_withdrawal_pay($1, $2)';
const NO = 'public.cmd_withdrawal_reject($1, $2)';
const money = async (db: Db, who: string) => ({
  available: await balanceOf(db, 'clipper_available', { clipper: who }),
  withdrawing: await balanceOf(db, 'clipper_withdrawing', { clipper: who }),
  clearing: await balanceOf(db, 'payout_clearing'),
});

/** A clipper with this much earned and released: views at 15.00 for each thousand. */
async function earner(db: Db, people: People, views = 10_000, campaign?: Campaign) {
  const where = campaign ?? (await rewardCampaign(db));
  const clip = await acceptedClip(db, people, where);
  await reading(db, people, clip, views);
  await release(db, 4);
  return { clip, who: await clipperOf(db, clip), campaign: where };
}
async function method(db: Db, people: People, who: string, name = 'الاسم الكامل'): Promise<string> {
  const id = await run<string>(db, who, 'public.cmd_payout_method_add($1)', [name]);
  await run(db, people.finance, 'public.cmd_payout_method_decide($1, true, null)', [id]);
  return id;
}

describe('payout methods (BR-6.19)', () => {
  it('asks for a second step, is verified by finance, and one refused says why', () =>
    within(async (db, people) => {
      const who = await clipper(db);
      const add = (name: string | null, aal: 'aal1' | 'aal2' = 'aal2') => call<string>(db, who, 'public.cmd_payout_method_add($1)', [name], aal);
      expect(await add('اسم', 'aal1')).toEqual(fails('REAUTH_REQUIRED'));
      expect(await add('  ')).toEqual(fails('VALIDATION_FAILED', 'holder_name'));
      const id = await run<string>(db, who, 'public.cmd_payout_method_add($1)', ['اسم الكليبر']);
      expect(await add('اسم الكليبر')).toEqual({ ok: true, value: id });
      const decide = (by: string, verified: boolean, note: string | null = null) => call(db, by, 'public.cmd_payout_method_decide($1, $2, $3)', [id, verified, note]);
      expect(await decide(people.manager, true)).toEqual(fails('FORBIDDEN'));
      expect(await decide(who, true)).toEqual(fails('NOT_FOUND'));
      expect(await decide(people.finance, false)).toEqual(fails('REASON_REQUIRED'));
      expect((await rowsAs<{ method_id: string }>(db, people.finance, 'select method_id from public.payout_methods_queue()')).map((r) => r.method_id)).toContain(id);
      expect((await decide(people.finance, false, 'الاسم لا يطابق الحساب')).ok).toBe(true);
      expect(await decide(people.finance, true)).toEqual(fails('INVALID_STATE'));
      expect(await run(db, who, 'public.clipper_withdrawals()')).toMatchObject({ method: null, refused: { holder_name: 'اسم الكليبر', note: 'الاسم لا يطابق الحساب' } });
    }));

  it('a method that replaces another waits before it can be used, and none changes under an open request', () =>
    within(async (db, people) => {
      const { who } = await earner(db, people);
      const first = await method(db, people, who);
      const second = await method(db, people, who, 'اسم آخر');
      expect(await call(db, who, ASK, [6000, first, key('w')])).toEqual(fails('PAYOUT_METHOD_UNVERIFIED'));
      expect(await call(db, who, ASK, [6000, second, key('w')])).toEqual(fails('PAYOUT_METHOD_WAITING'));
      await db.query('update public.payout_methods set usable_from = now() where id = $1', [second]);
      expect((await call(db, who, ASK, [6000, second, key('w')])).ok).toBe(true);
      expect(await call(db, who, 'public.cmd_payout_method_add($1)', ['ثالث جديد'])).toEqual(fails('WITHDRAWAL_OPEN'));
    }));
});

describe('withdrawals (BR-6.8 to 6.10, 6.18 to 6.21)', () => {
  it('moves the money once at each step, with two people, and the records agree', () =>
    within(async (db, people) => {
      const { who } = await earner(db, people);               // 150.00 released
      const m = await method(db, people, who);
      const before = await money(db, who);
      expect(before.available).toBe(15_000);
      const k = key('w');
      const id = await run<string>(db, who, ASK, [6000, m, k]);
      expect(await run<string>(db, who, ASK, [6000, m, k])).toBe(id);
      expect(await call(db, who, ASK, [7000, m, k])).toEqual(fails('IDEMPOTENCY_KEY_REUSED'));
      expect(await call(db, who, ASK, [6000, m, key('w')])).toEqual(fails('WITHDRAWAL_OPEN'));
      expect(await money(db, who)).toEqual({ ...before, available: 9000, withdrawing: 6000 });

      expect(await call(db, people.finance, PAY, [id, 'REF-1'])).toEqual(fails('INVALID_STATE'));
      for (const by of [people.manager, people.reviewer]) expect(await call(db, by, OK, [id])).toEqual(fails('FORBIDDEN'));
      expect(await call(db, who, OK, [id])).toEqual(fails('NOT_FOUND'));
      await run(db, people.finance, OK, [id]);
      expect(await call(db, people.finance, PAY, [id, 'REF-1'])).toEqual(fails('DUAL_CONTROL_REQUIRED'));
      expect(await call(db, people.finance2, PAY, [id, ' '])).toEqual(fails('VALIDATION_FAILED', 'reference'));
      expect(await call(db, who, 'public.cmd_withdrawal_cancel($1)', [id])).toEqual(fails('INVALID_STATE'));
      await run(db, people.finance2, PAY, [id, 'REF-1']);
      await run(db, people.finance2, PAY, [id, 'REF-1']);
      expect(await money(db, who)).toEqual({ available: 9000, withdrawing: 0, clearing: before.clearing + 6000 });
      expect(await call(db, people.finance, NO, [id, 'متأخر جداً'])).toEqual(fails('INVALID_STATE'));

      expect(await run(db, who, 'public.clipper_withdrawals()')).toMatchObject({ available: 9000, withdrawing: 0, paid: 6000, items: [{ id, amount: 6000, status: 'paid', reference: 'REF-1' }] });
      expect(await run(db, who, 'public.clipper_overview()')).toMatchObject({ available: 9000, paid_month: 6000 });
      expect(await one(db, 'select available::int, withdrawing::int, paid_total::int from public.clipper_stats where clipper_id = $1', [who])).toEqual({ available: 9000, withdrawing: 0, paid_total: 6000 });
      const { rows } = await db.query('select kind::text, is_simulated from public.ledger_transactions where withdrawal_id = $1 order by kind::text', [id]);
      expect(rows).toEqual([{ kind: 'withdrawal_paid', is_simulated: true }, { kind: 'withdrawal_requested', is_simulated: true }]);
      expect(await reconcile(db)).toEqual([]);
    }));

  it('a refusal and a cancellation give the whole amount back', () =>
    within(async (db, people) => {
      const { who } = await earner(db, people);
      const m = await method(db, people, who);
      const before = await money(db, who);
      const refused = await run<string>(db, who, ASK, [6000, m, key('w')]);
      expect(await call(db, people.finance, NO, [refused, ' '])).toEqual(fails('REASON_REQUIRED'));
      await run(db, people.finance, OK, [refused]);
      await run(db, people.finance, NO, [refused, 'الحساب مغلق']);
      expect(await money(db, who)).toEqual(before);
      const cancelled = await run<string>(db, who, ASK, [15_000, m, key('w')]);
      const other = await clipper(db);
      expect(await call(db, other, 'public.cmd_withdrawal_cancel($1)', [cancelled])).toEqual(fails('NOT_FOUND'));
      await run(db, who, 'public.cmd_withdrawal_cancel($1)', [cancelled]);
      expect(await call(db, who, 'public.cmd_withdrawal_cancel($1)', [cancelled])).toEqual(fails('INVALID_STATE'));
      expect(await money(db, who)).toEqual(before);
      expect(await reconcile(db)).toEqual([]);
    }));

  it('refuses below the minimum, above the balance, over the limit, while frozen, and to anyone not approved', () =>
    within(async (db, people) => {
      const { who } = await earner(db, people);
      const m = await method(db, people, who);
      const ask = (amount: number | null, k = key('w')) => call(db, who, ASK, [amount, m, k]);
      expect(await ask(4999)).toEqual(fails('WITHDRAWAL_BELOW_MINIMUM'));
      expect(await ask(15_001)).toEqual(fails('BALANCE_INSUFFICIENT'));
      for (const amount of [null, 0, -5000]) expect(await ask(amount)).toEqual(fails('VALIDATION_FAILED'));
      expect(await ask(6000, 'short')).toEqual(fails('VALIDATION_FAILED'));
      await setting(db, 'payouts_frozen', 'true');
      expect(await ask(6000)).toEqual(fails('PAYOUTS_FROZEN'));
      await setting(db, 'payouts_frozen', 'false');
      for (let i = 0; i < 3; i++) {
        const made = await ask(6000);
        expect(made.ok).toBe(true);
        await run(db, who, 'public.cmd_withdrawal_cancel($1)', [(made as { value: unknown }).value]);
      }
      expect(await ask(6000)).toEqual(fails('RATE_LIMITED'));
      await run(db, people.manager, 'public.cmd_clipper_suspend($1, $2)', [who, 'مخالفة الشروط']);
      expect(await ask(6000)).toEqual(fails('CLIPPER_NOT_APPROVED'));
      for (const by of [people.finance, people.owner]) expect(await call(db, by, ASK, [6000, m, key('w')])).toEqual(fails('NOT_FOUND'));
      expect((await money(db, who)).available).toBe(15_000);
    }));

  it('BR-1.2 nobody who accepted the clip takes part in paying it, unless the owner switched that off — and then it is written', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await submitClip(db, campaign);
      await run(db, people.owner, `public.cmd_clip_review($1, 'approve')`, [clip]);
      await reading(db, people, clip, 10_000);
      await release(db, 4);
      const who = await clipperOf(db, clip);
      const id = await run<string>(db, who, ASK, [6000, await method(db, people, who), key('w')]);
      expect(await call(db, people.owner, OK, [id])).toEqual(fails('DUAL_CONTROL_REQUIRED'));
      expect(await rowsAs(db, people.owner, 'select conflict from public.withdrawals_queue()')).toContainEqual({ conflict: true });
      await setting(db, 'require_dual_control', 'false');
      await run(db, people.owner, OK, [id]);
      await run(db, people.owner, PAY, [id, 'REF-9']);
      const { rows } = await db.query(`select after ->> 'same_person' as same from public.audit_log where entity_id = $1 and action in ('withdrawal.approved', 'withdrawal.paid')`, [id]);
      expect(rows).toEqual([{ same: 'true' }, { same: 'true' }]);
    }));

  it('BR-6.20, BR-8.4 an open flag, a stopped clip, a suspended clipper or a freeze stop the money, and only the agency reads why', () =>
    within(async (db, people) => {
      const { who, clip } = await earner(db, people);
      const id = await run<string>(db, who, ASK, [6000, await method(db, people, who), key('w')]);
      const approve = () => call(db, people.finance, OK, [id]);
      const { flag_id } = await run<{ flag_id: string }>(db, people.manager, RAISE, [clip, 'other', 'low', 'تفاعل غير معتاد']);
      expect(await approve()).toEqual(fails('PAYOUT_BLOCKED', 'flag'));
      expect(await rowsAs(db, people.finance, 'select blocked from public.withdrawals_queue()')).toContainEqual({ blocked: 'flag' });
      expect(JSON.stringify(await run(db, who, 'public.clipper_withdrawals()'))).not.toMatch(/flag|block/);
      await run(db, people.manager2, RESOLVE, [flag_id, 'cleared', 'سليم بعد التحقق']);
      await run(db, people.manager, 'public.cmd_clipper_suspend($1, $2)', [who, 'مخالفة الشروط']);
      expect(await approve()).toEqual(fails('PAYOUT_BLOCKED', 'clipper'));
      await run(db, people.manager, 'public.cmd_clipper_reinstate($1)', [who]);
      expect((await approve()).ok).toBe(true);
      await setting(db, 'payouts_frozen', 'true');
      expect(await call(db, people.finance2, PAY, [id, 'REF-2'])).toEqual(fails('PAYOUTS_FROZEN'));
      await setting(db, 'payouts_frozen', 'false');
      await suspendedOn(db, people, clip).then((flag) => run(db, people.manager2, RESOLVE, [flag, 'confirmed', 'مشاهدات مصطنعة']));
      expect(await call(db, people.finance2, PAY, [id, 'REF-2'])).toEqual(fails('PAYOUT_BLOCKED', 'suspended_clip'));
      expect((await money(db, who)).withdrawing).toBe(6000);
    }));

  it('BR-5.6 a reversal waits for the open request, then takes what is there and says what is missing', () =>
    within(async (db, people) => {
      const { who, clip, campaign } = await earner(db, people);
      const m = await method(db, people, who);
      const paid = await run<string>(db, who, ASK, [5000, m, key('w')]);
      await run(db, people.finance, OK, [paid]);
      await run(db, people.finance2, PAY, [paid, 'REF-3']);
      const open = await run<string>(db, who, ASK, [5000, m, key('w')]);
      const flag = await suspendedOn(db, people, clip);
      await run(db, people.manager2, RESOLVE, [flag, 'confirmed', 'مشاهدات مصطنعة']);
      expect(await call(db, people.manager2, REVERSE, [flag, 'X1', 'مشاهدات مصطنعة', key('r')])).toEqual(fails('WITHDRAWAL_OPEN'));
      await run(db, people.finance, NO, [open, 'المقطع موقوف']);
      expect(await run(db, people.manager2, REVERSE, [flag, 'X1', 'مشاهدات مصطنعة', key('r')])).toMatchObject({ from_available: 10_000, shortfall: 5000 });
      expect(await money(db, who)).toMatchObject({ available: 0, withdrawing: 0 });
      expect(await balanceOf(db, 'campaign_budget', { campaign: campaign.id })).toBe(campaign.budget - 5000);
      expect(await run(db, who, 'public.clipper_clip_results($1)', [clip])).toMatchObject({ reward: { released: 0, unrecovered: 5000, reversed: 10_000 } });
      expect(await run(db, people.manager, 'public.clip_reward_detail($1)', [clip])).toMatchObject({ reward: { released: 0, unrecovered: 5000 } });
      expect((await db.query('select * from internal.ledger_checks() where ref = any ($1)', [[campaign.id, who]])).rows).toEqual([]);
    }));
});

/** A campaign approved and waiting for its money, by its row. */
async function approvedCampaign(db: Db, { budget = 100_000, fee = 20_000 } = {}) {
  const org = await createBrand(db);
  const owner = await createUser(db, 'client');
  await db.query(`insert into public.memberships (user_id, org_id, roles) values ($1, $2, '{brand_owner}')`, [owner, org]);
  const { id } = await one<{ id: string }>(
    db,
    `insert into public.campaigns (org_id, title_ar, platforms, status, pricing_model, rate_per_1000, min_views, hold_days, earning_window_days, rewards_budget, fee_amount, starts_at, ends_at, current_terms_version)
     values ($1, 'حملة للتمويل', '{tiktok}', 'approved', 'cpm', 1500, 0, 3, 30, $2, $3, now(), now() + interval '30 days', 1) returning id`,
    [org, budget, fee],
  );
  return { id, org, owner };
}
const FUND = `public.cmd_funding_record($1, $2, 'simulated', 'حوالة', $3)`;

describe('funding, corrections and invoices', () => {
  it('a payment entered by mistake is answered by its opposite, once, and only before it is allocated', () =>
    within(async (db, people) => {
      const c = await approvedCampaign(db);
      const wrong = await run<string>(db, people.finance, FUND, [c.id, 900_000, key('f')]);
      const right = await run<string>(db, people.finance, FUND, [c.id, 120_000, key('f')]);
      const undo = (by: string, id: string, reason: string | null = 'رقم خاطئ') => call(db, by, 'public.cmd_funding_void($1, $2)', [id, reason]);
      expect(await undo(people.manager, wrong)).toEqual(fails('FORBIDDEN'));
      expect(await undo(people.finance, wrong, '')).toEqual(fails('REASON_REQUIRED'));
      expect((await undo(people.finance, wrong)).ok).toBe(true);
      expect(await undo(people.finance, wrong)).toEqual(fails('INVALID_STATE'));
      expect(await balanceOf(db, 'client_funding', { org: c.org })).toBe(120_000);
      await run(db, people.finance, 'public.cmd_funding_confirm($1)', [c.id]);
      expect(await undo(people.finance, right)).toEqual(fails('INVALID_STATE'));
      expect((await db.query(`select status::text from public.funding_records where campaign_id = $1 order by amount`, [c.id])).rows).toEqual([{ status: 'confirmed' }, { status: 'failed' }]);
      expect(await reconcile(db)).toEqual([]);
    }));

  it.each([
    [null, 0, 120_000],
    ['fee_only', 3000, 123_000],
    ['full', 18_000, 138_000],
  ] as const)('BR-6.24 funding issues one invoice that cannot be changed (VAT base %s)', (base, vat, total) =>
    within(async (db, people) => {
      await setting(db, 'vat_base', JSON.stringify(base));
      const c = await approvedCampaign(db);
      await run(db, people.finance, FUND, [c.id, total, key('f')]);
      await run(db, people.finance, 'public.cmd_funding_confirm($1)', [c.id]);
      await run(db, people.finance, 'public.cmd_funding_confirm($1)', [c.id]);
      const { rows } = await db.query<{ id: string }>('select id from public.invoices where campaign_id = $1', [c.id]);
      expect(rows).toHaveLength(1);
      const id = rows[0]!.id;
      expect(await run(db, c.owner, 'public.invoice_detail($1)', [id])).toMatchObject({
        kind: 'campaign', subtotal: 120_000, vat, total, vat_base: base, is_tax_invoice: false, is_simulated: true, lines: [{ amount: 100_000 }, { amount: 20_000 }],
      });
      for (const by of [people.manager, people.reviewer, await clipper(db), (await approvedCampaign(db)).owner]) expect(await run(db, by, 'public.invoice_detail($1)', [id])).toBeNull();
      for (const change of ['update public.invoices set total = 1, subtotal = 1, vat = 0 where id = $1', 'delete from public.invoices where id = $1', 'delete from public.invoice_lines where invoice_id = $1']) {
        await db.query('savepoint s');
        await expect(db.query(change, [id])).rejects.toThrow(/INVOICE_ISSUED/);
        await db.query('rollback to savepoint s');
      }
      expect((await db.query(`select 1 from public.notifications where user_id = $1 and kind = 'invoice.issued'`, [c.owner])).rows).toHaveLength(1);
    }));
});

describe('what is left goes back to the client (BR-6.11, 6.12)', () => {
  const REQUEST = 'public.cmd_refund_request($1, $2, $3, $4, $5)';
  const DONE = 'public.cmd_refund_complete($1, $2)';
  async function settled(db: Db, people: People) {
    const { campaign, clip, who } = await earner(db, people);            // 15,000 of 100,000 spent
    await db.query(`update public.campaigns set status = 'completed' where id = $1`, [campaign.id]);
    await db.query(`update public.clips set decided_at = now() - interval '90 days', submitted_at = now() - interval '90 days' where campaign_id = $1`, [campaign.id]);
    await run(db, people.finance, 'public.cmd_campaign_settle($1)', [campaign.id]);
    return { campaign, clip, who };
  }

  it('settling issues a credit note for the remainder, and the report equals the ledger', () =>
    within(async (db, people) => {
      const { campaign, clip } = await settled(db, people);
      expect(await balanceOf(db, 'client_refundable', { org: campaign.org })).toBe(85_000);
      expect(await one(db, 'select kind::text, total::int from public.invoices where campaign_id = $1', [campaign.id])).toEqual({ kind: 'credit_note', total: 85_000 });
      const report = await run<Record<string, unknown>>(db, people.finance, 'public.campaign_report($1)', [campaign.id]);
      expect(report).toMatchObject({
        money: { budget: 100_000, spent: 15_000, returned: 85_000, remaining: 0, reserved: 0 }, views: { views: 10_000, clips: 1 }, cost_per_1000: 1500,
        ledger: { spent: 15_000, matches: true }, rows: [{ clip_id: clip, reward: 15_000 }],
      });
      expect(await run(db, campaign.owner, 'public.campaign_report($1)', [campaign.id])).toMatchObject({ money: { spent: 15_000 }, billing: { fee: 0, vat: 0, total: 100_000 }, ledger: null });
      for (const by of [people.reviewer, await clipper(db), (await approvedCampaign(db)).owner]) expect(await run(db, by, 'public.campaign_report($1)', [campaign.id])).toBeNull();
      // A member of the client's team without the billing permission reads results, not what was billed.
      const member = await createUser(db, 'member');
      await db.query(`insert into public.memberships (user_id, org_id, roles) values ($1, $2, '{brand_member}')`, [member, campaign.org]);
      expect(await run(db, member, 'public.campaign_report($1)', [campaign.id])).toMatchObject({ billing: null, ledger: null });
      expect((await rowsAs<{ campaign_id: string }>(db, campaign.owner, 'select campaign_id from public.campaign_reports_list()')).map((r) => r.campaign_id)).toEqual([campaign.id]);
      expect(await run(db, member, 'public.client_billing($1)', [campaign.org])).toBeNull();
    }));

  it('takes two people, a reference and one open request at a time, and pays or carries over once', () =>
    within(async (db, people) => {
      const { campaign } = await settled(db, people);
      const ask = (by: string, kind: string, amount: number, k = key('rf')) => call<string>(db, by, REQUEST, [campaign.org, kind, amount, 'المتبقي من الحملة', k]);
      expect(await ask(people.manager, 'refund', 1000)).toEqual(fails('FORBIDDEN'));
      expect(await ask(people.finance, 'refund', 85_001)).toEqual(fails('BALANCE_INSUFFICIENT'));
      expect(await ask(people.finance, 'gift', 1000)).toEqual(fails('VALIDATION_FAILED', 'kind'));
      const k = key('rf');
      const first = await ask(people.finance, 'refund', 60_000, k);
      expect(await ask(people.finance, 'refund', 60_000, k)).toEqual(first);
      expect(await ask(people.finance2, 'carry_over', 1000)).toEqual(fails('REFUND_OPEN'));
      const id = (first as { value: string }).value;
      expect(await call(db, people.finance, DONE, [id, 'TR-1'])).toEqual(fails('DUAL_CONTROL_REQUIRED'));
      expect(await call(db, people.finance2, DONE, [id, null])).toEqual(fails('VALIDATION_FAILED', 'reference'));
      await run(db, people.finance2, DONE, [id, 'TR-1']);
      expect(await call(db, people.finance2, DONE, [id, 'TR-1'])).toEqual(fails('INVALID_STATE'));
      const carried = (await ask(people.finance2, 'carry_over', 20_000)) as { value: string };
      await run(db, people.finance, DONE, [carried.value, null]);
      const dropped = (await ask(people.finance, 'refund', 5000)) as { value: string };
      await run(db, people.finance, 'public.cmd_refund_cancel($1, $2)', [dropped.value, 'تراجع العميل']);
      expect(await balanceOf(db, 'client_refundable', { org: campaign.org })).toBe(5000);
      expect(await balanceOf(db, 'client_funding', { org: campaign.org })).toBe(20_000);
      expect(await run(db, campaign.owner, 'public.client_billing($1)', [campaign.org])).toMatchObject({ balance: 20_000, refundable: 5000, refunds: [{ status: 'completed' }, { status: 'completed' }] });
      expect(JSON.stringify(await run(db, campaign.owner, 'public.client_billing($1)', [campaign.org]))).not.toContain('المتبقي من الحملة');
      expect(await reconcile(db)).toEqual([]);
    }));

  it('BR-7.7 the owner pays what an accepted appeal is owed, once, and never above what the clip came to', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await submitClip(db, campaign, undefined, 2);
      await run(db, people.reviewer, `public.cmd_clip_review($1, 'approve')`, [clip]);
      await reading(db, people, clip, 10_000);
      await release(db, 4);
      const flag = await suspendedOn(db, people, clip);
      await run(db, people.manager2, RESOLVE, [flag, 'confirmed', 'مشاهدات مصطنعة']);
      await run(db, people.manager2, REVERSE, [flag, 'X1', 'مشاهدات مصطنعة', key('r')]);
      await db.query(`update public.campaigns set status = 'completed' where id = $1`, [campaign.id]);
      await run(db, people.finance, 'public.cmd_campaign_settle($1)', [campaign.id]);
      const who = await clipperOf(db, clip);
      const opened = await run<unknown>(db, who, 'public.cmd_appeal_open($1, $2)', [clip, 'المشاهدات حقيقية وهذا إثباتها']);
      const { id } = await one<{ id: string }>(db, 'select id from public.appeals where clip_id = $1', [clip]);
      expect(opened).toBeTruthy();
      await run(db, people.owner, `public.cmd_appeal_decide($1, 'overturned', $2)`, [id, 'ثبتت صحة المشاهدات']);
      const pay = (by: string) => call(db, by, 'public.cmd_appeal_pay_owed($1)', [id]);
      expect(await pay(people.finance)).toEqual(fails('FORBIDDEN'));
      expect(await rowsAs(db, people.owner, 'select owed::int, owed_due::int, owed_paid::int from public.appeals_queue($1)', ['decided'])).toContainEqual({ owed: 15_000, owed_due: 15_000, owed_paid: 0 });
      expect(await pay(people.owner)).toEqual({ ok: true, value: 15_000 });
      expect(await pay(people.owner)).toEqual({ ok: true, value: 15_000 });
      expect(await balanceOf(db, 'clipper_available', { clipper: who })).toBe(15_000);
      expect((await rewardOf(db, clip)).reversed).toBe(15_000);
      expect((await db.query('select * from internal.ledger_checks() where ref = any ($1)', [[campaign.id, who]])).rows).toEqual([]);
    }));
});

describe('the ledger, for finance and the owner', () => {
  it('the owner corrects a balance against `adjustments`, with a reason, never below zero, never a balance others must equal', () =>
    within(async (db, people) => {
      const { who, campaign } = await earner(db, people);
      const target = await account(db, 'clipper_available', { clipper: who });
      const adjust = (by: string, add: boolean, amount: number, k = key('a'), reason: string | null = 'خطأ في احتساب سابق', on = target, aal: 'aal1' | 'aal2' = 'aal2') =>
        call<string>(db, by, 'public.cmd_ledger_adjust($1, $2, $3, $4, $5)', [on, add, amount, reason, k], aal);
      expect(await adjust(people.finance, true, 100)).toEqual(fails('FORBIDDEN'));
      expect(await adjust(people.owner, true, 100, key('a'), null)).toEqual(fails('REASON_REQUIRED'));
      expect(await adjust(people.owner, false, 15_001)).toEqual(fails('BALANCE_INSUFFICIENT'));
      for (const on of [await account(db, 'campaign_budget', { campaign: campaign.id }), await account(db, 'clipper_pending', { clipper: who }), await account(db, 'payout_clearing'), await account(db, 'external')])
        expect(await adjust(people.owner, true, 100, key('a'), 'سبب ما', on)).toEqual(fails('NOT_FOUND'));
      const k = key('a');
      const made = await adjust(people.owner, false, 1000, k);
      expect(made.ok).toBe(true);
      expect(await adjust(people.owner, false, 1000, k)).toEqual(made);
      expect(await adjust(people.owner, false, 2000, k)).toEqual(fails('IDEMPOTENCY_KEY_REUSED'));
      expect(await balanceOf(db, 'clipper_available', { clipper: who })).toBe(14_000);
      expect(await reconcile(db)).toEqual([]);
      expect(await rowsAs(db, people.finance, 'select * from public.adjustable_accounts()')).toEqual([]);
    }));

  it('lists, sums and exports entries to finance only, and writes the export down', () =>
    within(async (db, people) => {
      const { campaign } = await earner(db, people);
      type Row = { kind: string; amount: string; entries: { direction: string; amount: number }[] };
      const list = (by: string) => rowsAs<Row>(db, by, 'select kind::text, amount, entries from public.ledger_list(null, $1)', [campaign.id]);
      const rows = await list(people.finance);
      expect(rows.map((r) => r.kind)).toContain('campaign_funded');
      for (const row of rows) for (const side of ['debit', 'credit']) expect(row.entries.filter((e) => e.direction === side).reduce((sum, e) => sum + e.amount, 0)).toBe(Number(row.amount));
      const span = `now() - interval '1 day', now() + interval '1 day'`;
      expect((await run<unknown[]>(db, people.finance, `public.cmd_ledger_export(${span})`)).length).toBeGreaterThan(5);
      expect(await run(db, people.finance, `public.finance_summary(${span})`)).toMatchObject({ is_simulated: true });
      for (const by of [people.manager, people.reviewer, campaign.owner]) {
        expect(await list(by)).toEqual([]);
        expect(await run(db, by, `public.finance_summary(${span})`)).toBeNull();
        expect(await run(db, by, 'public.ledger_overview()')).toBeNull();
        expect((await call(db, by, `public.cmd_ledger_export(${span})`)).ok).toBe(false);
      }
      expect((await db.query(`select 1 from public.audit_log where action = 'ledger.exported' and actor_id = $1`, [people.finance])).rows).toHaveLength(1);
    }));

  it('BR-6.16 the reconciliation finds what the ledger alone cannot, and tells finance once', () =>
    within(async (db, people) => {
      const { who, campaign } = await earner(db, people);
      const told = async () => (await one<{ n: number }>(db, `select count(*)::int as n from public.notifications where user_id = $1 and kind = 'ledger.mismatch'`, [people.finance])).n;
      const problems = async () => (await db.query<{ problem: string }>('select problem from internal.ledger_checks() where ref = any ($1) order by 1', [[who, campaign.id]])).rows.map((r) => r.problem);
      expect(await problems()).toEqual([]);
      // Money moved behind the records' back: every entry is balanced, and still something is wrong.
      await transfer(db, await account(db, 'clipper_available', { clipper: who }), await account(db, 'clipper_withdrawing', { clipper: who }), 500, { kind: 'withdrawal_requested' });
      await transfer(db, await account(db, 'campaign_budget', { campaign: campaign.id }), await account(db, 'clipper_pending', { clipper: who }), 700, { kind: 'reward_accrued' });
      expect(await reconcile(db)).toEqual([]);
      expect(await problems()).toEqual(['PENDING_MISMATCH', 'SPENT_MISMATCH', 'WITHDRAWING_MISMATCH']);
      expect(await call(db, people.manager, 'public.cmd_reconcile()')).toEqual(fails('FORBIDDEN'));
      expect(await run(db, people.finance2, 'public.cmd_reconcile()')).toBe(false);
      expect(await told()).toBe(1);
      await run(db, people.finance2, 'public.cmd_reconcile()');
      expect(await told()).toBe(1);
      expect(await run(db, people.finance, 'public.ledger_overview()')).toMatchObject({ last_run: { ok: false } });
    }));
});
