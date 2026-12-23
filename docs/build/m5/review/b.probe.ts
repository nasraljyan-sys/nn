import { appendFileSync } from 'node:fs';
import { afterAll, describe, it } from 'vitest';
import { closePool, rolledBack, one } from '/home/user/nn/platform/supabase/tests/helpers';
import { actAs, actAsSystem, buildWorld, type World } from '/home/user/nn/platform/supabase/tests/world';
const log = (...a: unknown[]) => appendFileSync('<scratch>/m5/review/out-b.txt', a.map((x) => typeof x === 'string' ? x : JSON.stringify(x)).join(' ') + '\n');
const STAFF = ['owner', 'manager', 'reviewer', 'finance', 'community'];
async function call(db: any, world: World, who: string, sql: string, params: unknown[] = []) {
  await db.query('savepoint c');
  try {
    await actAs(db, (world.users as any)[who] ?? who, STAFF.includes(who) ? { aal: 'aal2' } : {});
    const { rows } = await db.query(sql.startsWith('select') ? sql : `select ${sql} as value`, params);
    await actAsSystem(db); await db.query('release savepoint c');
    return { ok: true, rows } as any;
  } catch (e: any) {
    await db.query('rollback to savepoint c'); await actAsSystem(db);
    return { ok: false, code: e.message, detail: e.detail, sqlstate: e.code } as any;
  }
}
afterAll(closePool);
describe('probes b', () => {
  it('Q4 a client member who is an approved clipper joins the client\'s own campaign, submits, and gives the client opinion; a reviewer who is a client member gives the client opinion and decides', () => rolledBack(async (db) => {
    const world = await buildWorld(db);
    await db.query('update public.campaigns set client_can_review = true where id = $1', [world.campaigns.A]);
    // clipperY (approved, not in campaign A) is invited into client A by its owner, through the commands.
    const emailY = (await one<any>(db, 'select email from auth.users where id = $1', [world.users.clipperY])).email;
    const inv = await call(db, world, 'ownerA', `public.cmd_invite_member($1, $2, '{brand_member}'::public.member_role[], '{"review_clips": true}'::jsonb)`, [world.orgs.A, emailY]);
    log('Q4 accept', (await call(db, world, 'clipperY', `public.cmd_accept_invite($1, $2)`, [inv.rows[0].value.token, 'Y'])).ok);
    log('Q4 join own client campaign', await call(db, world, 'clipperY', `public.cmd_campaign_join($1, 1)`, [world.campaigns.A]));
    const a = await call(db, world, 'clipperY', `public.cmd_social_account_add('tiktok', 'why.clips', 'consent-v1')`);
    const account = a.rows[0].value.account_id;
    await call(db, world, 'clipperY', 'public.cmd_social_account_request_check($1)', [account]);
    await call(db, world, 'reviewer', 'public.cmd_social_account_verify($1, true, null)', [account]);
    const s = await call(db, world, 'clipperY', 'public.cmd_clip_submit($1,$2,$3)', [world.campaigns.A, account, 'https://www.tiktok.com/@why.clips/video/7301234567890000001']);
    log('Q4 submit', s.ok, s.code);
    const clip = s.rows[0].value.clip_id;
    log('Q4 own opinion approve', await call(db, world, 'clipperY', `public.cmd_clip_client_review($1, 'approve', null, null)`, [clip]));
    // … and rejects a competitor's clip in the same campaign, as "the client".
    log('Q4 competitor clip opinion', await call(db, world, 'clipperY', `public.cmd_clip_client_review($1, 'reject', 'R4', 'A copy of another clip.')`, [world.clips.X]));
    log('Q4 reads competitors', (await call(db, world, 'clipperY', `select handle, status, reason_code from public.brand_clips($1, 'all', null)`, [world.orgs.A])).rows);
    log('Q4 queue as reviewer', (await call(db, world, 'reviewer', `select clip_id = $1 as own_clip, opinion from public.clip_review_queue('waiting', $2, null)`, [clip, world.campaigns.A])).rows);

    // A reviewer invited into the client.
    const emailR = (await one<any>(db, 'select email from auth.users where id = $1', [world.users.reviewer])).email;
    const inv2 = await call(db, world, 'ownerA', `public.cmd_invite_member($1, $2, '{brand_member}'::public.member_role[], '{"review_clips": true}'::jsonb)`, [world.orgs.A, emailR]);
    log('Q4 reviewer invited', inv2.ok, inv2.code);
    if (inv2.ok) {
      log('Q4 reviewer accepts', (await call(db, world, 'reviewer', `public.cmd_accept_invite($1, $2)`, [inv2.rows[0].value.token, 'R'])).ok);
      log('Q4 reviewer gives the client opinion', await call(db, world, 'reviewer', `public.cmd_clip_client_review($1, 'approve', null, null)`, [clip]));
      log('Q4 reviewer decides', await call(db, world, 'reviewer', `public.cmd_clip_review($1, 'approve', null, null)`, [clip]));
      log('Q4 rows', (await db.query(`select (select label from test_world.labels l where l.id = r.reviewer_id) who, reviewer_side, decision from public.clip_reviews r where clip_id = $1 order by at`, [clip])).rows);
    }
  }));
  it('Q5 what a client member and the clipper read directly of the new columns', () => rolledBack(async (db) => {
    const world = await buildWorld(db);
    log('Q5 memberA', (await call(db, world, 'memberA', `select clipper_id, social_account_id, link_named_account, review_started_at, resubmission_count, fix_deadline from public.clips`)).rows);
  }));
});
