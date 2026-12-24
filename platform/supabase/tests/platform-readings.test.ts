// Readings taken from a platform (migration 0029): off by default, counted without a person
// only when nothing about the clip waits for one (BR-4.3), and never in the way of a reading by hand.
import { afterAll, describe, expect, it } from 'vitest';
import type { Db } from './helpers';
import { closePool, one, reconcile, rolledBack } from './helpers';
import { acceptedClip, APPROVE, reading, rewardCampaign, rewardOf, RESOLVE, rowsAs, run, staff, submitClip, suspendedOn, type Staff } from './reward-scene';

afterAll(closePool);

const within = (fn: (db: Db, people: Staff) => Promise<void>) => rolledBack(async (db) => fn(db, await staff(db)));
const on = (db: Db) => db.query(`update public.settings set value = '{"tiktok": true, "every_hours": 24}' where key = 'platform_sync'`);
/** Every clip whose turn it is. Other test files leave clips too, more than one claim takes. */
async function claim(db: Db): Promise<string[]> {
  const taken: string[] = [];
  for (;;) {
    const { rows } = await db.query<{ clip_id: string }>(`select clip_id from public.cmd_platform_reads_claim('tiktok', 50)`);
    if (rows.length === 0) return taken;
    taken.push(...rows.map((row) => row.clip_id));
  }
}
const answered = async (db: Db, clip: string, views: number | null, { owner = null, problem = null }: { owner?: boolean | null; problem?: string | null } = {}) =>
  (await one<{ said: string }>(db, 'select public.cmd_platform_read_done($1, $2, $3, $4) as said', [clip, views, owner, problem])).said;
const flags = async (db: Db, clip: string) =>
  (await db.query<{ signal: string }>(`select signal from public.fraud_flags where clip_id = $1 and status = 'open' order by signal`, [clip])).rows.map((row) => row.signal);
const again = (db: Db) => db.query(`update public.platform_reads set next_at = now()`);

describe('readings from a platform', () => {
  it('does nothing while the platform is off, which is how it starts', () =>
    within(async (db, people) => {
      const clip = await acceptedClip(db, people, await rewardCampaign(db));
      expect(await claim(db)).toEqual([]);
      expect(await answered(db, clip, 5000)).toBe('off');
      expect(await one(db, 'select count(*)::int as n from public.view_snapshots where clip_id = $1', [clip])).toEqual({ n: 0 });
    }));

  it('BR-4.3 counts a reading at once, pays for it like one by hand, and comes back a day later', () =>
    within(async (db, people) => {
      await on(db);
      const clip = await acceptedClip(db, people, await rewardCampaign(db));
      expect(await claim(db)).toContain(clip);
      expect(await claim(db)).not.toContain(clip); // taken
      expect(await answered(db, clip, 5000, { owner: true })).toBe('approved');
      expect(await one(db, 'select views::int, source::text, status::text, counted, recorded_by, approved_by from public.view_snapshots where clip_id = $1', [clip])).toEqual({
        views: 5000, source: 'api', status: 'approved', counted: true, recorded_by: null, approved_by: null,
      });
      expect(await rewardOf(db, clip)).toMatchObject({ accrued: 7500 });
      expect(await reconcile(db)).toEqual([]);
      expect(await one(db, `select next_at > now() + interval '23 hours' as later, attempts from public.platform_reads where clip_id = $1`, [clip])).toEqual({ later: true, attempts: 0 });
    }));

  it('leaves the reading to a reviewer when the clip is flagged, suspended or on another account', () =>
    within(async (db, people) => {
      await on(db);
      const campaign = await rewardCampaign(db);
      const elsewhere = await acceptedClip(db, people, campaign);
      expect(await answered(db, elsewhere, 5000, { owner: false })).toBe('waiting');
      expect(await flags(db, elsewhere)).toEqual(['wrong_account']);
      expect(await rewardOf(db, elsewhere)).toMatchObject({ accrued: 0 });
      const { id } = await one<{ id: string }>(db, `select id from public.view_snapshots where clip_id = $1`, [elsewhere]);
      await run(db, people.reviewer, APPROVE, [id]); // nobody entered it, so one reviewer is enough
      expect(await rewardOf(db, elsewhere)).toMatchObject({ accrued: 7500 });

      const stopped = await acceptedClip(db, people, campaign);
      await suspendedOn(db, people, stopped);
      expect(await claim(db)).not.toContain(stopped);
      expect(await answered(db, stopped, 9000)).toBe('waiting');
    }));

  it('asks about the same thing once: what a manager cleared is not flagged again at the next reading', () =>
    within(async (db, people) => {
      await on(db);
      const clip = await acceptedClip(db, people, await rewardCampaign(db));
      await reading(db, people, clip, 5000);
      expect(await answered(db, clip, 4000, { owner: false })).toBe('waiting');
      expect(await flags(db, clip)).toEqual(['views_dropped', 'wrong_account']);
      const open = await db.query<{ id: string }>(`select id from public.fraud_flags where clip_id = $1`, [clip]);
      for (const { id } of open.rows) await run(db, people.manager, RESOLVE, [id, 'cleared', 'تحققنا منه']);
      expect(await answered(db, clip, 4100, { owner: false })).toBe('approved');
      expect(await flags(db, clip)).toEqual([]);
      expect(await rewardOf(db, clip)).toMatchObject({ accrued: 7500 }); // BR-4.4: never lowered by a reading
      expect(await answered(db, clip, 3000)).toBe('waiting');
      expect(await flags(db, clip)).toEqual(['views_dropped']);
    }));

  it('BR-3.10 falls back to the hand when the platform fails, waits longer each time, and flags a clip that disappeared once', () =>
    within(async (db, people) => {
      await on(db);
      const clip = await acceptedClip(db, people, await rewardCampaign(db));
      const hours = () => one(db, `select attempts, last_error, round(extract(epoch from next_at - now()) / 3600)::int as hours from public.platform_reads where clip_id = $1`, [clip]);
      expect(await answered(db, clip, null, { problem: 'anything else' })).toBe('failed');
      expect(await hours()).toEqual({ attempts: 1, last_error: 'unavailable', hours: 1 });
      expect(await answered(db, clip, null, { problem: 'not_found' })).toBe('failed');
      expect(await hours()).toEqual({ attempts: 2, last_error: 'not_found', hours: 2 });
      expect(await flags(db, clip)).toEqual(['clip_removed']);
      expect((await rowsAs(db, people.reviewer, 'select clip_id from public.clips_due_reading()')).map((row) => row.clip_id)).toContain(clip);
      const { id } = await one<{ id: string }>(db, 'select id from public.fraud_flags where clip_id = $1', [clip]);
      await run(db, people.manager, RESOLVE, [id, 'cleared', 'المقطع ظاهر']);
      await answered(db, clip, null, { problem: 'not_found' });
      expect(await flags(db, clip)).toEqual([]);
      await reading(db, people, clip, 5000);
      expect(await rewardOf(db, clip)).toMatchObject({ accrued: 7500 });
      for (const views of [null, -1, 2_000_000_000_000]) expect(await answered(db, clip, views)).toBe('failed');
    }));

  it('reads only clips whose views still count, and tells the reviewers how it goes', () =>
    within(async (db, people) => {
      await on(db);
      const campaign = await rewardCampaign(db);
      const clip = await acceptedClip(db, people, campaign);
      const old = await submitClip(db, campaign, undefined, 45); // the window is 30 days
      const demo = await acceptedClip(db, people, campaign);
      await db.query('update public.clips set is_demo = true where id = $1', [demo]);
      const taken = await claim(db);
      expect(taken).toContain(clip);
      expect(taken).not.toContain(old);
      expect(taken).not.toContain(demo);
      await answered(db, clip, null, { problem: 'unavailable' });
      const status = async (who: string) => (await rowsAs(db, who, 'select platform::text, automatic, failing from public.platform_sync_status()')) as { platform: string }[];
      expect((await status(people.reviewer)).find((row) => row.platform === 'tiktok')).toEqual({ platform: 'tiktok', automatic: true, failing: 1 });
      expect(await status(people.finance)).toEqual([]);
      expect(await status(campaign.owner)).toEqual([]);
      await again(db);
      await db.query('update public.campaigns set settled_at = now() where id = $1', [campaign.id]);
      expect(await claim(db)).not.toContain(clip);
    }));
});
