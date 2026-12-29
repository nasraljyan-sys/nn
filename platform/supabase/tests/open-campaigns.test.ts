// What migration 0032 added (decision D16): the open campaigns that anybody may read, the
// cover of a campaign, its views by day, and the corrected check of the ledger.
import { afterAll, describe, expect, it } from 'vitest';
import { closePool, createUser, key, one, rolledBack, type Db } from './helpers';
import { acceptedClip, call, clipper, reading, rewardCampaign, rowsAs, run, staff, submitClip, type Campaign, type Staff } from './reward-scene';
import { actAsAnon, actAsSystem } from './world';

afterAll(closePool);

const fails = (code: string) => expect.objectContaining({ ok: false, code });
const daysAgo = (days: number, hour = 9) => {
  const at = new Date(Date.now() - days * 86_400_000);
  return new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate(), hour));
};

type Open = Record<string, unknown> & { id: string; code: string; budget_remaining_pct: number; cover_file_id: string | null };
/** What a visitor who never signed in reads. */
async function asVisitor(db: Db, code: string | null = null): Promise<Open[]> {
  await actAsAnon(db);
  const { rows } = await db.query('select * from public.open_campaigns($1)', [code]);
  await actAsSystem(db);
  return rows as Open[];
}
const codeOf = async (db: Db, campaign: string) => (await one<{ code: string }>(db, 'select code from public.campaigns where id = $1', [campaign])).code;
const only = (rows: Open[], ...campaigns: Campaign[]) => rows.filter((row) => campaigns.some(({ id }) => id === row.id));

/** A file in the campaign's content, through the three commands. */
async function item(db: Db, by: string, campaign: string, mime = 'image/jpeg', size = 200_000): Promise<{ asset: string; file: string; path: string }> {
  const { path } = await run<{ path: string }>(db, by, 'public.cmd_campaign_prepare_upload($1, $2, $3)', [campaign, mime, size]);
  await db.query(`insert into storage.objects (bucket_id, name, owner_id) values ('campaign-assets', $1, $2)`, [path, by]);
  await db.query(`select public.cmd_file_attest('campaign-assets', $1, $2, $3)`, [path, mime, size]);
  const asset = await run<string>(db, by, `public.cmd_campaign_add_asset($1, $2, 'raw', 'a file')`, [campaign, path]);
  const { file_id: file } = await one<{ file_id: string }>(db, 'select file_id from public.campaign_assets where id = $1', [asset]);
  return { asset, file, path };
}
const COVER = 'public.cmd_campaign_set_cover($1, $2, $3)';
const coverOf = (db: Db, campaign: string) => one<{ cover_file_id: string | null; cover_allowed_by: string | null }>(db, 'select cover_file_id, cover_allowed_by from public.campaigns where id = $1', [campaign]);

describe('the open campaigns, for a visitor', () => {
  it('BR-8.3 shows what the campaign pays and what share is left, and no amount of its budget', () =>
    rolledBack(async (db) => {
      const campaign = await rewardCampaign(db, { budget: 100_000 });
      await db.query(`update public.campaigns set title_en = 'Test campaign', category = 'بودكاست' where id = $1`, [campaign.id]);
      const [row] = only(await asVisitor(db), campaign);
      expect(Object.keys(row!).sort()).toEqual([
        'budget_remaining_pct', 'category', 'code', 'cover_file_id', 'fixed_reward', 'id', 'is_demo', 'min_views', 'min_views_mode',
        'platforms', 'pricing_model', 'rate_per_1000', 'title_ar', 'title_en',
      ]);
      expect(row).toMatchObject({ title_ar: 'حملة اختبار', title_en: 'Test campaign', category: 'بودكاست', pricing_model: 'cpm', budget_remaining_pct: 100, cover_file_id: null, min_views_mode: 'threshold' });
      expect(Number(row!.rate_per_1000)).toBe(1500);
    }));

  it('is only the campaigns that take clips today, and one of them by its code', () =>
    rolledBack(async (db) => {
      const [open, paused, closed, ended, cancelled] = [await rewardCampaign(db), await rewardCampaign(db), await rewardCampaign(db), await rewardCampaign(db), await rewardCampaign(db)];
      await db.query(`update public.campaigns set status = 'paused' where id = $1`, [paused.id]);
      await db.query('update public.campaigns set submissions_closed_at = now() where id = $1', [closed.id]);
      await db.query(`update public.campaigns set ends_at = now() - interval '1 minute' where id = $1`, [ended.id]);
      await db.query(`update public.campaigns set status = 'cancelled' where id = $1`, [cancelled.id]);
      expect(only(await asVisitor(db), open, paused, closed, ended, cancelled).map(({ id }) => id)).toEqual([open.id]);

      const code = await codeOf(db, open.id);
      expect((await asVisitor(db, code.toLowerCase())).map(({ id }) => id)).toEqual([open.id]);
      expect(await asVisitor(db, await codeOf(db, paused.id))).toEqual([]);
      expect(await asVisitor(db, 'CM-none')).toEqual([]);
    }));

  it('says the same share as an approved clipper reads', () =>
    rolledBack(async (db) => {
      const people = await staff(db);
      const campaign = await rewardCampaign(db, { budget: 100_000 });
      const clip = await acceptedClip(db, people, campaign);
      await reading(db, people, clip, 10_000); // 15,000 halalas of 100,000
      const [row] = only(await asVisitor(db), campaign);
      const [mine] = await rowsAs<Open>(db, await clipper(db), 'select * from public.clipper_campaigns where id = $1', [campaign.id]);
      expect(row!.budget_remaining_pct).toBe(85);
      expect(mine!.budget_remaining_pct).toBe(85);
    }));
});

describe('the cover of a campaign', () => {
  const scene = async (db: Db): Promise<{ people: Staff; campaign: Campaign }> => ({ people: await staff(db), campaign: await rewardCampaign(db) });

  it('is a picture of its content, set by the agency with the name of who allowed it', () =>
    rolledBack(async (db) => {
      const { people, campaign } = await scene(db);
      const picture = await item(db, people.manager, campaign.id);
      await run(db, people.manager, COVER, [campaign.id, picture.asset, '  سارة   من فريق المحتوى ']);
      expect(await coverOf(db, campaign.id)).toEqual({ cover_file_id: picture.file, cover_allowed_by: 'سارة من فريق المحتوى' });
      expect(only(await asVisitor(db), campaign)[0]!.cover_file_id).toBe(picture.file);
      const [mine] = await rowsAs<Open>(db, await clipper(db), 'select * from public.clipper_campaigns where id = $1', [campaign.id]);
      expect(mine!.cover_file_id).toBe(picture.file);

      // The server finds its place while it is the cover, and only then.
      const place = () => one<{ at: { path: string; mime: string } | null }>(db, 'select public.campaign_cover($1) as at', [picture.file]).then(({ at }) => at);
      expect(await place()).toEqual({ bucket: 'campaign-assets', path: picture.path, mime: 'image/jpeg' });
      await run(db, people.manager, COVER, [campaign.id, null, null]);
      expect(await coverOf(db, campaign.id)).toEqual({ cover_file_id: null, cover_allowed_by: null });
      expect(await place()).toBeNull();
      const { rows } = await db.query(`select action, actor_id from public.audit_log where entity_id = $1 and action like 'campaign.cover%' order by id`, [campaign.id]);
      expect(rows).toEqual([{ action: 'campaign.cover_set', actor_id: people.manager }, { action: 'campaign.cover_removed', actor_id: people.manager }]);
    }));

  it('is refused without a name, for another kind of file, for a large one, and for another campaign’s picture', () =>
    rolledBack(async (db) => {
      const { people, campaign } = await scene(db);
      const other = await rewardCampaign(db);
      const set = (asset: string | null, name: string | null = 'سارة', by = people.manager) => call(db, by, COVER, [campaign.id, asset, name]);
      const picture = await item(db, people.manager, campaign.id);
      expect(await set(picture.asset, '   ')).toEqual(fails('VALIDATION_FAILED'));
      expect(await set(picture.asset, null)).toEqual(fails('VALIDATION_FAILED'));
      expect(await set((await item(db, people.manager, campaign.id, 'application/pdf')).asset)).toEqual(fails('FILE_TYPE_NOT_ALLOWED'));
      expect(await set((await item(db, people.manager, campaign.id, 'image/png', 5 * 1024 * 1024)).asset)).toEqual(fails('COVER_TOO_LARGE'));
      expect(await set((await item(db, people.manager, other.id)).asset)).toEqual(fails('NOT_FOUND'));
      // Nobody but a campaign manager and the owner, and not from outside either.
      expect(await set(picture.asset, 'سارة', people.reviewer)).toEqual(fails('FORBIDDEN'));
      expect(await set(picture.asset, 'سارة', campaign.owner)).toEqual(fails('FORBIDDEN'));
      expect(await set(picture.asset, 'سارة', other.owner)).toEqual(fails('NOT_FOUND'));
      expect(await set(picture.asset, 'سارة', await clipper(db))).toEqual(fails('NOT_FOUND'));
      expect(await coverOf(db, campaign.id)).toEqual({ cover_file_id: null, cover_allowed_by: null });

      // Once the campaign is over it takes no new cover, and the one it has may still go.
      await run(db, people.manager, COVER, [campaign.id, picture.asset, 'سارة']);
      await db.query(`update public.campaigns set status = 'completed', completed_at = now() where id = $1`, [campaign.id]);
      expect(await set(picture.asset, 'هند')).toEqual(fails('INVALID_STATE'));
      expect(await set(null)).toMatchObject({ ok: true });
    }));

  it('goes with the picture when that leaves the content', () =>
    rolledBack(async (db) => {
      const { people, campaign } = await scene(db);
      const [first, second] = [await item(db, people.manager, campaign.id), await item(db, people.manager, campaign.id)];
      await run(db, people.manager, COVER, [campaign.id, first.asset, 'سارة']);
      await run(db, people.manager, 'public.cmd_campaign_remove_asset($1)', [second.asset]);
      expect((await coverOf(db, campaign.id)).cover_file_id).toBe(first.file);
      await run(db, people.manager, 'public.cmd_campaign_remove_asset($1)', [first.asset]);
      expect(await coverOf(db, campaign.id)).toEqual({ cover_file_id: null, cover_allowed_by: null });
    }));
});

describe('a campaign’s views by day', () => {
  type Day = { day: string; platform: string; views: number };
  const DAYS = 'public.campaign_views_by_day($1)';

  it('BR-4.4 adds what each reading has above the ones before it, and comes to the report’s total', () =>
    rolledBack(async (db) => {
      const people = await staff(db);
      const campaign = await rewardCampaign(db, { budget: 10_000_000 });
      const [a, b] = [await submitClip(db, campaign, undefined, 12), await submitClip(db, campaign, undefined, 12)];
      for (const clip of [a, b]) await run(db, people.reviewer, `public.cmd_clip_review($1, 'approve')`, [clip]);
      await reading(db, people, a, 1_000, daysAgo(6));
      await reading(db, people, a, 4_000, daysAgo(4));
      await reading(db, people, b, 2_500, daysAgo(4, 22)); // 22:00 UTC is already the next day in Riyadh
      const waiting = await submitClip(db, campaign, undefined, 12);
      expect(waiting).toBeTruthy(); // a clip nobody accepted adds nothing

      const riyadh = (at: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(at);
      const days = await run<Day[]>(db, people.finance, DAYS, [campaign.id]);
      expect(days).toEqual([
        { day: riyadh(daysAgo(6)), platform: 'tiktok', views: 1_000 },
        { day: riyadh(daysAgo(4)), platform: 'tiktok', views: 3_000 },
        { day: riyadh(daysAgo(4, 22)), platform: 'tiktok', views: 2_500 },
      ]);
      const report = await run<{ views: { views: number } }>(db, people.finance, 'public.campaign_report($1)', [campaign.id]);
      expect(days.reduce((sum, { views }) => sum + views, 0)).toBe(report.views.views);
    }));

  it('is for those who read the campaign’s report, and for nobody else', () =>
    rolledBack(async (db) => {
      const people = await staff(db);
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      await reading(db, people, clip, 2_000);
      const other = await rewardCampaign(db);
      const clipperId = (await one<{ clipper_id: string }>(db, 'select clipper_id from public.clips where id = $1', [clip])).clipper_id;
      const asked = async (who: string) => [await run(db, who, DAYS, [campaign.id]), await run(db, who, 'public.campaign_report($1)', [campaign.id])].map((answer) => answer !== null);
      expect(await asked(people.manager)).toEqual([true, true]);
      expect(await asked(people.finance)).toEqual([true, true]);
      expect(await asked(campaign.owner)).toEqual([true, true]);
      expect(await asked(people.reviewer)).toEqual([false, false]);
      expect(await asked(other.owner)).toEqual([false, false]);
      expect(await asked(clipperId)).toEqual([false, false]);
      expect(await asked(await createUser(db, 'nobody'))).toEqual([false, false]);
    }));
});

describe('BR-6.16 · the check of the ledger', () => {
  const problems = async (db: Db, campaign: string) => (await db.query('select problem, expected::int, actual::int from internal.ledger_checks() where ref = $1', [campaign])).rows;

  it('finds nothing wrong with a funded campaign that was cancelled before it ran, whatever came back with it', () =>
    rolledBack(async (db) => {
      const people = await staff(db);
      await db.query(`update public.settings set value = '"full"' where key = 'vat_base'`);
      const { id, org } = await rewardCampaign(db);
      // The same campaign as it stood before it ran: approved, with a fee, and paid for in full.
      const { id: campaign } = await one<{ id: string }>(
        db,
        `insert into public.campaigns (org_id, title_ar, platforms, status, pricing_model, rate_per_1000, rewards_budget, fee_amount, starts_at, ends_at, current_terms_version)
         select org_id, 'حملة لم تبدأ', platforms, 'approved', pricing_model, rate_per_1000, 200000, 30000, now() - interval '1 hour', now() + interval '20 days', 1 from public.campaigns where id = $1 returning id`,
        [id],
      );
      const due = (await run<{ due: { total: number } }>(db, people.finance, 'public.campaign_funding($1)', [campaign])).due.total;
      expect(due).toBe(264_500); // 200,000 + 30,000 + 15% of both
      await run(db, people.finance, `public.cmd_funding_record($1, $2, 'simulated', 'SIM-1', $3)`, [campaign, due, key('fund')]);
      await run(db, people.finance, 'public.cmd_funding_confirm($1)', [campaign]);
      expect(await problems(db, campaign)).toEqual([]);

      await run(db, people.manager, 'public.cmd_campaign_cancel($1, $2)', [campaign, 'أُجّل الإطلاق']);
      const { back } = await one<{ back: number }>(db, `select internal.ledger_balance_of('client_refundable', $1)::int as back`, [org]);
      expect(back).toBe(264_500);
      expect(await problems(db, campaign)).toEqual([]);
    }));

  it('still finds money that left a campaign’s budget for no clip', () =>
    rolledBack(async (db) => {
      const people = await staff(db);
      const campaign = await rewardCampaign(db, { budget: 100_000 });
      const clip = await acceptedClip(db, people, campaign);
      await reading(db, people, clip, 10_000);
      expect(await problems(db, campaign.id)).toEqual([]);
      // An accrual that names no clip: the ledger balances, and only this check can see it.
      await db.query(
        `select internal.ledger_transfer('reward_accrued', $1, internal.ledger_account('campaign_budget', null, $2), internal.ledger_account('agency_fees'), 700, true, null, $2)`,
        [key('stray'), campaign.id],
      );
      expect(await problems(db, campaign.id)).toEqual([{ problem: 'SPENT_MISMATCH', expected: 15_000, actual: 15_700 }]);
    }));
});
