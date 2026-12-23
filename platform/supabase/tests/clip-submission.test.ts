// Clips, first half (migration 0018): the address of a clip, submission (BUSINESS-RULES §3.1–3.4),
// the states of a clip on the table itself, and social accounts. Every command is called as a
// signed-in person, the way the application calls it; test names carry the rule they prove.
// The review of a clip is tested with the next migration.
import { afterAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { closePool, committed, getPool, one, rolledBack } from './helpers';
import { actAs, actAsAnon, actAsSystem, buildWorld, type SessionOptions, type World } from './world';
import { clipLinkHandles, clipLinks, type ClipLink, type ClipLinkAccepted, type ClipLinkPlatform } from './clip-links';

type Db = pg.PoolClient;
type Who = keyof World['users'] | null;
type Outcome<T> = { ok: true; value: T } | { ok: false; code: string; detail?: string };

const AGENCY_STAFF = ['owner', 'manager', 'reviewer', 'finance', 'community'];
const PLATFORMS: ClipLinkPlatform[] = ['tiktok', 'instagram', 'youtube', 'snapchat', 'x'];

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
const ADD = `public.cmd_social_account_add($1::public.platform_t, $2, 'consent-v1')`;
const ASK = 'public.cmd_social_account_request_check($1)';
const VERIFY = 'public.cmd_social_account_verify($1, $2, $3)';
const REMOVE = 'public.cmd_social_account_remove($1)';
const MINE = 'select * from public.my_social_accounts()';
const QUEUE = 'select * from public.social_accounts_queue()';

type Submitted = { clip_id: string; platform: string; url: string };
type Added = { account_id: string; verification_code: string };
type Mine = { account_id: string; platform: string; handle: string; profile_url: string; state: string; verification_code: string | null; check_note: string | null; in_use: boolean };

/** An account added, asked for and verified through the three commands. */
async function verified(db: Db, world: World, who: keyof World['users'], platform: ClipLinkPlatform, handle: string): Promise<string> {
  const { account_id: account } = await run<Added>(db, world, who, ADD, [platform, handle]);
  await run(db, world, who, ASK, [account]);
  await run(db, world, 'reviewer', VERIFY, [account, true, null]);
  return account;
}

const setLimit = (db: Db, bucket: string, max: number) =>
  db.query(`update public.settings set value = jsonb_set(value, $1::text[], $2::jsonb) where key = 'rate_limits'`, [`{${bucket},max}`, String(max)]);
const takeAll = (db: Db, campaign: string) =>
  db.query(`update public.campaigns set platforms = '{tiktok,instagram,youtube,snapchat,x}' where id = $1`, [campaign]);

/**
 * Campaign A takes the five platforms, and clipperX (who is in it) holds a verified account on
 * each, with the handles the link list names. The hourly limit is out of the way.
 */
async function stage(db: Db, world: World): Promise<Record<ClipLinkPlatform, string>> {
  await takeAll(db, world.campaigns.A);
  await setLimit(db, 'clip_submit', 100_000);
  const accounts = {} as Record<ClipLinkPlatform, string>;
  for (const platform of PLATFORMS) accounts[platform] = await verified(db, world, 'clipperX', platform, clipLinkHandles[platform]);
  return accounts;
}

const accepted = (row: ClipLink): row is ClipLink & { input: string; expect: ClipLinkAccepted } => 'key' in row.expect;
/** A TikTok clip of clipperX's verified account that nobody submitted yet. */
const tiktokLink = (n: number) => `https://www.tiktok.com/@rayan.clips/video/73012345678${String(90_000_000 + n)}`;
const youtubeId = () => randomUUID().replace(/-/g, '').slice(0, 10) + 'A';
const clipRow = <T>(db: Db, clip: string) => one<T>(db, 'select * from public.clips where id = $1', [clip]);

// ─────────────────────────────────────────────────────────────────────────────
describe('BR-3.2 · the address of a clip', () => {
  it('BR-3.2 reads every address of the link list as its clip, or refuses it with its reason', async () => {
    await rolledBack(async (db) => {
      const clips = new Map<string, string>();
      for (const row of clipLinks) {
        const read = await one<{ platform: string | null; video_id: string | null; handle: string | null; problem: string | null }>(
          db, 'select platform::text, video_id, handle, problem from internal.parse_clip_url($1)', [row.input]);
        if (accepted(row)) {
          expect(read, row.id).toEqual({ platform: row.expect.platform, video_id: row.expect.videoId, handle: row.expect.handle, problem: null });
          // The same key is the same clip; another key is another clip.
          const key = `${read.platform}/${read.video_id}`;
          expect(clips.get(row.expect.key) ?? key, row.id).toBe(key);
          clips.set(row.expect.key, key);
        } else {
          expect(read, row.id).toEqual({ platform: null, video_id: null, handle: null, problem: (row.expect as { problem: string }).problem });
        }
      }
      expect(new Set(clips.values()).size).toBe(clips.size);
      expect(clips.size).toBe(25);   // ten clips in many forms, and one for every other character that can end a YouTube id
    });
  });

  it('BR-3.2 never reaches a table, the clock or the network to read an address', async () => {
    await rolledBack(async (db) => {
      const fn = await one<{ volatility: string; body: string }>(db,
        `select p.provolatile::text as volatility, p.prosrc as body from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'internal' and p.proname = 'parse_clip_url'`);
      expect(fn.volatility).toBe('i');
      expect(fn.body).not.toMatch(/\bfrom\s+(public|auth|storage|net|extensions)\.|http_|dblink|now\(\)|clock_timestamp/i);
    });
  });

  it('BR-3.2 stores one address per clip, built from the id and the verified handle only', async () => {
    await rolledBack(async (db) => {
      const url = async (platform: string, id: string, handle: string) =>
        (await one<{ url: string }>(db, 'select internal.clip_canonical_url($1::public.platform_t, $2, $3) as url', [platform, id, handle])).url;
      expect(await url('tiktok', '7301234567890123456', 'Rayan.Clips')).toBe('https://www.tiktok.com/@Rayan.Clips/video/7301234567890123456');
      expect(await url('instagram', 'C1aBcDeFgHi', 'x')).toBe('https://www.instagram.com/reel/C1aBcDeFgHi/');
      expect(await url('youtube', 'Zx9-Kq_7TbA', 'x')).toBe('https://www.youtube.com/watch?v=Zx9-Kq_7TbA');
      expect(await url('snapchat', 'W7_EDlXWTBiXAEEniNoMPwAAYabcdefgh', 'x')).toBe('https://www.snapchat.com/spotlight/W7_EDlXWTBiXAEEniNoMPwAAYabcdefgh');
      expect(await url('x', '1735939200123456789', 'rayan_clips')).toBe('https://x.com/rayan_clips/status/1735939200123456789');
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('BR-3.1 · submitting a clip', () => {
  it('BR-3.1 an approved clipper in the campaign submits from a verified account: the clip waits for review, counted and recorded', async () => {
    await inWorld(async (db, world) => {
      const account = await verified(db, world, 'clipperX', 'tiktok', 'rayan.clips');
      const pasted = 'https://m.tiktok.com/@Rayan.Clips/video/7301234567890123456?is_from_webapp=1&sender_device=pc#x';
      const result = await run<Submitted>(db, world, 'clipperX', SUBMIT, [world.campaigns.A, account, pasted]);
      // BR-3.2: the stored address is the clean one — nothing of what was pasted is kept.
      expect(result).toEqual({ clip_id: expect.any(String), platform: 'tiktok', url: 'https://www.tiktok.com/@rayan.clips/video/7301234567890123456' });

      const row = await clipRow<Record<string, unknown>>(db, result.clip_id);
      expect(row).toMatchObject({
        campaign_id: world.campaigns.A, clipper_id: world.users.clipperX, social_account_id: account, platform: 'tiktok',
        platform_video_id: '7301234567890123456', url: result.url, terms_version: 1, status: 'submitted',
        decided_at: null, fix_deadline: null, resubmitted_at: null, resubmission_count: 0, link_named_account: true, is_demo: false,
      });
      // The world already holds one clip of clipperX in this campaign.
      expect(await one(db, 'select clips_submitted, clips_approved from public.campaign_stats where campaign_id = $1', [world.campaigns.A]))
        .toEqual({ clips_submitted: 2, clips_approved: 0 });
      const audit = await one<{ actor_id: string; actor_role: string; after: unknown }>(db,
        `select actor_id, actor_role, after from public.audit_log where action = 'clip.submitted' and entity = 'clips' and entity_id = $1`, [result.clip_id]);
      expect(audit).toEqual({ actor_id: world.users.clipperX, actor_role: 'clipper', after: { campaign_id: world.campaigns.A, platform: 'tiktok', terms_version: 1 } });
      // The clipper reads their clip; the other clipper does not.
      expect(await readAs(db, world, 'clipperX', 'select id from public.clips where id = $1', [result.clip_id])).toHaveLength(1);
      expect(await readAs(db, world, 'clipperY', 'select id from public.clips where id = $1', [result.clip_id])).toEqual([]);
    });
  });

  it('BR-3.2 the command takes the pasted address and nothing that could stand in for an id', async () => {
    await rolledBack(async (db) => {
      const { rows } = await db.query(
        `select pg_get_function_identity_arguments(p.oid) as args from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public' and p.proname = 'cmd_clip_submit'`);
      expect(rows).toEqual([{ args: 'p_campaign uuid, p_social_account uuid, p_url text' }]);
    });
  });

  it('BR-3.1 / BR-8.4 is refused for an applicant, a suspended and a banned clipper, and for anyone who is not a clipper', async () => {
    await inWorld(async (db, world) => {
      const account = await verified(db, world, 'clipperX', 'tiktok', 'rayan.clips');
      const submit = (who: Who) => call(db, world, who, SUBMIT, [world.campaigns.A, account, tiktokLink(1)]);
      expect(await submit('applicantZ')).toEqual(fails('CLIPPER_NOT_APPROVED'));
      for (const who of ['reviewer', 'manager', 'owner', 'ownerA', 'memberA'] as const) expect(await submit(who), who).toEqual(fails('NOT_FOUND'));
      expect(await submit('outsider')).toEqual(fails('UNAUTHENTICATED'));
      expect(await submit('suspendedA')).toEqual(fails('UNAUTHENTICATED'));
      expect(await submit(null)).toEqual(fails(NOBODY));

      await run(db, world, 'manager', `public.cmd_clipper_suspend($1, 'under review')`, [world.users.clipperX]);
      expect(await submit('clipperX')).toEqual(fails('CLIPPER_NOT_APPROVED'));
      await db.query(`update public.clipper_profiles set status = 'banned' where user_id = $1`, [world.users.clipperX]);
      expect(await submit('clipperX')).toEqual(fails('CLIPPER_NOT_APPROVED'));
      await db.query(`update public.clipper_profiles set status = 'approved' where user_id = $1`, [world.users.clipperX]);
      expect(await submit('clipperX')).toEqual(OK);
    });
  });

  it('BR-3.1 is refused for a clipper who never joined, left or was removed; a campaign they cannot see does not exist', async () => {
    await inWorld(async (db, world) => {
      const mine = await verified(db, world, 'clipperY', 'tiktok', 'yara.clips');
      const link = 'https://www.tiktok.com/@yara.clips/video/7301234567890000001';
      const submit = (campaign: string) => call(db, world, 'clipperY', SUBMIT, [campaign, mine, link]);
      expect(await submit(world.campaigns.A)).toEqual(fails('NOT_JOINED'));   // open, and not joined
      expect(await submit(world.campaigns.draftA)).toEqual(fails('NOT_FOUND'));
      expect(await submit(randomUUID())).toEqual(fails('NOT_FOUND'));

      await run(db, world, 'clipperY', 'public.cmd_campaign_join($1, 1)', [world.campaigns.A]);
      await run(db, world, 'clipperY', 'public.cmd_campaign_leave($1)', [world.campaigns.A]);
      expect(await submit(world.campaigns.A)).toEqual(fails('NOT_JOINED'));
      await run(db, world, 'clipperY', 'public.cmd_campaign_join($1, 1)', [world.campaigns.A]);
      await run(db, world, 'manager', `public.cmd_campaign_remove_participant($1, $2, 'broke the rules')`, [world.campaigns.A, world.users.clipperY]);
      expect(await submit(world.campaigns.A)).toEqual(fails('NOT_JOINED'));

      // Campaign B is paused: its own clipper is told so; a clipper who was never in it is told nothing.
      expect(await submit(world.campaigns.B)).toMatchObject({ code: 'SUBMISSIONS_CLOSED', detail: 'paused' });
      const theirs = await verified(db, world, 'clipperX', 'tiktok', 'rayan.clips');
      expect(await call(db, world, 'clipperX', SUBMIT, [world.campaigns.B, theirs, tiktokLink(1)])).toEqual(fails('NOT_FOUND'));
    });
  });

  it('BR-3.1 is refused for an account that is not verified, not the caller\'s, or of another platform', async () => {
    await inWorld(async (db, world) => {
      await takeAll(db, world.campaigns.A);
      const submit = (account: string, link = tiktokLink(1)) => call(db, world, 'clipperX', SUBMIT, [world.campaigns.A, account, link]);
      const { account_id: fresh } = await run<Added>(db, world, 'clipperX', ADD, ['tiktok', 'rayan.clips']);
      expect(await submit(fresh)).toEqual(fails('ACCOUNT_NOT_VERIFIED'));   // unverified
      await run(db, world, 'clipperX', ASK, [fresh]);
      expect(await submit(fresh)).toEqual(fails('ACCOUNT_NOT_VERIFIED'));   // waiting
      await run(db, world, 'reviewer', VERIFY, [fresh, false, 'the code is not in the bio']);
      expect(await submit(fresh)).toEqual(fails('ACCOUNT_NOT_VERIFIED'));   // refused

      const theirs = await verified(db, world, 'clipperY', 'tiktok', 'yara.clips');
      expect(await submit(theirs)).toEqual(fails('NOT_FOUND'));
      expect(await submit(randomUUID())).toEqual(fails('NOT_FOUND'));

      const youtube = await verified(db, world, 'clipperX', 'youtube', 'rayanclips');
      expect(await submit(youtube)).toMatchObject({ code: 'ACCOUNT_MISMATCH', detail: 'platform' });
      expect(await submit(youtube, 'https://youtu.be/Zx9-Kq_7TbA')).toEqual(OK);
    });
  });

  it('BR-3.1 is refused for a platform the campaign does not take', async () => {
    await inWorld(async (db, world) => {
      const youtube = await verified(db, world, 'clipperX', 'youtube', 'rayanclips');
      const submit = () => call(db, world, 'clipperX', SUBMIT, [world.campaigns.A, youtube, 'https://www.youtube.com/shorts/Zx9-Kq_7TbA']);
      expect(await submit()).toEqual(fails('PLATFORM_NOT_IN_CAMPAIGN'));   // campaign A takes TikTok only
      await db.query(`update public.campaigns set platforms = '{tiktok,youtube}' where id = $1`, [world.campaigns.A]);
      expect(await submit()).toEqual(OK);
    });
  });

  it('BR-3.1 / BR-2.5 / BR-2.7 / BR-2.10 / BR-2.13 is refused while paused, before the start, after the end, once completed or cancelled, and when submissions are closed', async () => {
    await inWorld(async (db, world) => {
      const account = await verified(db, world, 'clipperX', 'tiktok', 'rayan.clips');
      const campaign = world.campaigns.A;
      let n = 0;
      const submit = () => call(db, world, 'clipperX', SUBMIT, [campaign, account, tiktokLink(++n)]);
      const closed = (detail: string) => expect.objectContaining({ ok: false, code: 'SUBMISSIONS_CLOSED', detail });

      await run(db, world, 'manager', `public.cmd_campaign_pause($1, 'a question from the client')`, [campaign]);
      expect(await submit()).toEqual(closed('paused'));
      await run(db, world, 'manager', 'public.cmd_campaign_resume($1)', [campaign]);
      expect(await submit()).toEqual(OK);   // BR-2.6: open again

      await db.query(`update public.campaigns set starts_at = now() + interval '1 hour' where id = $1`, [campaign]);
      expect(await submit()).toEqual(closed('ended'));
      await db.query(`update public.campaigns set starts_at = now() - interval '2 days', ends_at = now() - interval '1 minute' where id = $1`, [campaign]);
      expect(await submit()).toEqual(closed('ended'));
      await db.query(`update public.campaigns set ends_at = now() + interval '5 days', submissions_closed_at = now() where id = $1`, [campaign]);
      expect(await submit()).toEqual(closed('closed'));   // BR-2.13: the campaign stays active
      await db.query(`update public.campaigns set submissions_closed_at = null where id = $1`, [campaign]);
      expect(await submit()).toEqual(OK);

      await db.query('savepoint before_end');
      await run(db, world, 'manager', 'public.cmd_campaign_complete($1)', [campaign]);
      expect(await submit()).toEqual(closed('ended'));
      await db.query('rollback to savepoint before_end');
      await run(db, world, 'owner', `public.cmd_campaign_cancel($1, 'the client withdrew')`, [campaign]);
      expect(await submit()).toEqual(closed('ended'));
    });
  });

  it('BR-3.1 refuses in one fixed order: the campaign, the instructions, the account, the address, the platform, the handle, the limit, the duplicate', async () => {
    await inWorld(async (db, world) => {
      const campaign = world.campaigns.A;
      const tiktok = await verified(db, world, 'clipperX', 'tiktok', 'rayan.clips');
      const youtube = await verified(db, world, 'clipperX', 'youtube', 'rayanclips');
      const unverified = (await one<{ id: string }>(db, `select id from public.social_accounts where clipper_id = $1 and handle = 'handle_X'`, [world.users.clipperX])).id;
      const taken = tiktokLink(7);
      await run(db, world, 'clipperX', SUBMIT, [campaign, tiktok, taken]);
      const submit = (account: string, link: string | null, who: Who = 'clipperX') => call(db, world, who, SUBMIT, [campaign, account, link]);

      // Everything is wrong at once; each refusal appears only when the ones before it are gone.
      await run(db, world, 'manager', `public.cmd_campaign_publish_terms($1, $2, null, '{}'::jsonb, 'a clearer rule about hashtags', null)`,
        [campaign, 'Use the attached episodes only, and add the hashtag.']);
      await run(db, world, 'manager', `public.cmd_campaign_pause($1, 'a question from the client')`, [campaign]);
      await db.query(`update public.campaigns set ends_at = now() - interval '1 minute', submissions_closed_at = now() where id = $1`, [campaign]);
      await setLimit(db, 'clip_submit', 0);
      expect(await submit(randomUUID(), 'nonsense', 'clipperY')).toEqual(fails('NOT_FOUND'));   // paused, and never theirs
      expect(await submit(randomUUID(), 'nonsense')).toMatchObject({ code: 'SUBMISSIONS_CLOSED', detail: 'paused' });
      await db.query(`update public.campaigns set status = 'active' where id = $1`, [campaign]);
      expect(await submit(randomUUID(), 'nonsense', 'clipperY')).toEqual(fails('NOT_JOINED'));
      expect(await submit(randomUUID(), 'nonsense')).toMatchObject({ code: 'SUBMISSIONS_CLOSED', detail: 'ended' });
      await db.query(`update public.campaigns set ends_at = now() + interval '5 days' where id = $1`, [campaign]);
      expect(await submit(randomUUID(), 'nonsense')).toMatchObject({ code: 'SUBMISSIONS_CLOSED', detail: 'closed' });
      await db.query(`update public.campaigns set submissions_closed_at = null where id = $1`, [campaign]);
      expect(await submit(randomUUID(), 'nonsense')).toEqual(fails('TERMS_OUTDATED'));
      await run(db, world, 'clipperX', 'public.cmd_campaign_join($1, 2)', [campaign]);
      expect(await submit(randomUUID(), 'nonsense')).toEqual(fails('NOT_FOUND'));
      expect(await submit(unverified, 'nonsense')).toEqual(fails('ACCOUNT_NOT_VERIFIED'));
      expect(await submit(youtube, 'nonsense')).toEqual(fails('CLIP_LINK_UNSUPPORTED'));
      expect(await submit(youtube, null)).toEqual(fails('CLIP_LINK_INVALID'));
      expect(await submit(youtube, 'https://youtu.be/Zx9-Kq_7TbA')).toEqual(fails('PLATFORM_NOT_IN_CAMPAIGN'));
      expect(await submit(youtube, taken)).toMatchObject({ code: 'ACCOUNT_MISMATCH', detail: 'platform' });
      expect(await submit(tiktok, taken.replace('rayan.clips', 'someone.else'))).toMatchObject({ code: 'ACCOUNT_MISMATCH', detail: 'handle' });
      expect(await submit(tiktok, taken)).toMatchObject({ code: 'RATE_LIMITED', detail: expect.stringMatching(/^\d+$/) });
      await setLimit(db, 'clip_submit', 30);
      expect(await submit(tiktok, taken)).toMatchObject({ code: 'CLIP_DUPLICATE', detail: 'own' });
      expect(await submit(tiktok, tiktokLink(8))).toEqual(OK);
    });
  });

  it('BR-3.2 takes one clip per key of the link list, and refuses every other address with its code', async () => {
    await inWorld(async (db, world) => {
      const accounts = await stage(db, world);
      const firstOf = new Map<string, ClipLink & { input: string; expect: ClipLinkAccepted }>();
      for (const row of clipLinks) if (accepted(row) && !firstOf.has(row.expect.key)) firstOf.set(row.expect.key, row);
      // Ten different clips: the pairs that differ in one character or one letter's case do not collide.
      for (const row of firstOf.values()) {
        const result = await call<Submitted>(db, world, 'clipperX', SUBMIT, [world.campaigns.A, accounts[row.expect.platform], row.input]);
        expect(result, row.id).toMatchObject({ ok: true, value: { platform: row.expect.platform } });
        const stored = await clipRow<{ platform_video_id: string; url: string }>(db, (result as { value: Submitted }).value.clip_id);
        expect(stored.platform_video_id, row.id).toBe(row.expect.videoId);
        expect(stored.url, row.id).not.toMatch(/utm_|igsh|share_id|sender_device|is_from_webapp|[?&](si|s|t|feature|app|locale)=|#/);
      }
      expect((await one<{ n: number }>(db, 'select count(*)::int as n from public.clips where clipper_id = $1', [world.users.clipperX])).n).toBe(firstOf.size + 1);

      for (const row of clipLinks) {
        if (accepted(row)) continue;
        const problem = (row.expect as { problem: string }).problem;
        expect(await call(db, world, 'clipperX', SUBMIT, [world.campaigns.A, accounts.tiktok, row.input]), row.id).toMatchObject({ ok: false, code: problem });
      }
    });
  });

  it('BR-3.2 refuses every equivalent form of a submitted clip, whichever form came first', async () => {
    await inWorld(async (db, world) => {
      const accounts = await stage(db, world);
      const forms = new Map<string, Array<ClipLink & { input: string; expect: ClipLinkAccepted }>>();
      for (const row of clipLinks) {
        // L7 names another account: it is refused for that before the key matters (BR-3.3, below).
        if (!accepted(row) || (row.expect.handle !== null && row.expect.handle !== clipLinkHandles[row.expect.platform])) continue;
        forms.set(row.expect.key, [...(forms.get(row.expect.key) ?? []), row]);
      }
      let pairs = 0;
      for (const list of forms.values()) {
        for (const first of list) {
          await db.query('savepoint pair');
          await run(db, world, 'clipperX', SUBMIT, [world.campaigns.A, accounts[first.expect.platform], first.input]);
          for (const second of list) {
            const again = await call(db, world, 'clipperX', SUBMIT, [world.campaigns.A, accounts[second.expect.platform], second.input]);
            expect(again, `${first.id} then ${second.id}`).toMatchObject({ ok: false, code: 'CLIP_DUPLICATE', detail: 'own' });
            pairs += 1;
          }
          await db.query('rollback to savepoint pair');
        }
      }
      // Every platform has several forms of one clip: with and without www or m., a short host
      // that carries the id, tracking parameters, a trailing slash, another case of host and handle.
      for (const key of ['A', 'C', 'E', 'G', 'H']) expect(forms.get(key)!.length, key).toBeGreaterThanOrEqual(7);
      expect(pairs).toBeGreaterThan(800);
    });
  }, 120_000);

  it('BR-3.2 refuses a duplicate across campaigns, across clippers and against a rejected clip, without saying whose it is', async () => {
    await inWorld(async (db, world) => {
      await stage(db, world);
      const { A, B } = world.campaigns;
      // Campaign B runs again, takes YouTube, and both clippers are in both campaigns.
      await run(db, world, 'manager', 'public.cmd_campaign_resume($1)', [B]);
      await takeAll(db, B);
      await run(db, world, 'clipperX', 'public.cmd_campaign_join($1, 1)', [B]);
      await run(db, world, 'clipperY', 'public.cmd_campaign_join($1, 1)', [A]);
      const mine = (await readAs<Mine>(db, world, 'clipperX', MINE)).find((a) => a.platform === 'youtube')!.account_id;
      const theirs = await verified(db, world, 'clipperY', 'youtube', 'yaraclips');

      const first = await run<Submitted>(db, world, 'clipperX', SUBMIT, [A, mine, 'https://www.youtube.com/shorts/Zx9-Kq_7TbA']);
      const own = await call(db, world, 'clipperX', SUBMIT, [B, mine, 'https://youtu.be/Zx9-Kq_7TbA?si=abc']);
      expect(own).toMatchObject({ ok: false, code: 'CLIP_DUPLICATE', detail: 'own' });   // another campaign
      for (const campaign of [A, B]) {
        const other = await call(db, world, 'clipperY', SUBMIT, [campaign, theirs, 'https://m.youtube.com/watch?v=Zx9-Kq_7TbA&feature=share']);
        expect(other).toMatchObject({ ok: false, code: 'CLIP_DUPLICATE', detail: '' });   // another clipper: nothing about the first one
      }
      // A rejected clip keeps its key (known limit: an accepted appeal may bring it back).
      await db.query(`select internal.clip_transition($1, 'rejected')`, [first.clip_id]);
      expect(await call(db, world, 'clipperY', SUBMIT, [B, theirs, 'https://www.youtube.com/embed/Zx9-Kq_7TbA'])).toEqual(fails('CLIP_DUPLICATE'));
      expect(await call(db, world, 'clipperX', SUBMIT, [A, mine, 'https://www.youtube.com/shorts/Zx9-Kq_7TbA'])).toEqual(fails('CLIP_DUPLICATE'));
      // The same letters in another case are another clip on YouTube.
      expect(await call(db, world, 'clipperY', SUBMIT, [B, theirs, 'https://www.youtube.com/shorts/zx9-Kq_7TbA'])).toEqual(OK);
    });
  });

  it('BR-3.3 an address that names another account is refused; one that names nobody is taken for the reviewer to check, and R7 is the reason to reject it with', async () => {
    await inWorld(async (db, world) => {
      const account = await verified(db, world, 'clipperX', 'tiktok', 'Rayan.Clips');
      const submit = (link: string) => call<Submitted>(db, world, 'clipperX', SUBMIT, [world.campaigns.A, account, link]);
      const other = clipLinks.find((row) => row.id === 'L7')!.input!;
      expect(await submit(other)).toMatchObject({ code: 'ACCOUNT_MISMATCH', detail: 'handle' });
      // BR-7.4: nothing was recorded against the clipper — the submission is refused, no clip is judged.
      expect((await db.query(`select 1 from public.fraud_flags where clipper_id = $1 and signal <> 'test_signal'`, [world.users.clipperX])).rowCount).toBe(0);

      const named = await submit('https://www.tiktok.com/@RAYAN.clips/video/7301234567890123456');   // the handle in another case is the same account
      const bare = await submit('https://www.tiktok.com/embed/v2/7301234567890123457');
      expect(named).toEqual(OK);
      expect(bare).toEqual(OK);
      const hint = async (result: Outcome<Submitted>) =>
        (await clipRow<{ link_named_account: boolean }>(db, (result as { value: Submitted }).value.clip_id)).link_named_account;
      expect(await hint(named)).toBe(true);
      expect(await hint(bare)).toBe(false);
      // The stored address carries the verified handle as the clipper wrote it.
      expect((bare as { value: Submitted }).value.url).toBe('https://www.tiktok.com/@Rayan.Clips/video/7301234567890123457');

      expect(await one(db, `select kind::text, active, sort, label_en from public.rejection_reasons where code = 'R7'`))
        .toEqual({ kind: 'reject', active: true, sort: 95, label_en: 'Not published from the verified account' });
      const order = await db.query(`select code from public.rejection_reasons order by sort`);
      expect(order.rows.map((r) => r.code)).toEqual(['F1', 'F2', 'F3', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'X1', 'X2']);
    });
  });

  it('BR-3.4 / BR-8.2 the clip carries the version in force; after a new version the clipper accepts it first, and earlier clips keep theirs', async () => {
    await inWorld(async (db, world) => {
      const campaign = world.campaigns.A;
      const account = await verified(db, world, 'clipperX', 'tiktok', 'rayan.clips');
      const submit = (n: number) => call<Submitted>(db, world, 'clipperX', SUBMIT, [campaign, account, tiktokLink(n)]);
      const version = async (result: Outcome<Submitted>) => (await clipRow<{ terms_version: number }>(db, (result as { value: Submitted }).value.clip_id)).terms_version;

      const before = await submit(1);
      expect(await version(before)).toBe(1);
      await run(db, world, 'manager', `public.cmd_campaign_publish_terms($1, $2, null, '{}'::jsonb, 'a clearer rule about hashtags', null)`,
        [campaign, 'Use the attached episodes only, and add the hashtag.']);
      expect(await submit(2)).toEqual(fails('TERMS_OUTDATED'));
      await run(db, world, 'clipperX', 'public.cmd_campaign_join($1, 2)', [campaign]);
      const after = await submit(2);
      expect(await version(after)).toBe(2);
      expect(await version(before)).toBe(1);   // BR-2.12
    });
  });

  it('D6 every limit of this part is a setting: clips an hour, attempts an hour, accounts, additions a day, hours to fix, hours a claim stands', async () => {
    await rolledBack(async (db) => {
      const limits = (await one<{ value: Record<string, unknown> }>(db, `select value from public.settings where key = 'rate_limits'`)).value;
      expect(limits).toMatchObject({
        clip_submit: { max: 30, window_minutes: 60 },
        clip_submit_attempt: { max: 120, window_minutes: 60 },
        social_account_add: { max: 10, window_minutes: 1440 },
        sign_in: { max: 5, window_minutes: 15 },   // what was there is kept
      });
      const { rows } = await db.query(
        `select key, value from public.settings where key in ('fix_window_hours', 'social_account_claim_hours', 'social_accounts_max') order by key`);
      expect(rows).toEqual([{ key: 'fix_window_hours', value: 72 }, { key: 'social_account_claim_hours', value: 72 }, { key: 'social_accounts_max', value: 10 }]);
    });
  });

  it('API §6 the limit of accepted clips per hour follows the setting, holds for a direct call, and a refused attempt does not use it up', async () => {
    await inWorld(async (db, world) => {
      const account = await verified(db, world, 'clipperX', 'tiktok', 'rayan.clips');
      const submit = (n: number) => call(db, world, 'clipperX', SUBMIT, [world.campaigns.A, account, tiktokLink(n)]);
      await setLimit(db, 'clip_submit', 3);
      expect(await submit(1)).toEqual(OK);
      expect(await submit(2)).toEqual(OK);
      expect(await submit(2)).toEqual(fails('CLIP_DUPLICATE'));
      expect(await call(db, world, 'clipperX', SUBMIT, [world.campaigns.A, account, 'https://example.test/clip'])).toEqual(fails('CLIP_LINK_UNSUPPORTED'));
      expect(await submit(3)).toEqual(OK);   // the two refusals above were not counted
      const fourth = await submit(4);
      expect(fourth).toMatchObject({ ok: false, code: 'RATE_LIMITED', detail: expect.stringMatching(/^\d+$/) });
      const wait = Number((fourth as { detail: string }).detail);
      expect(wait).toBeGreaterThan(0);
      expect(wait).toBeLessThanOrEqual(3600);
      await setLimit(db, 'clip_submit', 4);
      expect(await submit(4)).toEqual(OK);
      expect(await submit(5)).toEqual(fails('RATE_LIMITED'));
      // The limit is each clipper's own.
      await run(db, world, 'clipperY', 'public.cmd_campaign_join($1, 1)', [world.campaigns.A]);
      const theirs = await verified(db, world, 'clipperY', 'tiktok', 'yara.clips');
      expect(await call(db, world, 'clipperY', SUBMIT, [world.campaigns.A, theirs, 'https://www.tiktok.com/@yara.clips/video/7301234567891111111'])).toEqual(OK);
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('BR-3 · the states of a clip, on the table itself', () => {
  const STATES = ['submitted', 'in_review', 'needs_changes', 'approved', 'rejected', 'suspended', 'reversed'];
  // Word for word from BUSINESS-RULES §3 (the diagram, BR-3.5, BR-3.6, BR-3.9, BR-7.7).
  const ARROWS: Record<string, string[]> = {
    submitted: ['in_review'],
    in_review: ['approved', 'needs_changes', 'rejected'],
    needs_changes: ['in_review', 'rejected'],
    approved: ['suspended'],
    suspended: ['approved', 'reversed'],
    rejected: ['approved'],
    reversed: ['approved'],
  };

  /** A clip in any state, written as the database owner (nothing checks an insert). */
  async function rawClip(db: Db, world: World, state: string): Promise<string> {
    const social = await one<{ id: string }>(db, `select id from public.social_accounts where clipper_id = $1 limit 1`, [world.users.clipperX]);
    const video = randomUUID();
    const row = await one<{ id: string }>(db,
      `insert into public.clips (campaign_id, clipper_id, social_account_id, platform, url, platform_video_id, terms_version, status)
       values ($1, $2, $3, 'tiktok', $4, $5, 1, $6::public.clip_status) returning id`,
      [world.campaigns.A, world.users.clipperX, social.id, `https://www.tiktok.com/@h/video/${video}`, video, state]);
    return row.id;
  }

  it('BR-3 refuses every change of state that is not an arrow of the rules, even for the database owner', async () => {
    await inWorld(async (db, world) => {
      for (const from of STATES) {
        for (const to of STATES) {
          if (from === to) continue;
          const clip = await rawClip(db, world, from);
          const moved = await asOwner(db, `update public.clips set status = $2::public.clip_status where id = $1`, [clip, to]);
          if (ARROWS[from]!.includes(to)) expect(moved, `${from} -> ${to}`).toEqual(OK);
          else expect(moved, `${from} -> ${to}`).toMatchObject({ ok: false, code: 'INVALID_TRANSITION', detail: `${from} -> ${to}` });
        }
      }
    });
  });

  it('BR-3.4 / BR-2.12 never changes what a clip is: its campaign, clipper, account, platform, id, address and instructions version', async () => {
    await inWorld(async (db, world) => {
      const clip = await rawClip(db, world, 'submitted');
      const other = await one<{ id: string }>(db, `select id from public.social_accounts where clipper_id = $1 limit 1`, [world.users.clipperY]);
      await db.query(`insert into public.campaign_terms_versions (campaign_id, version, body_ar, published_by) values ($1, 2, 'v2', $2)`, [world.campaigns.A, world.users.manager]);
      const frozen: Array<[string, unknown]> = [
        ['campaign_id', world.campaigns.B],
        ['clipper_id', world.users.clipperY],
        ['social_account_id', other.id],
        ['platform', 'youtube'],
        ['platform_video_id', 'another-id'],
        ['url', 'https://www.tiktok.com/@h/video/2'],
        ['terms_version', 2],
      ];
      for (const [column, value] of frozen) {
        const changed = await asOwner(db, `update public.clips set ${column} = $2 where id = $1`, [clip, value]);
        expect(changed, column).toEqual(fails('IMMUTABLE_RECORD'));
      }
      // Everything else about a clip may be written, and a write that keeps the state passes.
      expect(await asOwner(db, `update public.clips set status = 'submitted', approved_views = 10, submitted_at = now() - interval '1 day' where id = $1`, [clip])).toEqual(OK);
    });
  });

  it('BR-3.5 / BR-3.6 the one function that moves a clip sets the decision time and the time to fix, and keeps the counters', async () => {
    await inWorld(async (db, world) => {
      const account = await verified(db, world, 'clipperX', 'tiktok', 'rayan.clips');
      const submit = async (n: number) => (await run<Submitted>(db, world, 'clipperX', SUBMIT, [world.campaigns.A, account, tiktokLink(n)])).clip_id;
      const move = (clip: string, to: string) =>
        one<{ status: string; decided: boolean; hours: number | null; submitted_at: Date }>(db,
          `select k.status::text, k.decided_at is not null as decided, round(extract(epoch from k.fix_deadline - clock_timestamp()) / 3600)::int as hours, k.submitted_at
             from internal.clip_transition($1, $2::public.clip_status) k`, [clip, to]);
      const counters = async () => ({
        ...(await one<{ clips_submitted: number; clips_approved: number }>(db, 'select clips_submitted, clips_approved from public.campaign_stats where campaign_id = $1', [world.campaigns.A])),
        clipper: (await one<{ clips_approved: number }>(db, 'select clips_approved from public.clipper_stats where clipper_id = $1', [world.users.clipperX])).clips_approved,
      });
      await db.query(`update public.settings set value = '5' where key = 'fix_window_hours'`);
      const [first, second] = [await submit(1), await submit(2)];
      const submittedAt = (await clipRow<{ submitted_at: Date }>(db, first)).submitted_at;
      expect(await counters()).toEqual({ clips_submitted: 3, clips_approved: 0, clipper: 0 });

      // A decision on a clip nobody opened: BR-3 has no such arrow, so it passes through "in review".
      expect(await move(first, 'approved')).toMatchObject({ status: 'approved', decided: true, hours: null });
      expect(await counters()).toEqual({ clips_submitted: 3, clips_approved: 1, clipper: 1 });
      expect(await move(second, 'in_review')).toMatchObject({ status: 'in_review', decided: false, hours: null });
      expect(await move(second, 'needs_changes')).toMatchObject({ status: 'needs_changes', decided: false, hours: 5 });   // BR-3.6: from the setting
      expect(await move(second, 'in_review')).toMatchObject({ status: 'in_review', decided: false, hours: null });
      expect(await move(second, 'rejected')).toMatchObject({ status: 'rejected', decided: true, hours: null });
      expect(await counters()).toEqual({ clips_submitted: 3, clips_approved: 1, clipper: 1 });
      expect(await move(second, 'approved')).toMatchObject({ status: 'approved', decided: true });   // BR-7.7, for the appeal to come
      expect(await counters()).toEqual({ clips_submitted: 3, clips_approved: 2, clipper: 2 });
      // BR-4.5: the earning window runs from the first submission, whatever happens later.
      expect((await clipRow<{ submitted_at: Date }>(db, first)).submitted_at).toEqual(submittedAt);
      expect(await asOwner(db, `select internal.clip_transition($1, 'reversed')`, [first])).toEqual(fails('INVALID_TRANSITION'));
      expect(await asOwner(db, `select internal.clip_transition($1, 'approved')`, [randomUUID()])).toEqual(fails('NOT_FOUND'));
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('BR §9 · clips awaiting the client\'s opinion', () => {
  it('BR §9 tells only the client\'s owner and the members who review clips, once per campaign while unread, and only where the campaign asks for an opinion', async () => {
    await inWorld(async (db, world) => {
      const campaign = world.campaigns.A;
      const account = await verified(db, world, 'clipperX', 'tiktok', 'rayan.clips');
      const submit = (n: number) => run(db, world, 'clipperX', SUBMIT, [campaign, account, tiktokLink(n)]);
      const told = async () => {
        const { rows } = await db.query(
          `select (select l.label from test_world.labels l where l.id = n.user_id) as who, n.link, n.title_en
             from public.notifications n where n.kind = 'clip.awaiting_opinion' and n.read_at is null order by 1`);
        return rows as Array<{ who: string; link: string; title_en: string }>;
      };
      await db.query(`update public.memberships set permissions = '{"review_clips": true}' where id = $1`, [world.memberships.memberA]);
      await db.query(`update public.memberships set permissions = '{"request_campaign": true}' where id = $1`, [world.memberships.teamA]);
      await db.query(`update public.memberships set permissions = '{"review_clips": true}' where id = $1`, [world.memberships.suspendedA]);

      await submit(1);
      expect(await told()).toEqual([]);   // BR-3.7: the campaign does not ask for the client's opinion

      await db.query(`update public.campaigns set client_can_review = true where id = $1`, [campaign]);
      await submit(2);
      await submit(3);
      const link = `/brand/clips?campaign=${campaign}&show=awaiting`;
      expect(await told()).toEqual([
        { who: 'memberA', link, title_en: 'Clips are awaiting your opinion' },
        { who: 'ownerA', link, title_en: 'Clips are awaiting your opinion' },
      ]);
      // Read by the owner: the next clip tells the owner again, and nobody twice.
      await db.query(`update public.notifications set read_at = now() where kind = 'clip.awaiting_opinion' and user_id = $1`, [world.users.ownerA]);
      await submit(4);
      expect((await told()).map((n) => n.who)).toEqual(['memberA', 'ownerA']);
      expect((await db.query(`select 1 from public.notifications where kind = 'clip.awaiting_opinion'`)).rowCount).toBe(3);

      // A client on hold is told nothing.
      await db.query(`update public.notifications set read_at = now() where kind = 'clip.awaiting_opinion'`);
      await db.query(`update public.organizations set status = 'suspended' where id = $1`, [world.orgs.A]);
      await submit(5);
      expect(await told()).toEqual([]);
      // Nothing goes to the agency or to the clipper for a submitted clip (the world's people: other test files commit decisions of their own).
      expect((await db.query(`select 1 from public.notifications where kind like 'clip.%' and kind <> 'clip.awaiting_opinion' and user_id = any ($1::uuid[])`, [Object.values(world.users)])).rowCount).toBe(0);
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe('social accounts', () => {
  it('BR-3.3 reads a handle as typed or as a pasted profile address of that platform, and refuses anything else', async () => {
    await rolledBack(async (db) => {
      const clean = async (platform: string, value: string | null) => {
        await db.query('savepoint h');
        try {
          return (await one<{ handle: string }>(db, 'select internal.clean_handle($1::public.platform_t, $2) as handle', [platform, value])).handle;
        } catch (error) {
          await db.query('rollback to savepoint h');
          return `${(error as Error).message}/${(error as { detail?: string }).detail}`;
        }
      };
      const refused = 'VALIDATION_FAILED/handle';
      const cases: Array<[platform: string, typed: string | null, handle: string]> = [
        ['tiktok', 'rayan.clips', 'rayan.clips'],
        ['tiktok', '  @Rayan.Clips \n', 'Rayan.Clips'],   // case is kept as typed
        ['tiktok', 'https://www.tiktok.com/@rayan.clips', 'rayan.clips'],
        ['tiktok', 'm.tiktok.com/@rayan.clips/?lang=ar#top', 'rayan.clips'],
        ['tiktok', 'TikTok.com/@rayan.clips', 'rayan.clips'],
        ['instagram', 'https://www.instagram.com/rayan.clips/', 'rayan.clips'],
        ['instagram', 'instagram.com/rayan_clips?igsh=abc', 'rayan_clips'],
        ['youtube', 'https://www.youtube.com/@rayanclips', 'rayanclips'],
        ['youtube', 'https://m.youtube.com/@rayan-clips/', 'rayan-clips'],
        ['snapchat', 'https://www.snapchat.com/add/rayan.clips', 'rayan.clips'],
        ['snapchat', 'snapchat.com/@rayan.clips', 'rayan.clips'],
        ['x', 'https://x.com/rayan_clips', 'rayan_clips'],
        ['x', 'https://mobile.twitter.com/rayan_clips/', 'rayan_clips'],
        ['x', 'ab', 'ab'],
        ['x', 'a'.repeat(60), 'a'.repeat(60)],
        // Refused, never repaired.
        ['x', 'a', refused],
        ['x', 'a'.repeat(61), refused],
        ['tiktok', '', refused],
        ['tiktok', null, refused],
        ['tiktok', '@', refused],
        ['tiktok', '@@rayan', refused],
        ['tiktok', 'rayan clips', refused],
        ['tiktok', 'rayan!', refused],
        ['tiktok', 'rayan?x=1', refused],
        ['tiktok', '\u0631\u064A\u0627\u0646', refused],   // a name in Arabic letters
        ['tiktok', "rayan'; drop table clips;--", refused],
        ['tiktok', '<b>rayan</b>', refused],
        ['tiktok', 'https://www.tiktok.com/rayan.clips', refused],   // TikTok writes a profile with "@"
        ['tiktok', 'https://www.tiktok.com/@rayan.clips/video/7301234567890123456', refused],   // a clip, not a profile
        ['tiktok', 'https://www.instagram.com/rayan.clips/', refused],   // another platform's address
        ['tiktok', 'https://www.tiktok.com.evil.example/@rayan.clips', refused],
        ['tiktok', 'https://vm.tiktok.com/@rayan.clips', refused],
        ['instagram', 'https://www.instagram.com/rayan.clips/reels/', refused],
        ['instagram', 'https://www.instagram.com/', refused],
        ['youtube', 'https://www.youtube.com/channel/UCabcdefghij', refused],
        ['snapchat', 'https://www.snapchat.com/spotlight/W7_EDlXWTBiXAEEniNoMPwAAYabcdefgh', refused],
        ['x', 'https://x.com/rayan_clips/status/1735939200123456789', refused],
      ];
      for (const [platform, typed, handle] of cases) expect(await clean(platform, typed), `${platform}: ${typed}`).toBe(handle);

      const profile = async (platform: string) =>
        (await one<{ url: string }>(db, `select internal.social_profile_url($1::public.platform_t, 'rayan.clips') as url`, [platform])).url;
      const profiles: string[] = [];
      for (const platform of PLATFORMS) profiles.push(await profile(platform));
      expect(profiles).toEqual([
        'https://www.tiktok.com/@rayan.clips', 'https://www.instagram.com/rayan.clips/', 'https://www.youtube.com/@rayan.clips',
        'https://www.snapchat.com/add/rayan.clips', 'https://x.com/rayan.clips',
      ]);
    });
  });

  it('BR-3.3 adding an account returns a code to place, records the consent, and keeps one holder per handle whatever its case, "@" or spaces', async () => {
    await inWorld(async (db, world) => {
      const added = await run<Added>(db, world, 'clipperX', ADD, ['tiktok', ' @Rayan.Clips ']);
      expect(added).toEqual({ account_id: expect.any(String), verification_code: expect.stringMatching(/^CM-[0-9A-F]{6}$/) });
      expect(await one(db, 'select clipper_id, platform::text, handle, verification::text, verification_code, check_requested_at from public.social_accounts where id = $1', [added.account_id]))
        .toEqual({ clipper_id: world.users.clipperX, platform: 'tiktok', handle: 'Rayan.Clips', verification: 'unverified', verification_code: added.verification_code, check_requested_at: null });
      // SECURITY-PLAN §4: the consent, its moment and the version of its text.
      const audit = await one<{ actor_id: string; after: Record<string, unknown> }>(db,
        `select actor_id, after from public.audit_log where action = 'social_account.added' and entity_id = $1`, [added.account_id]);
      expect(audit).toEqual({ actor_id: world.users.clipperX, after: { platform: 'tiktok', handle: 'Rayan.Clips', consent_version: 'consent-v1', consent_at: expect.any(String) } });

      for (const again of ['rayan.clips', '@RAYAN.CLIPS', 'https://www.tiktok.com/@rayan.clips']) {
        expect(await call(db, world, 'clipperX', ADD, ['tiktok', again]), again).toMatchObject({ code: 'ACCOUNT_TAKEN', detail: 'own' });
        expect(await call(db, world, 'clipperY', ADD, ['tiktok', again]), again).toMatchObject({ code: 'ACCOUNT_TAKEN', detail: '' });
      }
      // The same handle on another platform is another account.
      expect(await call(db, world, 'clipperY', ADD, ['instagram', 'rayan.clips'])).toEqual(OK);

      expect(await call(db, world, 'clipperX', ADD, [null, 'someone'])).toMatchObject({ code: 'VALIDATION_FAILED', detail: 'platform' });
      expect(await call(db, world, 'clipperX', ADD, ['tiktok', 'some one'])).toMatchObject({ code: 'VALIDATION_FAILED', detail: 'handle' });
      const consent = `public.cmd_social_account_add('tiktok', 'someone', $1)`;
      expect(await call(db, world, 'clipperX', consent, [null])).toMatchObject({ code: 'VALIDATION_FAILED', detail: 'consent_version' });
      expect(await call(db, world, 'clipperX', consent, ['  '])).toMatchObject({ code: 'VALIDATION_FAILED', detail: 'consent_version' });
      expect(await call(db, world, 'clipperX', consent, ['v'.repeat(41)])).toEqual(fails('VALIDATION_FAILED'));
    });
  });

  it('BR-8.1 / BR-8.4 only an approved clipper adds an account; the number of accounts and of additions a day follow the settings', async () => {
    await inWorld(async (db, world) => {
      const add = (who: Who, handle = 'someone') => call(db, world, who, ADD, ['x', handle]);
      expect(await add('applicantZ')).toEqual(fails('CLIPPER_NOT_APPROVED'));
      for (const who of ['reviewer', 'community', 'owner', 'ownerA'] as const) expect(await add(who), who).toEqual(fails('NOT_FOUND'));
      expect(await add('outsider')).toEqual(fails('UNAUTHENTICATED'));
      expect(await add(null)).toEqual(fails(NOBODY));

      // clipperX already holds one account in the test world.
      await db.query(`update public.settings set value = '3' where key = 'social_accounts_max'`);
      expect(await add('clipperX', 'one')).toEqual(OK);
      expect(await add('clipperX', 'two')).toEqual(OK);
      expect(await add('clipperX', 'three')).toEqual(fails('TOO_MANY_ACCOUNTS'));
      await db.query(`update public.settings set value = '10' where key = 'social_accounts_max'`);
      await setLimit(db, 'social_account_add', 3);
      expect(await add('clipperX', 'one')).toMatchObject({ code: 'ACCOUNT_TAKEN', detail: 'own' });   // refused: not counted
      expect(await add('clipperX', 'three')).toEqual(OK);
      expect(await add('clipperX', 'four')).toMatchObject({ code: 'RATE_LIMITED', detail: expect.stringMatching(/^\d+$/) });
      expect(await add('clipperY', 'four')).toEqual(OK);   // each clipper's own limit
    });
  });

  it('BR-3.3 an account is unverified, waiting, refused or verified: the clipper asks, the agency answers, and the clipper reads the answer', async () => {
    await inWorld(async (db, world) => {
      const { account_id: account, verification_code: code } = await run<Added>(db, world, 'clipperX', ADD, ['instagram', 'rayan.clips']);
      const mine = async () => (await readAs<Mine>(db, world, 'clipperX', MINE)).find((a) => a.account_id === account)!;
      const ask = (who: Who = 'clipperX') => call(db, world, who, ASK, [account]);
      const notified = async () =>
        (await db.query(`select kind, link, title_en from public.notifications where user_id = $1 and kind like 'social_account.%' order by created_at, kind`, [world.users.clipperX])).rows;

      expect(await mine()).toMatchObject({ platform: 'instagram', handle: 'rayan.clips', profile_url: 'https://www.instagram.com/rayan.clips/', state: 'unverified', verification_code: code, check_note: null, in_use: false });
      // Asking is the clipper's own act.
      for (const who of ['clipperY', 'reviewer', 'ownerA', 'applicantZ'] as const) expect(await ask(who), who).toEqual(fails('NOT_FOUND'));
      expect(await ask(null)).toEqual(fails(NOBODY));
      expect(await call(db, world, 'reviewer', VERIFY, [account, true, null])).toEqual(fails('INVALID_STATE'));   // nothing was asked

      expect(await ask()).toEqual(OK);
      expect(await mine()).toMatchObject({ state: 'waiting', verification_code: code, check_note: null });
      expect(await ask()).toEqual(fails('INVALID_STATE'));   // already waiting

      // Not verified: a note is required, and the clipper reads it.
      expect(await call(db, world, 'reviewer', VERIFY, [account, null, null])).toEqual(fails('VALIDATION_FAILED'));
      expect(await call(db, world, 'reviewer', VERIFY, [account, false, 'x'.repeat(501)])).toEqual(fails('VALIDATION_FAILED'));
      expect(await call(db, world, 'reviewer', VERIFY, [account, false, null])).toEqual(fails('REASON_REQUIRED'));
      expect(await call(db, world, 'reviewer', VERIFY, [account, false, ' no '])).toEqual(fails('REASON_REQUIRED'));
      expect(await call(db, world, 'reviewer', VERIFY, [account, false, ' The code is not in the bio. '])).toEqual(OK);
      expect(await mine()).toMatchObject({ state: 'refused', verification_code: code, check_note: 'The code is not in the bio.' });
      expect(await call(db, world, 'community', VERIFY, [account, true, null])).toEqual(fails('INVALID_STATE'));   // answered once
      expect(await notified()).toEqual([{ kind: 'social_account.refused', link: '/clipper/accounts', title_en: 'Your account did not pass the check' }]);

      // Asked again with the same code: the old note is no longer the answer.
      expect(await ask()).toEqual(OK);
      expect(await mine()).toMatchObject({ state: 'waiting', verification_code: code, check_note: null });
      expect(await call(db, world, 'community', VERIFY, [account, true, null])).toEqual(OK);
      expect(await mine()).toMatchObject({ state: 'verified', verification_code: null, check_note: null, in_use: false });
      expect(await ask()).toEqual(fails('INVALID_STATE'));   // verified
      expect(await call(db, world, 'reviewer', VERIFY, [account, false, 'changed my mind'])).toEqual(fails('INVALID_STATE'));
      expect(await one(db, 'select verification::text, verified_by, verified_at is not null as at, verification_code, check_note from public.social_accounts where id = $1', [account]))
        .toEqual({ verification: 'manual', verified_by: world.users.community, at: true, verification_code: null, check_note: null });
      expect((await notified()).map((n) => n.kind)).toEqual(['social_account.refused', 'social_account.verified']);
      const audit = await db.query(`select action, (select l.label from test_world.labels l where l.id = a.actor_id) as actor from public.audit_log a where entity = 'social_accounts' and entity_id = $1 order by id`, [account]);
      expect(audit.rows).toEqual([
        { action: 'social_account.added', actor: 'clipperX' },
        { action: 'social_account.check_requested', actor: 'clipperX' },
        { action: 'social_account.refused', actor: 'reviewer' },
        { action: 'social_account.check_requested', actor: 'clipperX' },
        { action: 'social_account.verified', actor: 'community' },
      ]);
    });
  });

  it('BR-3.3 the check is the reviewer\'s, the community role\'s and the owner\'s — for nobody else, and not for an owner without the second step', async () => {
    await inWorld(async (db, world) => {
      const waiting = async () => {
        const { account_id: account } = await run<Added>(db, world, 'clipperX', ADD, ['x', `acc_${randomUUID().slice(0, 8)}`]);
        await run(db, world, 'clipperX', ASK, [account]);
        return account;
      };
      for (const who of ['reviewer', 'community', 'owner'] as const) expect(await call(db, world, who, VERIFY, [await waiting(), true, null]), who).toEqual(OK);
      const account = await waiting();
      for (const who of ['manager', 'finance'] as const) expect(await call(db, world, who, VERIFY, [account, true, null]), who).toEqual(fails('FORBIDDEN'));
      for (const who of ['ownerA', 'memberA', 'clipperX', 'clipperY', 'applicantZ'] as const) expect(await call(db, world, who, VERIFY, [account, true, null]), who).toEqual(fails('NOT_FOUND'));
      expect(await call(db, world, 'outsider', VERIFY, [account, true, null])).toEqual(fails('UNAUTHENTICATED'));
      expect(await call(db, world, null, VERIFY, [account, true, null])).toEqual(fails(NOBODY));
      expect(await callAs(db, world.users.owner, { aal: 'aal1' }, VERIFY, [account, true, null])).toEqual(fails('NOT_FOUND'));
      expect(await call(db, world, 'reviewer', VERIFY, [randomUUID(), true, null])).toEqual(fails('NOT_FOUND'));

      // BR-1.3 keeps the people who check apart from the people who are checked: nobody checks their own account.
      const own = await asOwner(db, `insert into public.clipper_profiles (user_id, display_name, status) values ($1, 'Reviewer as clipper', 'approved')`, [world.users.reviewer]);
      expect(own).toEqual(fails('STAFF_CANNOT_BE_CLIPPER'));
    });
  });

  it('BR-3.3 the queue of accounts to check answers the people who check, oldest request first, and nobody else', async () => {
    await inWorld(async (db, world) => {
      await verified(db, world, 'clipperX', 'youtube', 'rayanclips');
      const first = await run<Added>(db, world, 'clipperX', ADD, ['tiktok', 'rayan.clips']);
      const second = await run<Added>(db, world, 'clipperY', ADD, ['x', 'yara_clips']);
      await run<Added>(db, world, 'clipperY', ADD, ['snapchat', 'not.asked']);
      await run(db, world, 'clipperX', ASK, [first.account_id]);
      await run(db, world, 'clipperY', ASK, [second.account_id]);

      const expected = [
        { account_id: first.account_id, clipper_name: 'clipperX', platform: 'tiktok', handle: 'rayan.clips', profile_url: 'https://www.tiktok.com/@rayan.clips',
          verification_code: first.verification_code, check_requested_at: expect.any(Date), clipper_accounts: 1 },
        { account_id: second.account_id, clipper_name: 'clipperY', platform: 'x', handle: 'yara_clips', profile_url: 'https://x.com/yara_clips',
          verification_code: second.verification_code, check_requested_at: expect.any(Date), clipper_accounts: 0 },
      ];
      for (const who of ['reviewer', 'community', 'owner'] as const) expect(await readAs(db, world, who, QUEUE), who).toEqual(expected);
      for (const who of ['manager', 'finance', 'ownerA', 'memberA', 'clipperX', 'clipperY', 'applicantZ', 'outsider', 'suspendedA'] as const) {
        expect(await readAs(db, world, who, QUEUE), who).toEqual([]);
      }
      await actAs(db, world.users.owner, { aal: 'aal1' });
      expect((await db.query(QUEUE)).rows).toEqual([]);
      await actAsSystem(db);
      expect(await call(db, world, null, '(select count(*) from public.social_accounts_queue())')).toEqual(fails(/permission denied/));
      expect(await call(db, world, null, '(select count(*) from public.my_social_accounts())')).toEqual(fails(/permission denied/));

      // Answered: it leaves the queue.
      await run(db, world, 'reviewer', VERIFY, [first.account_id, false, 'The code is not in the bio.']);
      expect((await readAs<{ account_id: string }>(db, world, 'community', QUEUE)).map((r) => r.account_id)).toEqual([second.account_id]);
    });
  });

  it('BR-3.3 a clipper reads their own accounts only, in any standing; nobody reads who checked an account', async () => {
    await inWorld(async (db, world) => {
      const account = await verified(db, world, 'clipperX', 'tiktok', 'rayan.clips');
      await run<Added>(db, world, 'clipperY', ADD, ['tiktok', 'yara.clips']);
      const handles = async (who: keyof World['users']) => (await readAs<Mine>(db, world, who, MINE)).map((a) => a.handle).sort();
      expect(await handles('clipperX')).toEqual(['handle_X', 'rayan.clips']);
      expect(await handles('clipperY')).toEqual(['handle_Y', 'yara.clips']);
      for (const who of ['applicantZ', 'reviewer', 'owner', 'ownerA', 'outsider', 'suspendedA'] as const) expect(await handles(who), who).toEqual([]);

      const columns = Object.keys((await readAs<Mine>(db, world, 'clipperX', MINE))[0]!);
      expect(columns).toEqual(['account_id', 'platform', 'handle', 'profile_url', 'state', 'verification_code', 'check_note', 'check_requested_at', 'checked_at', 'verified_at', 'in_use', 'created_at']);
      // …and the table itself does not hand the checker out either, to the clipper or to staff.
      for (const who of ['clipperX', 'reviewer'] as const) {
        expect(await call(db, world, who, '(select count(verified_by) from public.social_accounts)'), who).toEqual(fails(/permission denied/));
      }

      // A suspended clipper still reads their accounts, and so does the table's own policy.
      await run(db, world, 'manager', `public.cmd_clipper_suspend($1, 'under review')`, [world.users.clipperX]);
      expect(await handles('clipperX')).toEqual(['handle_X', 'rayan.clips']);
      expect(await readAs(db, world, 'clipperX', 'select id from public.social_accounts where id = $1', [account])).toHaveLength(1);
    });
  });

  it('BR-3.3 what a person checked for the agency gives them nothing once they have left it', async () => {
    await inWorld(async (db, world) => {
      const { account_id: account } = await run<Added>(db, world, 'clipperX', ADD, ['tiktok', 'rayan.clips']);
      await run(db, world, 'clipperX', ASK, [account]);
      const { account_id: other } = await run<Added>(db, world, 'clipperY', ADD, ['tiktok', 'yara.clips']);
      await run(db, world, 'clipperY', ASK, [other]);
      await run(db, world, 'reviewer', VERIFY, [account, true, null]);

      await db.query('delete from public.memberships where id = $1', [world.memberships.reviewer]);
      expect(await readAs(db, world, 'reviewer', QUEUE)).toEqual([]);
      expect(await readAs(db, world, 'reviewer', 'select id from public.social_accounts')).toEqual([]);
      expect(await call(db, world, 'reviewer', VERIFY, [other, true, null])).toEqual(fails('NOT_FOUND'));
    });
  });

  it('O4 a claim on a handle that nobody proved lapses and can be taken over; a fresh, a waiting, a verified or a used one never', async () => {
    await inWorld(async (db, world) => {
      const claim = async (handle: string) => (await run<Added>(db, world, 'clipperX', ADD, ['x', handle])).account_id;
      const take = (handle: string) => call<Added>(db, world, 'clipperY', ADD, ['x', handle]);
      const age = (account: string, column: string, hours: number) =>
        db.query(`update public.social_accounts set ${column} = now() - make_interval(hours => $2) where id = $1`, [account, hours]);
      await db.query(`update public.settings set value = '48' where key = 'social_account_claim_hours'`);

      // Fresh: it stands. Older than the setting: it lapses.
      const plain = await claim('plain_claim');
      await age(plain, 'created_at', 47);
      expect(await take('plain_claim')).toMatchObject({ code: 'ACCOUNT_TAKEN', detail: '' });
      await age(plain, 'created_at', 49);
      const taken = await take('Plain_Claim');
      expect(taken).toEqual(OK);
      expect(await one(db, `select clipper_id, handle, verification_code from public.social_accounts where platform = 'x' and lower(handle) = 'plain_claim'`))
        .toEqual({ clipper_id: world.users.clipperY, handle: 'Plain_Claim', verification_code: (taken as { value: Added }).value.verification_code });
      expect((await db.query('select 1 from public.social_accounts where id = $1', [plain])).rowCount).toBe(0);
      // The one who lost it is told, and the record says what happened.
      expect((await db.query(`select link, title_en from public.notifications where user_id = $1 and kind = 'social_account.claim_lapsed'`, [world.users.clipperX])).rows)
        .toEqual([{ link: '/clipper/accounts', title_en: 'The time to verify an account you added ran out' }]);
      expect(await one(db, `select actor_id, before from public.audit_log where action = 'social_account.claim_lapsed' and entity_id = $1`, [plain]))
        .toEqual({ actor_id: world.users.clipperY, before: { clipper_id: world.users.clipperX, platform: 'x', handle: 'plain_claim' } });

      // Waiting for a check: never, however old.
      const waiting = await claim('waiting_claim');
      await run(db, world, 'clipperX', ASK, [waiting]);
      await age(waiting, 'created_at', 500);
      await age(waiting, 'check_requested_at', 400);
      expect(await take('waiting_claim')).toEqual(fails('ACCOUNT_TAKEN'));

      // Refused: the time counts from the refusal, not from the day it was added.
      await run(db, world, 'reviewer', VERIFY, [waiting, false, 'The code is not in the bio.']);
      expect(await take('waiting_claim')).toEqual(fails('ACCOUNT_TAKEN'));
      await age(waiting, 'check_requested_at', 60);
      await age(waiting, 'checked_at', 49);
      expect(await take('waiting_claim')).toEqual(OK);

      // Verified: never.
      const proven = await verified(db, world, 'clipperX', 'x', 'proven_claim');
      await age(proven, 'created_at', 500);
      await age(proven, 'checked_at', 500);
      expect(await take('proven_claim')).toEqual(fails('ACCOUNT_TAKEN'));

      // Used by a clip (only an account that was once verified can be): never.
      const used = await claim('used_claim');
      await db.query(
        `insert into public.clips (campaign_id, clipper_id, social_account_id, platform, url, platform_video_id, terms_version)
         values ($1, $2, $3, 'x', 'https://x.com/used_claim/status/1', '1', 1)`, [world.campaigns.A, world.users.clipperX, used]);
      await age(used, 'created_at', 500);
      expect(await take('used_claim')).toEqual(fails('ACCOUNT_TAKEN'));
    });
  });

  it('BR-3.3 / BR-8.4 a clipper removes an account of theirs that no clip uses — also while suspended, when they can add nothing', async () => {
    await inWorld(async (db, world) => {
      const used = await verified(db, world, 'clipperX', 'tiktok', 'rayan.clips');
      const spare = await verified(db, world, 'clipperX', 'x', 'rayan_clips');
      const { account_id: fresh } = await run<Added>(db, world, 'clipperX', ADD, ['youtube', 'rayanclips']);
      await run(db, world, 'clipperX', SUBMIT, [world.campaigns.A, used, tiktokLink(1)]);
      const remove = (who: Who, account: string) => call(db, world, who, REMOVE, [account]);

      expect((await readAs<Mine>(db, world, 'clipperX', MINE)).filter((a) => a.in_use).map((a) => a.account_id)).toEqual(expect.arrayContaining([used]));
      for (const who of ['clipperY', 'reviewer', 'owner', 'ownerA'] as const) expect(await remove(who, spare), who).toEqual(fails('NOT_FOUND'));
      expect(await remove('outsider', spare)).toEqual(fails('UNAUTHENTICATED'));
      expect(await remove(null, spare)).toEqual(fails(NOBODY));
      expect(await remove('clipperX', used)).toEqual(fails('ACCOUNT_IN_USE'));
      expect(await remove('clipperX', randomUUID())).toEqual(fails('NOT_FOUND'));
      expect(await remove('clipperX', spare)).toEqual(OK);
      expect(await remove('clipperX', spare)).toEqual(fails('NOT_FOUND'));
      expect(await one(db, `select actor_id, before from public.audit_log where action = 'social_account.removed' and entity_id = $1`, [spare]))
        .toEqual({ actor_id: world.users.clipperX, before: { platform: 'x', handle: 'rayan_clips' } });
      // Removed: the handle is free again.
      expect(await call(db, world, 'clipperY', ADD, ['x', 'rayan_clips'])).toEqual(OK);

      await run(db, world, 'manager', `public.cmd_clipper_suspend($1, 'under review')`, [world.users.clipperX]);
      expect(await call(db, world, 'clipperX', ADD, ['snapchat', 'rayan.clips'])).toEqual(fails('CLIPPER_NOT_APPROVED'));
      expect(await call(db, world, 'clipperX', ASK, [fresh])).toEqual(fails('CLIPPER_NOT_APPROVED'));
      expect(await remove('clipperX', used)).toEqual(fails('ACCOUNT_IN_USE'));
      expect(await remove('clipperX', fresh)).toEqual(OK);
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Two sessions at the same moment. These tests commit for real, on many connections — the only
// honest way to test a lock or a unique key. What they leave behind is put out of the way of
// the other test files at the end.
describe('at the same moment', () => {
  const made = { campaigns: [] as string[], memberships: [] as string[] };

  afterAll(async () => {
    await getPool().query(`update public.campaigns set status = 'cancelled' where id = any ($1::uuid[]) and status = 'active'`, [made.campaigns]);
    await getPool().query('delete from public.memberships where id = any ($1::uuid[])', [made.memberships]);
  });

  async function person(db: Db, name: string): Promise<string> {
    const id = randomUUID();
    await db.query('insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())', [id, `${name}-${id.slice(0, 8)}@example.test`]);
    await db.query('insert into public.profiles (id, full_name) values ($1, $2)', [id, name]);
    return id;
  }

  async function staff(db: Db, role: string): Promise<string> {
    const id = await person(db, role);
    const { id: membership } = await one<{ id: string }>(db,
      `insert into public.memberships (user_id, org_id, roles) select $1, o.id, $2::public.member_role[] from public.organizations o where o.type = 'agency' returning id`,
      [id, `{${role}}`]);
    made.memberships.push(membership);
    return id;
  }

  async function clipper(db: Db): Promise<string> {
    const id = await person(db, 'clipper');
    await db.query(`insert into public.clipper_profiles (user_id, display_name, status) values ($1, 'Concurrent clipper', 'approved')`, [id]);
    return id;
  }

  /** `campaigns` running campaigns that take every platform, and `clippers` approved clippers in all of them, each with a verified YouTube account. */
  async function running(campaigns: number, clippers: number) {
    const built = await committed(async (db) => {
      const publisher = await person(db, 'publisher');
      const org = (await one<{ id: string }>(db, `insert into public.organizations (type, name_ar) values ('brand', 'Concurrency client') returning id`)).id;
      const campaignIds: string[] = [];
      for (let i = 0; i < campaigns; i += 1) {
        const { id } = await one<{ id: string }>(db,
          `insert into public.campaigns (org_id, title_ar, platforms, status, pricing_model, rate_per_1000, rewards_budget, fee_amount, requested_budget, starts_at, ends_at, current_terms_version)
           values ($1, 'Concurrency campaign', '{tiktok,instagram,youtube,snapchat,x}', 'active', 'cpm', 500, 2000000, 300000, 2500000, now() - interval '1 day', now() + interval '20 days', 1) returning id`, [org]);
        await db.query(`insert into public.campaign_terms_versions (campaign_id, version, body_ar, terms, published_by) values ($1, 1, 'The instructions', '{}', $2)`, [id, publisher]);
        campaignIds.push(id);
      }
      const people: Array<{ id: string; account: string }> = [];
      for (let i = 0; i < clippers; i += 1) {
        const id = await clipper(db);
        for (const campaign of campaignIds) await db.query('insert into public.campaign_participants (campaign_id, clipper_id, accepted_terms_version) values ($1, $2, 1)', [campaign, id]);
        const { id: account } = await one<{ id: string }>(db,
          `insert into public.social_accounts (clipper_id, platform, handle, verification, verified_at) values ($1, 'youtube', $2, 'manual', now()) returning id`,
          [id, `yt_${id.slice(0, 13)}`]);
        people.push({ id, account });
      }
      return { campaigns: campaignIds, clippers: people };
    });
    made.campaigns.push(...built.campaigns);
    return built;
  }

  /** One command in a session and a transaction of its own, committed. */
  function alone<T>(user: string, session: SessionOptions, sql: string, params: unknown[]): Promise<Outcome<T>> {
    return committed(async (db) => {
      await actAs(db, user, session);
      const { rows } = await db.query(`select ${sql} as value`, params);
      return { ok: true as const, value: rows[0]?.value as T };
    }).catch((error: Error & { detail?: string }) => ({ ok: false as const, code: error.message, detail: error.detail }));
  }

  it('BR-3.2 twenty clippers in two campaigns send equivalent forms of one clip together: exactly one clip exists', async () => {
    const { campaigns, clippers } = await running(2, 20);
    const id = youtubeId();
    const forms = clipLinks.filter(accepted).filter((row) => row.expect.key === 'E').map((row) => row.input.replaceAll(row.expect.videoId, id));
    expect(forms.length).toBeGreaterThanOrEqual(10);

    const results = await Promise.all(clippers.map((who, i) =>
      alone<Submitted>(who.id, {}, SUBMIT, [campaigns[i % 2], who.account, forms[i % forms.length]])));
    const won = results.filter((r) => r.ok);
    expect(won).toHaveLength(1);
    for (const lost of results.filter((r) => !r.ok)) expect(lost).toMatchObject({ code: 'CLIP_DUPLICATE', detail: '' });
    const { rows } = await getPool().query(`select id from public.clips where platform = 'youtube' and platform_video_id = $1`, [id]);
    expect(rows).toEqual([{ id: (won[0] as { value: Submitted }).value.clip_id }]);
    // The counters saw one clip, and the refused attempts used nobody's hourly limit.
    const stats = await getPool().query('select sum(clips_submitted)::int as n from public.campaign_stats where campaign_id = any ($1::uuid[])', [campaigns]);
    expect(stats.rows[0].n).toBe(1);
  });

  it('BR-3.2 a double click — the same clipper, the same address, twice together — leaves one clip, and the second answer says it is their own', async () => {
    const { campaigns, clippers } = await running(1, 1);
    const who = clippers[0]!;
    const link = `https://www.youtube.com/shorts/${youtubeId()}`;
    const results = await Promise.all(Array.from({ length: 6 }, () => alone<Submitted>(who.id, {}, SUBMIT, [campaigns[0], who.account, link])));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    for (const lost of results.filter((r) => !r.ok)) expect(lost).toMatchObject({ code: 'CLIP_DUPLICATE', detail: 'own' });
  });

  it('BR-3.4 a new version published while clips arrive: every clip that was taken carries the version its clipper accepted, the others are asked to accept first', async () => {
    const { campaigns, clippers } = await running(1, 12);
    const manager = await committed((db) => staff(db, 'campaign_manager'));
    const campaign = campaigns[0]!;
    const publish = alone<number>(manager, { aal: 'aal2' },
      `public.cmd_campaign_publish_terms($1, $2, null, '{}'::jsonb, 'a clearer rule about hashtags', null)`, [campaign, 'Use the attached episodes only, and add the hashtag.']);
    const [published, ...results] = await Promise.all([
      publish,
      ...clippers.map((who) => alone<Submitted>(who.id, {}, SUBMIT, [campaign, who.account, `https://youtu.be/${youtubeId()}`])),
    ]);
    expect(published).toEqual({ ok: true, value: 2 });
    for (const result of results) if (!result.ok) expect(result.code).toBe('TERMS_OUTDATED');
    const { rows } = await getPool().query('select terms_version, count(*)::int as n from public.clips where campaign_id = $1 group by 1', [campaign]);
    const taken = results.filter((r) => r.ok).length;
    expect(rows).toEqual(taken === 0 ? [] : [{ terms_version: 1, n: taken }]);
    // From here on, nobody submits under the old acceptance.
    const late = await alone(clippers[0]!.id, {}, SUBMIT, [campaign, clippers[0]!.account, `https://youtu.be/${youtubeId()}`]);
    expect(late).toMatchObject({ ok: false, code: 'TERMS_OUTDATED' });
  });

  it('BR-3.3 ten clippers claim the same handle together, in different cases: one holds it', async () => {
    const people = await committed(async (db) => {
      const ids: string[] = [];
      for (let i = 0; i < 10; i += 1) ids.push(await clipper(db));
      return ids;
    });
    const handle = `Race_${randomUUID().slice(0, 8)}`;
    const results = await Promise.all(people.map((who, i) =>
      alone<Added>(who, {}, ADD, ['x', i % 3 === 0 ? handle : i % 3 === 1 ? `@${handle.toLowerCase()}` : `https://x.com/${handle.toUpperCase()}`])));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    for (const lost of results.filter((r) => !r.ok)) expect(lost).toMatchObject({ code: 'ACCOUNT_TAKEN', detail: '' });
    const { rows } = await getPool().query(`select count(*)::int as n from public.social_accounts where platform = 'x' and lower(handle) = lower($1)`, [handle]);
    expect(rows[0].n).toBe(1);
  });

  it('O4 six clippers take over the same lapsed claim together: one holds the handle, and its first holder is told once', async () => {
    const handle = `lapsed_${randomUUID().slice(0, 8)}`;
    const { holder, people } = await committed(async (db) => {
      const first = await clipper(db);
      await db.query(`insert into public.social_accounts (clipper_id, platform, handle, verification_code, created_at) values ($1, 'x', $2, 'CM-000000', now() - interval '30 days')`, [first, handle]);
      const ids: string[] = [];
      for (let i = 0; i < 6; i += 1) ids.push(await clipper(db));
      return { holder: first, people: ids };
    });
    const results = await Promise.all(people.map((who) => alone<Added>(who, {}, ADD, ['x', handle])));
    const won = results.filter((r) => r.ok);
    expect(won).toHaveLength(1);
    for (const lost of results.filter((r) => !r.ok)) expect(lost).toMatchObject({ code: 'ACCOUNT_TAKEN' });
    const { rows } = await getPool().query(`select id, clipper_id from public.social_accounts where platform = 'x' and lower(handle) = $1`, [handle]);
    expect(rows).toEqual([{ id: (won[0] as { value: Added }).value.account_id, clipper_id: expect.any(String) }]);
    expect(people).toContain(rows[0].clipper_id);
    const told = await getPool().query(`select count(*)::int as n from public.notifications where user_id = $1 and kind = 'social_account.claim_lapsed'`, [holder]);
    expect(told.rows[0].n).toBe(1);
  });

  it('BR-3.3 two people answer the same check together, one yes and one no: one answer stands, the other is refused', async () => {
    const { reviewer, community, accounts } = await committed(async (db) => {
      const owner = await clipper(db);
      const ids: string[] = [];
      for (let i = 0; i < 5; i += 1) {
        ids.push((await one<{ id: string }>(db,
          `insert into public.social_accounts (clipper_id, platform, handle, verification_code, check_requested_at)
           values ($1, 'x', $2, 'CM-000000', now()) returning id`, [owner, `check_${randomUUID().slice(0, 8)}`])).id);
      }
      return { reviewer: await staff(db, 'reviewer'), community: await staff(db, 'community'), accounts: ids };
    });
    for (const account of accounts) {
      const results = await Promise.all([
        alone(reviewer, { aal: 'aal2' }, VERIFY, [account, true, null]),
        alone(community, { aal: 'aal2' }, VERIFY, [account, false, 'The code is not in the bio.']),
        alone(reviewer, { aal: 'aal2' }, VERIFY, [account, true, null]),
        alone(community, { aal: 'aal2' }, VERIFY, [account, false, 'The code is not in the bio.']),
      ]);
      expect(results.filter((r) => r.ok)).toHaveLength(1);
      for (const lost of results.filter((r) => !r.ok)) expect(lost).toMatchObject({ code: 'INVALID_STATE' });
      // One answer in the record and one notification, and the row agrees with it.
      const { rows: audit } = await getPool().query(`select action from public.audit_log where entity = 'social_accounts' and entity_id = $1`, [account]);
      expect(audit).toHaveLength(1);
      const row = await one<{ verification: string; check_note: string | null }>(getPool() as never, 'select verification::text, check_note from public.social_accounts where id = $1', [account]);
      expect(row).toEqual(audit[0].action === 'social_account.verified' ? { verification: 'manual', check_note: null } : { verification: 'unverified', check_note: 'The code is not in the bio.' });
    }
  });
});

afterAll(closePool);
