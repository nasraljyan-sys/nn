import { appendFileSync } from 'node:fs';
const log = (...a: unknown[]) => appendFileSync('<scratch>/m5/review/out.txt', a.map((x) => typeof x === 'string' ? x : JSON.stringify(x)).join(' ') + '\n');
import { afterAll, describe, expect, it } from 'vitest';
import { closePool, rolledBack, one } from '/home/user/nn/platform/supabase/tests/helpers';
import { actAs, actAsSystem, buildWorld, type World } from '/home/user/nn/platform/supabase/tests/world';

const STAFF = ['owner', 'manager', 'reviewer', 'finance', 'community'];
async function call(db: any, world: World, who: string, sql: string, params: unknown[] = []) {
  await db.query('savepoint c');
  try {
    await actAs(db, (world.users as any)[who] ?? who, STAFF.includes(who) ? { aal: 'aal2' } : {});
    const { rows } = await db.query(sql.startsWith('select') ? sql : `select ${sql} as value`, params);
    await actAsSystem(db); await db.query('release savepoint c');
    return { ok: true, rows };
  } catch (e: any) {
    await db.query('rollback to savepoint c'); await actAsSystem(db);
    return { ok: false, code: e.message, detail: e.detail, sqlstate: e.code };
  }
}
async function scene(db: any, world: World) {
  const a = await call(db, world, 'clipperX', `public.cmd_social_account_add('tiktok', 'rayan.clips', 'consent-v1')`);
  const account = (a as any).rows[0].value.account_id;
  await call(db, world, 'clipperX', 'public.cmd_social_account_request_check($1)', [account]);
  await call(db, world, 'reviewer', 'public.cmd_social_account_verify($1, true, null)', [account]);
  let n = 0;
  const submit = async () => {
    const r: any = await call(db, world, 'clipperX', 'public.cmd_clip_submit($1,$2,$3)', [world.campaigns.A, account, `https://www.tiktok.com/@rayan.clips/video/73012345678${String(90_000_000 + ++n)}`]);
    if (!r.ok) throw new Error(JSON.stringify(r));
    return r.rows[0].value.clip_id as string;
  };
  return { account, submit };
}
afterAll(closePool);

describe('probes', () => {
  it('P1 internal functions as a clipper', () => rolledBack(async (db) => {
    const world = await buildWorld(db);
    const { submit } = await scene(db, world);
    const clip = await submit();
    log('P1 transition', await call(db, world, 'clipperX', `internal.clip_transition($1, 'approved')`, [clip]));
    log('P1 run_due', await call(db, world, 'clipperX', `internal.clips_run_due()`));
    log('P1 cmd_run_due_clips', await call(db, world, 'clipperX', `public.cmd_run_due_clips()`));
    log('P1 hidden col', await call(db, world, 'clipperX', `select review_started_by from public.clips`));
    log('P1 whole row', await call(db, world, 'clipperX', `select to_jsonb(k) from public.clips k`));
    log('P1 filter', await call(db, world, 'clipperX', `select id from public.clips where review_started_by is not null`));
    log('P1 reviews', await call(db, world, 'clipperX', `select * from public.clip_reviews`));
    log('P1 snapshots (who recorded)', await call(db, world, 'clipperX', `select recorded_by from public.view_snapshots`));
    log('P1 snapshots brand', await call(db, world, 'ownerA', `select recorded_by from public.view_snapshots`));
  }));

  it('P2 a clipper who is also the client\'s member gives the client opinion on their own clip', () => rolledBack(async (db) => {
    const world = await buildWorld(db);
    const { submit } = await scene(db, world);
    await db.query('update public.campaigns set client_can_review = true where id = $1', [world.campaigns.A]);
    const clip = await submit();
    const email = (await one<any>(db, 'select email from auth.users where id = $1', [world.users.clipperX])).email;
    const inv: any = await call(db, world, 'ownerA', `public.cmd_invite_member($1, $2, '{brand_member}'::public.member_role[], '{"review_clips": true}'::jsonb)`, [world.orgs.A, email]);
    log('P2 invite', JSON.stringify(inv).slice(0, 300));
    const token = inv.rows?.[0]?.value?.token ?? inv.rows?.[0]?.value;
    const acc = await call(db, world, 'clipperX', `public.cmd_accept_invite($1, $2)`, [typeof token === 'string' ? token : token?.token, 'Rayan']);
    log('P2 accept', JSON.stringify(acc).slice(0, 300));
    log('P2 own opinion', await call(db, world, 'clipperX', `public.cmd_clip_client_review($1, 'approve', null, null)`, [clip]));
    log('P2 queue', JSON.stringify((await call(db, world, 'reviewer', `select clip_id, opinion from public.clip_review_queue('waiting', null, null)`) as any).rows));
    log('P2 reviews', (await db.query(`select reviewer_id = $2 as by_the_clipper, reviewer_side, decision from public.clip_reviews where clip_id = $1`, [clip, world.users.clipperX])).rows);
  }));

  it('P3 a suspend row (Module 6 will write them) in clip_detail for the clipper', () => rolledBack(async (db) => {
    const world = await buildWorld(db);
    const { submit } = await scene(db, world);
    const clip = await submit();
    await call(db, world, 'reviewer', `public.cmd_clip_review($1, 'approve', null, null)`, [clip]);
    await db.query(`insert into public.clip_reviews (clip_id, reviewer_id, reviewer_side, decision, note) values ($1, $2, 'agency', 'suspend', 'internal: views from a bot farm, signal F-12')`, [clip, world.users.reviewer]);
    const d: any = await call(db, world, 'clipperX', `public.clip_detail($1)`, [clip]);
    log('P3', JSON.stringify(d.rows[0].value.rounds));
  }));
});
