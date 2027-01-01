// What the review before the launch found in the database (migration 0033).
import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import type { Db } from './helpers';
import { closePool, createUser, one, reconcile, rolledBack } from './helpers';
import {
  accept, acceptedClip, balanceOf, call, clipper, clipperOf, reading, reject, rewardCampaign, rewardOf, REVERSE, RESOLVE, rowsAs, run, staff, submitClip, suspendedOn,
  type Campaign, type Staff,
} from './reward-scene';

afterAll(closePool);

const key = (name: string) => `${name}-${randomUUID()}`;
const within = (fn: (db: Db, people: Staff) => Promise<void>) => rolledBack(async (db) => fn(db, await staff(db)));
/** A fixed reward: what a clip is worth is set aside as soon as it is sent. */
const fixed = { pricing_model: 'fixed' as const, rate_per_1000: null, fixed_reward: 5000, clip_cap: null, clipper_cap: null };
const task = (db: Db) => db.query('select internal.campaigns_run_due()');
const isClosed = async (db: Db, campaign: Campaign) => (await one<{ closed: boolean }>(db, 'select submissions_closed_at is not null as closed from public.campaigns where id = $1', [campaign.id])).closed;
const budget = (db: Db, campaign: Campaign) => balanceOf(db, 'campaign_budget', { campaign: campaign.id });

describe('a campaign that closed on money only set aside (BR-2.13)', () => {
  it('opens again when that money returns, and its history names nobody for either', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db, { budget: 50_000, terms: fixed, closeAt: 90 });
      const clips = [];
      for (let i = 0; i < 9; i += 1) clips.push(await submitClip(db, campaign));
      expect(await isClosed(db, campaign)).toBe(true);
      await reject(db, people, clips[0]!);
      await task(db);
      expect(await isClosed(db, campaign)).toBe(false);
      await submitClip(db, campaign);
      expect(await isClosed(db, campaign)).toBe(true);

      const shown = await rowsAs<{ kind: string; actor_name: string | null; actor_side: string }>(db, campaign.owner, 'select kind, actor_name, actor_side from public.campaign_timeline($1)', [campaign.id]);
      expect(shown.filter(({ kind }) => kind.startsWith('submissions'))).toEqual(
        ['submissions_closed', 'submissions_reopened', 'submissions_closed'].map((kind) => ({ kind, actor_name: null, actor_side: 'system' })),
      );
    }));

  it('names nobody even when a clipper’s own clip set it off', () =>
    within(async (db) => {
      const campaign = await rewardCampaign(db, { budget: 50_000, terms: fixed, closeAt: 90 });
      const who = await createUser(db, 'Real Name');
      await db.query(`insert into public.audit_log (actor_id, actor_role, action, entity, entity_id, after) values ($1, 'clipper', 'campaign.submissions_closed', 'campaigns', $2, '{}')`, [who, campaign.id]);
      const shown = await rowsAs<Record<string, unknown>>(db, campaign.owner, 'select * from public.campaign_timeline($1)', [campaign.id]);
      expect(shown.at(-1)).toMatchObject({ kind: 'submissions_closed', actor_name: null, actor_side: 'system' });
      expect(JSON.stringify(shown)).not.toContain('Real Name');
    }));

  it('stays closed once it ended or was cancelled', () =>
    within(async (db, people) => {
      for (const status of ['completed', 'cancelled']) {
        const campaign = await rewardCampaign(db, { budget: 50_000, terms: fixed, closeAt: 90 });
        const clips = [];
        for (let i = 0; i < 9; i += 1) clips.push(await submitClip(db, campaign));
        await db.query('update public.campaigns set status = $2::public.campaign_status where id = $1', [campaign.id, status]);
        await reject(db, people, clips[0]!);
        await task(db);
        expect(await isClosed(db, campaign), status).toBe(true);
      }
    }));
});

describe('a settled campaign', () => {
  it('BR-8.6 lets its cover go, and nothing else change', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const { path } = await run<{ path: string }>(db, people.manager, `public.cmd_campaign_prepare_upload($1, 'image/png', 2000)`, [campaign.id]);
      await db.query(`insert into storage.objects (bucket_id, name, owner_id) values ('campaign-assets', $1, $2)`, [path, people.manager]);
      await db.query(`select public.cmd_file_attest('campaign-assets', $1, 'image/png', 2000)`, [path]);
      const asset = await run<string>(db, people.manager, `public.cmd_campaign_add_asset($1, $2, 'raw', 'a picture')`, [campaign.id, path]);
      const cover = (by: string | null, name: string | null) => call(db, people.manager, 'public.cmd_campaign_set_cover($1, $2, $3)', [campaign.id, by, name]);
      expect(await cover(asset, 'سارة')).toMatchObject({ ok: true });
      await run(db, people.manager, 'public.cmd_campaign_complete($1)', [campaign.id]);
      await run(db, people.finance, 'public.cmd_campaign_settle($1)', [campaign.id]);

      const change = async (sets: string) => {
        await db.query('savepoint change');
        const outcome = await db.query(`update public.campaigns set ${sets} where id = $1`, [campaign.id]).then(() => 'changed', (error: Error) => error.message);
        await db.query('rollback to savepoint change');
        return outcome;
      };
      expect(await change(`title_ar = 'عنوان آخر'`)).toBe('CAMPAIGN_LOCKED');
      expect(await change(`cover_file_id = null, cover_allowed_by = null, settled_at = null`)).toBe('CAMPAIGN_LOCKED');
      expect(await change(`cover_allowed_by = 'هند'`)).toBe('CAMPAIGN_LOCKED');
      expect(await cover(null, null)).toMatchObject({ ok: true });
      expect(await one(db, 'select cover_file_id, cover_allowed_by from public.campaigns where id = $1', [campaign.id])).toEqual({ cover_file_id: null, cover_allowed_by: null });
      expect(await cover(asset, 'سارة')).toMatchObject({ ok: false });
    }));
});

describe('erasing a person', () => {
  it('waits for the settlement of a campaign cancelled half-way, for its clipper and for its client', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db);
      const clip = await submitClip(db, campaign, undefined, 40);
      await reject(db, people, clip);
      await db.query(`update public.campaigns set status = 'cancelled' where id = $1`, [campaign.id]);
      const blocks = async (user: string) => (await one<{ b: string[] }>(db, 'select internal.erasure_blocks($1) as b', [user])).b;
      expect(await blocks(await clipperOf(db, clip))).toEqual(['campaign']);
      expect(await blocks(campaign.owner)).toEqual(['client']);
      await run(db, people.finance, 'public.cmd_campaign_settle($1)', [campaign.id]);
      expect(await blocks(await clipperOf(db, clip))).toEqual([]);
      // What came back to the client is still to be paid out to them.
      expect([await blocks(campaign.owner), await balanceOf(db, 'client_refundable', { org: campaign.org })]).toEqual([['client'], 100_000]);
    }));

  it('is not held back for ever by an appeal the campaign has paid since, and is by one still due', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db, { budget: 10_000, terms: { ...fixed, fixed_reward: 6000 } });
      const [first, second] = [await submitClip(db, campaign, undefined, 40), await submitClip(db, campaign, undefined, 40)];
      await reject(db, people, second);
      await accept(db, people, first);
      const who = await clipperOf(db, second);
      const appeal = await run<string>(db, who, 'public.cmd_appeal_open($1, $2)', [second, 'المقطع من المصادر المسموحة كما طلبتم']);
      expect(await run(db, people.manager, 'public.cmd_appeal_decide($1, $2, $3)', [appeal, 'overturned', 'مقبول بعد النظر'])).toMatchObject({ owed: 2000 });
      const appeals = async () => (await one<{ b: string[] }>(db, 'select internal.erasure_blocks($1) as b', [who])).b.includes('appeal');
      expect(await appeals()).toBe(true);
      // The first clip is reversed; its 6,000 return and pay the 2,000.
      const flag = await suspendedOn(db, people, first);
      await run(db, people.manager2, RESOLVE, [flag, 'confirmed', 'تأكد بعد المراجعة']);
      await run(db, people.manager2, REVERSE, [flag, 'X1', 'مشاهدات غير حقيقية', key('reverse')]);
      await task(db);
      expect(await rewardOf(db, second)).toMatchObject({ accrued: 6000, uncovered: 0 });
      expect(await appeals()).toBe(false);
    }));
});

describe('a campaign cancelled before it ran (BR-2.9)', () => {
  /** Approved, with a fee, and not paid for yet; 264,500 is due for it with VAT on everything. */
  const waiting = async (db: Db) => {
    await db.query(`update public.settings set value = '"full"' where key = 'vat_base'`);
    const { id, org } = await rewardCampaign(db);
    const { id: campaign } = await one<{ id: string }>(
      db,
      `insert into public.campaigns (org_id, title_ar, platforms, status, pricing_model, rate_per_1000, rewards_budget, fee_amount, starts_at, ends_at, current_terms_version)
       select org_id, 'حملة لم تبدأ', platforms, 'approved', pricing_model, rate_per_1000, 200000, 30000, now() - interval '1 hour', now() + interval '20 days', 1 from public.campaigns where id = $1 returning id`,
      [id],
    );
    return { campaign, org };
  };
  const pay = (db: Db, people: Staff, campaign: string, amount: number) => run(db, people.finance, `public.cmd_funding_record($1, $2, 'simulated', 'SIM', $3)`, [campaign, amount, key('fund')]);
  const cancel = (db: Db, people: Staff, campaign: string) => run(db, people.manager, 'public.cmd_campaign_cancel($1, $2)', [campaign, 'أُجّل الإطلاق']);
  const money = async (db: Db, org: string) => [await balanceOf(db, 'client_funding', { org }), await balanceOf(db, 'client_refundable', { org })];

  it.each([['confirmed', true], ['not confirmed', false]])('gives back what was paid above the amount due (%s)', (_, confirmed) =>
    within(async (db, people) => {
      const { campaign, org } = await waiting(db);
      await pay(db, people, campaign, 300_000);
      if (confirmed) await run(db, people.finance, 'public.cmd_funding_confirm($1)', [campaign]);
      await cancel(db, people, campaign);
      expect(await money(db, org)).toEqual([0, 300_000]);
      expect(await reconcile(db)).toEqual([]);
    }));

  it('never takes another campaign’s payment along, when part of this one came from the client’s balance', () =>
    within(async (db, people) => {
      const { campaign, org } = await waiting(db);
      await db.query(
        `select internal.ledger_transfer('funding_recorded', $1, internal.ledger_account('external'), internal.ledger_account('client_funding', $2), 250000, true)`,
        [key('earlier'), org],
      );
      await pay(db, people, campaign, 20_000);
      await run(db, people.finance, 'public.cmd_funding_confirm($1)', [campaign]);
      expect(await money(db, org)).toEqual([5500, 0]);
      await cancel(db, people, campaign);
      expect(await money(db, org)).toEqual([5500, 264_500]);
    }));

  it('answers the invoice with a credit note of the same lines and VAT, and only when there is one', () =>
    within(async (db, people) => {
      const { campaign, org } = await waiting(db);
      await pay(db, people, campaign, 264_500);
      await run(db, people.finance, 'public.cmd_funding_confirm($1)', [campaign]);
      await cancel(db, people, campaign);
      const { rows } = await db.query(
        `select i.kind::text, i.subtotal::int, i.vat::int, i.vat_base, i.total::int, (select jsonb_agg(l.amount order by l.amount) from public.invoice_lines l where l.invoice_id = i.id) as lines
           from public.invoices i where i.campaign_id = $1 order by i.kind::text`, [campaign]);
      const figures = { subtotal: 230_000, vat: 34_500, vat_base: 'full', total: 264_500, lines: [30_000, 200_000] };
      expect(rows).toEqual([{ kind: 'campaign', ...figures }, { kind: 'credit_note', ...figures }]);

      const second = await waiting(db);
      await pay(db, people, second.campaign, 1000);
      await cancel(db, people, second.campaign);
      expect((await db.query('select 1 from public.invoices where org_id = $1', [second.org])).rowCount).toBe(0);
      expect(await money(db, org)).toEqual([0, 264_500]);
    }));
});

describe('accepted clips the budget could not pay (BR-5.2)', () => {
  it('are paid the oldest first when money returns, each once, and before submissions open again', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db, { budget: 10_000, terms: fixed, closeAt: 90 });
      const held = [await submitClip(db, campaign, undefined, 9), await submitClip(db, campaign, undefined, 8)];
      const [later, earlier] = [await acceptedClip(db, people, campaign), await submitClip(db, campaign, undefined, 5)];
      await accept(db, people, earlier);
      const paid = async () => [(await rewardOf(db, earlier)).accrued, (await rewardOf(db, later)).accrued];
      expect([await budget(db, campaign), await paid()]).toEqual([0, [0, 0]]);

      await reject(db, people, held[0]!);
      await task(db);
      expect([await budget(db, campaign), await paid(), await isClosed(db, campaign)]).toEqual([0, [5000, 0], true]);
      await task(db);
      expect(await paid()).toEqual([5000, 0]);
      await reject(db, people, held[1]!);
      await task(db);
      await task(db);
      expect([await budget(db, campaign), await paid()]).toEqual([0, [5000, 5000]]);
      expect(await rewardOf(db, later)).toMatchObject({ uncovered: 0 });
      expect(await reconcile(db)).toEqual([]);
    }));

  it('are paid by the settlement itself, before the rest goes back to the client', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db, { budget: 10_000, terms: { ...fixed, fixed_reward: 8000 } });
      const held = await submitClip(db, campaign, undefined, 41);
      const clip = await submitClip(db, campaign, undefined, 40);
      await accept(db, people, clip);
      expect(await rewardOf(db, clip)).toMatchObject({ accrued: 2000, uncovered: 6000 });
      await run(db, people.manager, 'public.cmd_campaign_complete($1)', [campaign.id]);
      await reject(db, people, held);
      expect(await run(db, people.finance, 'public.cmd_campaign_settle($1)', [campaign.id])).toMatchObject({ returned_to_client: 2000 });
      expect(await rewardOf(db, clip)).toMatchObject({ accrued: 8000, uncovered: 0 });
      expect(await reconcile(db)).toEqual([]);
    }));

  it('keep to the clipper’s cap, and get nothing once reversed', () =>
    within(async (db, people) => {
      const campaign = await rewardCampaign(db, { budget: 10_000, terms: { clip_cap: null, clipper_cap: 9000 } });
      const by = await clipper(db);
      const [one_, two] = [await acceptedClip(db, people, campaign, by), await acceptedClip(db, people, campaign)];
      await reading(db, people, two, 4000); // 6,000
      await reading(db, people, one_, 8000); // worth 12,000, capped at 9,000, and 4,000 is left
      expect(await rewardOf(db, one_)).toMatchObject({ accrued: 4000, uncovered: 5000 });
      const flag = await suspendedOn(db, people, two);
      await run(db, people.manager2, RESOLVE, [flag, 'confirmed', 'تأكد بعد المراجعة']);
      await run(db, people.manager2, REVERSE, [flag, 'X1', 'مشاهدات غير حقيقية', key('reverse')]);
      await task(db);
      expect([await rewardOf(db, one_), await rewardOf(db, two)]).toMatchObject([{ accrued: 9000, uncovered: 0 }, { accrued: 6000, reversed: 6000, uncovered: 0 }]);
      expect(await budget(db, campaign)).toBe(1000);
      expect(await reconcile(db)).toEqual([]);
    }));
});
