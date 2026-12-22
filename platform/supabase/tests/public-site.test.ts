// The public site's two forms (migration 0013): visitors' requests and the clipper's application.
import { afterAll, describe, expect, it } from 'vitest';
import type pg from 'pg';
import { closePool, one, rolledBack } from './helpers';
import { actAs, actAsAnon, actAsSystem, buildWorld, type SessionOptions, type World } from './world';

afterAll(closePool);

type Db = pg.PoolClient;

function inWorld(fn: (db: Db, world: World) => Promise<void>): Promise<void> {
  return rolledBack(async (db) => fn(db, await buildWorld(db)));
}

async function call<T = unknown>(
  db: Db,
  userId: string | null | 'system',
  sql: string,
  params: unknown[] = [],
  session: SessionOptions = {},
): Promise<{ ok: true; value: T } | { ok: false; code: string }> {
  await db.query('savepoint cmd');
  try {
    if (userId === 'system') await actAsSystem(db);
    else if (userId) await actAs(db, userId, session);
    else await actAsAnon(db);
    const { rows } = await db.query(`select ${sql} as value`, params);
    await actAsSystem(db);
    await db.query('release savepoint cmd');
    return { ok: true, value: rows[0]?.value as T };
  } catch (error) {
    await db.query('rollback to savepoint cmd');
    await actAsSystem(db);
    return { ok: false, code: (error as Error).message };
  }
}

const fails = (code: string | RegExp) => ({ ok: false, code: expect.stringMatching(code) });
const staff: SessionOptions = { aal: 'aal2' };
const submit = `public.cmd_submit_inquiry($1, $2, $3, $4, $5, $6::jsonb, $7)`;
const request = (over: Record<string, unknown> = {}, details: Record<string, unknown> = {}) => {
  const base = { kind: 'campaign', name: 'سارة العتيبي', email: 'Sara@Example.test', phone: '+966 500000000', org: 'قهوة سديم', locale: 'ar', ...over };
  return [base.kind, base.name, base.email, base.phone, base.org, JSON.stringify({ goal: 'نشر حلقات البودكاست', platforms: ['tiktok', 'youtube'], budget_range: '5k_20k', ...details }), base.locale];
};

describe('a visitor’s request', () => {
  it('is stored once, cleaned, and recorded in the audit log', async () => {
    await inWorld(async (db) => {
      const first = await call<string>(db, 'system', submit, request({}, { junk: 'dropped', content_url: 'https://example.test/show' }));
      expect(first.ok).toBe(true);
      const again = await call<string>(db, 'system', submit, request({}, { junk: 'other', content_url: 'https://example.test/show' }));
      expect(again).toEqual(first); // the same request sent twice is one request
      const row = await one<{ email: string; status: string; details: Record<string, unknown>; kind: string }>(
        db, `select email::text, status::text, details, kind::text from public.inquiries where id = $1`, [(first as { value: string }).value]);
      expect(row).toEqual({
        email: 'sara@example.test',
        status: 'new',
        kind: 'campaign',
        details: { goal: 'نشر حلقات البودكاست', platforms: ['tiktok', 'youtube'], budget_range: '5k_20k', content_url: 'https://example.test/show' },
      });
      const audit = await one<{ n: number }>(db, `select count(*)::int as n from public.audit_log where action = 'inquiry.received' and entity_id = $1`, [(first as { value: string }).value]);
      expect(audit.n).toBe(1);
    });
  });

  it('refuses what the form would refuse', async () => {
    await inWorld(async (db) => {
      const bad: unknown[][] = [
        request({ kind: 'sales' }),
        request({ email: 'not-an-email' }),
        request({ phone: 'call me' }),
        request({ name: '   ' }),
        request({ locale: 'fr' }),
        request({}, { goal: '' }),
        request({}, { platforms: ['myspace'] }),
        request({}, { platforms: 'tiktok' }),
        request({}, { budget_range: '1 riyal' }),
        request({}, { content_url: 'javascript:alert(1)' }),
        request({}, { goal: 'x'.repeat(1001) }),
        request({ kind: 'contact' }), // a message needs a body
      ];
      for (const params of bad) expect(await call(db, 'system', submit, params)).toEqual(fails('VALIDATION_FAILED'));
      expect((await call(db, 'system', submit, request({ kind: 'contact', phone: null, org: null }, { message: 'سؤال عن الانضمام' }))).ok).toBe(true);
    });
  });

  it('cannot be written from a browser session, signed in or not', async () => {
    await inWorld(async (db, world) => {
      expect(await call(db, null, submit, request())).toEqual(fails(/permission denied/));
      expect(await call(db, world.users.ownerA, submit, request())).toEqual(fails(/permission denied/));
      expect(await call(db, world.users.owner, submit, request(), staff)).toEqual(fails(/permission denied/));
      await actAs(db, world.users.owner, staff);
      await db.query('savepoint w');
      await expect(db.query(`insert into public.inquiries (kind, full_name, email) values ('contact', 'x', 'x@example.test')`)).rejects.toThrow(/permission denied/);
      await db.query('rollback to w');
      await expect(db.query(`update public.inquiries set status = 'closed'`)).rejects.toThrow(/permission denied/);
      await db.query('rollback to w');
      await actAsSystem(db);
    });
  });

  it('is followed up by the owner, a campaign manager or community — and by nobody else', async () => {
    await inWorld(async (db, world) => {
      const id = (await call<string>(db, 'system', submit, request()) as { value: string }).value;
      const update = `public.cmd_update_inquiry($1, $2, $3)`;
      for (const who of ['reviewer', 'finance', 'ownerA', 'clipperX'] as const) {
        expect(await call(db, world.users[who], update, [id, 'closed', null], staff)).toEqual(fails('NOT_FOUND'));
      }
      expect(await call(db, world.users.manager, update, [id, 'closed', null])).toEqual(fails(/NOT_FOUND|UNAUTHENTICATED/)); // no second step
      expect(await call(db, world.users.manager, update, [id, 'done', null], staff)).toEqual(fails('VALIDATION_FAILED'));
      expect((await call(db, world.users.manager, update, [id, 'in_progress', 'اتصلنا بها'], staff)).ok).toBe(true);
      const row = await one<{ status: string; note: string; handled_by: string }>(db, `select status::text, note, handled_by from public.inquiries where id = $1`, [id]);
      expect(row).toEqual({ status: 'in_progress', note: 'اتصلنا بها', handled_by: world.users.manager });
      expect((await call(db, world.users.community, update, [id, 'new', null], staff)).ok).toBe(true);
      const reopened = await one<{ handled_by: string | null; note: string }>(db, `select handled_by, note from public.inquiries where id = $1`, [id]);
      expect(reopened).toEqual({ handled_by: null, note: 'اتصلنا بها' });
    });
  });
});

describe('the clipper’s application', () => {
  const apply = `public.cmd_submit_clipper_application($1, $2, $3, $4, $5::jsonb, $6::text[], $7, $8)`;
  const form = (over: Record<string, unknown> = {}) => {
    const f = { name: 'نواف', country: 'SA', city: 'الرياض', bio: 'أقصّ حلقات البودكاست', accounts: [{ platform: 'tiktok', handle: '@nawaf.clips' }], links: ['https://example.test/clip1', '  '], age: true, terms: true, ...over };
    return [f.name, f.country, f.city, f.bio, JSON.stringify(f.accounts), f.links, f.age, f.terms];
  };

  it('saves the details, and a second send corrects the pending application instead of adding one', async () => {
    await inWorld(async (db, world) => {
      const z = world.users.applicantZ;
      await db.query(`delete from public.clipper_applications where user_id = $1`, [z]);
      const first = await call<string>(db, z, apply, form());
      expect(first.ok).toBe(true);
      const second = await call<string>(db, z, apply, form({ city: 'جدة', links: ['https://example.test/clip2'] }));
      expect(second).toEqual(first);
      const row = await one<{ n: number; links: string[]; answers: { accounts: unknown; min_age_declared: number }; city: string; display_name: string }>(
        db,
        `select (select count(*)::int from public.clipper_applications where user_id = $1) as n, a.sample_links as links, a.answers,
                c.city, c.display_name
           from public.clipper_applications a join public.clipper_profiles c using (user_id) where a.user_id = $1`, [z]);
      expect(row.n).toBe(1);
      expect(row.links).toEqual(['https://example.test/clip2']);
      expect(row.answers.accounts).toEqual([{ platform: 'tiktok', handle: 'nawaf.clips' }]);
      expect(row.answers.min_age_declared).toBe(18);
      expect([row.city, row.display_name]).toEqual(['جدة', 'نواف']);
    });
  });

  it('needs the age declaration, the terms, an account and a sample', async () => {
    await inWorld(async (db, world) => {
      const z = world.users.applicantZ;
      const bad = [
        form({ age: false }),
        form({ terms: false }),
        form({ accounts: [] }),
        form({ accounts: [{ platform: 'myspace', handle: 'a' }] }),
        form({ accounts: [{ platform: 'tiktok', handle: 'has space' }] }),
        form({ links: [] }),
        form({ links: ['ftp://example.test/x'] }),
        form({ links: ['https://example.test/1', 'https://example.test/2', 'https://example.test/3', 'https://example.test/4'] }),
        form({ name: '' }),
        form({ bio: 'x'.repeat(601) }),
      ];
      for (const params of bad) expect(await call(db, z, apply, params)).toEqual(fails('VALIDATION_FAILED'));
    });
  });

  it('is for applicants only: not for approved clippers, brands, staff or visitors', async () => {
    await inWorld(async (db, world) => {
      expect(await call(db, world.users.clipperX, apply, form())).toEqual(fails('FORBIDDEN'));
      expect(await call(db, world.users.ownerA, apply, form())).toEqual(fails('NOT_FOUND'));
      expect(await call(db, world.users.owner, apply, form(), staff)).toEqual(fails('NOT_FOUND'));
      expect(await call(db, null, apply, form())).toEqual(fails(/permission denied|UNAUTHENTICATED/));
    });
  });

  it('uses the minimum age from settings', async () => {
    await inWorld(async (db, world) => {
      await db.query(`update public.settings set value = '21' where key = 'clipper_min_age'`);
      const options = await call<{ min_age: number; platforms: string[] }>(db, world.users.applicantZ, `public.clipper_application_options()`);
      expect(options).toEqual({ ok: true, value: { min_age: 21, platforms: ['tiktok', 'instagram', 'youtube', 'snapchat', 'x'] } });
    });
  });
});
