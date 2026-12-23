// Accounts, teams, invitations, sessions and request limits (migration 0012).
// Each command is called the way the application calls it: as a signed-in user.
import { afterAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import { closePool, committed, getPool, one, rolledBack } from './helpers';
import { actAs, actAsAnon, actAsSystem, buildWorld, type SessionOptions, type World } from './world';

afterAll(closePool);

type Db = pg.PoolClient;

/** Runs `fn` in a world that is thrown away afterwards. */
function inWorld(fn: (db: Db, world: World) => Promise<void>): Promise<void> {
  return rolledBack(async (db) => fn(db, await buildWorld(db)));
}

/** Calls a command as `userId` and returns its result, or the error code it raised. */
async function call<T = unknown>(
  db: Db,
  userId: string | null,
  sql: string,
  params: unknown[] = [],
  session: SessionOptions = {},
): Promise<{ ok: true; value: T } | { ok: false; code: string }> {
  await db.query('savepoint cmd');
  try {
    if (userId) await actAs(db, userId, session);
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

async function newAccount(db: Db, options: { confirmed?: boolean } = {}): Promise<{ id: string; email: string }> {
  const id = randomUUID();
  const email = `new-${id.slice(0, 8)}@example.test`;
  await db.query('insert into auth.users (id, email, email_confirmed_at) values ($1, $2, $3)', [
    id,
    email,
    options.confirmed === false ? null : new Date(),
  ]);
  return { id, email };
}

describe('sign-up', () => {
  it('creates a brand with its owner, once', async () => {
    await inWorld(async (db) => {
      const account = await newAccount(db);
      const first = await call<{ brands: Array<{ roles: string[]; name_ar: string }>; has_profile: boolean }>(
        db, account.id, `public.cmd_complete_signup('brand', $1, $2, 'ar')`, ['  سارة   العتيبي ', 'قهوة سديم']);
      expect(first.ok).toBe(true);
      if (!first.ok) return;
      expect(first.value.has_profile).toBe(true);
      expect(first.value.brands).toHaveLength(1);
      expect(first.value.brands[0]).toMatchObject({ roles: ['brand_owner'], name_ar: 'قهوة سديم' });
      const profile = await one<{ full_name: string }>(db, 'select full_name from public.profiles where id = $1', [account.id]);
      expect(profile.full_name).toBe('سارة العتيبي'); // spaces tidied

      // Calling it again, even asking for something else, changes nothing.
      const again = await call(db, account.id, `public.cmd_complete_signup('clipper', 'Someone Else', null, 'en')`);
      expect(again.ok).toBe(true);
      const counts = await one<{ orgs: number; clippers: number }>(
        db,
        `select (select count(*)::int from public.memberships where user_id = $1) as orgs,
                (select count(*)::int from public.clipper_profiles where user_id = $1) as clippers`,
        [account.id],
      );
      expect(counts).toEqual({ orgs: 1, clippers: 0 });
      const audit = await one<{ n: number }>(db, `select count(*)::int as n from public.audit_log where action = 'account.brand_created' and actor_id = $1`, [account.id]);
      expect(audit.n).toBe(1);
    });
  });

  it('creates a clipper in status "applied", never approved', async () => {
    await inWorld(async (db) => {
      const account = await newAccount(db);
      const result = await call<{ clipper: { status: string }; brands: unknown[] }>(
        db, account.id, `public.cmd_complete_signup('clipper', 'Rayan', null, 'ar')`);
      expect(result).toMatchObject({ ok: true, value: { clipper: { status: 'applied' }, brands: [] } });
    });
  });

  it('refuses an unconfirmed email, a missing session, and bad input', async () => {
    await inWorld(async (db) => {
      const unconfirmed = await newAccount(db, { confirmed: false });
      expect(await call(db, unconfirmed.id, `public.cmd_complete_signup('brand', 'A', 'B', 'ar')`)).toEqual(fails('EMAIL_NOT_CONFIRMED'));
      expect(await call(db, null, `public.cmd_complete_signup('brand', 'A', 'B', 'ar')`)).toEqual(fails(/permission denied/));

      const account = await newAccount(db);
      for (const [kind, name, org, locale] of [
        ['agency', 'A', 'B', 'ar'],
        ['brand', '   ', 'B', 'ar'],
        ['brand', 'A', null, 'ar'],
        ['brand', 'A', 'B', 'fr'],
        ['brand', 'x'.repeat(121), 'B', 'ar'],
      ]) {
        expect(await call(db, account.id, 'public.cmd_complete_signup($1, $2, $3, $4)', [kind, name, org, locale]), `${kind}/${name}/${org}/${locale}`).toEqual(fails('VALIDATION_FAILED'));
      }
      expect((await one<{ n: number }>(db, 'select count(*)::int as n from public.profiles where id = $1', [account.id])).n).toBe(0);
    });
  });

  it('closes clipper sign-up when the setting says invitation only', async () => {
    await inWorld(async (db) => {
      await db.query(`update public.settings set value = '"invite"' where key = 'clipper_signup'`);
      const account = await newAccount(db);
      expect(await call(db, account.id, `public.cmd_complete_signup('clipper', 'Rayan', null, 'ar')`)).toEqual(fails('SIGNUP_CLOSED'));
      expect((await call(db, account.id, `public.cmd_complete_signup('brand', 'Rayan', 'Brand', 'ar')`)).ok).toBe(true);
    });
  });

  it('keeps agency staff and clippers apart (BR-1.3)', async () => {
    await inWorld(async (db, world) => {
      await db.query('savepoint s');
      await expect(
        db.query(`insert into public.clipper_profiles (user_id, display_name) values ($1, 'x')`, [world.users.reviewer]),
      ).rejects.toThrow('STAFF_CANNOT_BE_CLIPPER');
      await db.query('rollback to s');
      await expect(
        db.query(`insert into public.memberships (user_id, org_id, roles) values ($1, $2, '{reviewer}')`, [world.users.clipperX, world.orgs.agency]),
      ).rejects.toThrow('CLIPPER_CANNOT_BE_STAFF');
    });
  });
});

describe('invitations', () => {
  const invite = (db: Db, by: string, org: string, email: string, roles: string, permissions = '{}', session: SessionOptions = {}) =>
    call<{ token: string; invitation_id: string }>(
      db, by, 'public.cmd_invite_member($1, $2, $3::public.member_role[], $4::jsonb)', [org, email, roles, permissions], session);

  it('lets a brand owner invite, and the invited person join with the one-time token', async () => {
    await inWorld(async (db, world) => {
      const guest = await newAccount(db);
      const sent = await invite(db, world.users.ownerA, world.orgs.A, guest.email.toUpperCase(), '{brand_member}', '{"review_clips": true}');
      expect(sent.ok).toBe(true);
      if (!sent.ok) return;
      expect(sent.value.token).toMatch(/^[0-9a-f]{64}$/);

      // Only a hash is stored: the token itself appears nowhere in the database.
      const stored = await one<{ token_hash: string }>(db, 'select token_hash from public.invitations where id = $1', [sent.value.invitation_id]);
      expect(stored.token_hash).not.toBe(sent.value.token);
      const dump = await one<{ text: string }>(db, `select (select json_agg(i)::text from public.invitations i) || (select json_agg(a)::text from public.audit_log a) as text`);
      expect(dump.text).not.toContain(sent.value.token);

      // The page shown before signing in.
      const preview = await call<{ email: string; org_name_ar: string }>(db, null, 'public.invite_preview($1)', [sent.value.token]);
      expect(preview).toMatchObject({ ok: true, value: { email: guest.email, org_name_ar: 'العلامة أ' } });
      expect(await call(db, null, 'public.invite_preview($1)', ['f'.repeat(64)])).toEqual({ ok: true, value: null });

      const accepted = await call<{ brands: Array<{ org_id: string; roles: string[]; permissions: object }> }>(
        db, guest.id, 'public.cmd_accept_invite($1, $2)', [sent.value.token, 'Guest Member']);
      expect(accepted).toMatchObject({
        ok: true,
        value: { brands: [{ org_id: world.orgs.A, roles: ['brand_member'], permissions: { review_clips: true } }] },
      });

      // Used once: neither the same person nor anyone else can use it again.
      expect(await call(db, guest.id, 'public.cmd_accept_invite($1, $2)', [sent.value.token, 'Guest'])).toEqual(fails('INVITE_INVALID'));
      expect(await call(db, null, 'public.invite_preview($1)', [sent.value.token])).toEqual({ ok: true, value: null });
    });
  });

  it('ties an invitation to its email address and its expiry', async () => {
    await inWorld(async (db, world) => {
      const guest = await newAccount(db);
      const other = await newAccount(db);
      const sent = await invite(db, world.users.ownerA, world.orgs.A, guest.email, '{brand_member}');
      if (!sent.ok) throw new Error(sent.code);

      expect(await call(db, other.id, 'public.cmd_accept_invite($1, $2)', [sent.value.token, 'Other'])).toEqual(fails('INVITE_EMAIL_MISMATCH'));
      expect(await call(db, world.users.clipperX, 'public.cmd_accept_invite($1, $2)', [sent.value.token, 'X'])).toEqual(fails('INVITE_EMAIL_MISMATCH'));
      expect(await call(db, guest.id, 'public.cmd_accept_invite($1, $2)', ['0'.repeat(64), 'Guest'])).toEqual(fails('INVITE_INVALID'));
      expect(await call(db, guest.id, 'public.cmd_accept_invite($1, null)', [sent.value.token])).toEqual(fails('VALIDATION_FAILED')); // new person, no name

      await db.query(`update public.invitations set expires_at = now() - interval '1 second' where id = $1`, [sent.value.invitation_id]);
      expect(await call(db, guest.id, 'public.cmd_accept_invite($1, $2)', [sent.value.token, 'Guest'])).toEqual(fails('INVITE_INVALID'));
      expect((await one<{ n: number }>(db, 'select count(*)::int as n from public.memberships where user_id = $1', [guest.id])).n).toBe(0);
    });
  });

  it('replaces an earlier pending invitation, and can be revoked', async () => {
    await inWorld(async (db, world) => {
      const guest = await newAccount(db);
      const first = await invite(db, world.users.ownerA, world.orgs.A, guest.email, '{brand_member}');
      const second = await invite(db, world.users.ownerA, world.orgs.A, guest.email, '{brand_member}');
      if (!first.ok || !second.ok) throw new Error('invite failed');
      expect(await call(db, guest.id, 'public.cmd_accept_invite($1, $2)', [first.value.token, 'G'])).toEqual(fails('INVITE_INVALID'));

      expect(await call(db, world.users.memberA, 'public.cmd_revoke_invite($1)', [second.value.invitation_id])).toEqual(fails('FORBIDDEN'));
      expect(await call(db, world.users.ownerB, 'public.cmd_revoke_invite($1)', [second.value.invitation_id])).toEqual(fails('NOT_FOUND'));
      expect((await call(db, world.users.ownerA, 'public.cmd_revoke_invite($1)', [second.value.invitation_id])).ok).toBe(true);
      expect(await call(db, guest.id, 'public.cmd_accept_invite($1, $2)', [second.value.token, 'G'])).toEqual(fails('INVITE_INVALID'));
    });
  });

  it('decides who may invite into a brand', async () => {
    await inWorld(async (db, world) => {
      const email = () => `guest-${randomUUID().slice(0, 8)}@example.test`;
      const A = world.orgs.A;
      // Not a member: the organisation does not exist for them.
      expect(await invite(db, world.users.ownerB, A, email(), '{brand_member}')).toEqual(fails('NOT_FOUND'));
      expect(await invite(db, world.users.clipperX, A, email(), '{brand_member}')).toEqual(fails('NOT_FOUND'));
      expect(await invite(db, world.users.outsider, A, email(), '{brand_member}')).toEqual(fails('UNAUTHENTICATED'));
      // Members without the permission, and a suspended member who had it.
      expect(await invite(db, world.users.memberA, A, email(), '{brand_member}')).toEqual(fails('FORBIDDEN'));
      expect(await invite(db, world.users.suspendedA, A, email(), '{brand_member}')).toEqual(fails('UNAUTHENTICATED'));
      // A delegate invites plain members only, and cannot hand out what they do not hold.
      expect((await invite(db, world.users.teamA, A, email(), '{brand_member}', '{"manage_team": true}')).ok).toBe(true);
      expect(await invite(db, world.users.teamA, A, email(), '{brand_owner}')).toEqual(fails('FORBIDDEN'));
      expect(await invite(db, world.users.teamA, A, email(), '{brand_member}', '{"view_billing": true}')).toEqual(fails('FORBIDDEN'));
      // The agency acts on behalf of a client (D3): owner and campaign manager, with the second step.
      expect((await invite(db, world.users.manager, A, email(), '{brand_owner}', '{}', staff)).ok).toBe(true);
      expect(await invite(db, world.users.manager, A, email(), '{brand_owner}', '{}', { aal: 'aal1' })).toEqual(fails('NOT_FOUND'));
      expect(await invite(db, world.users.finance, A, email(), '{brand_member}', '{}', staff)).toEqual(fails('FORBIDDEN'));
      // Roles and permissions must make sense for a brand.
      expect(await invite(db, world.users.ownerA, A, email(), '{reviewer}')).toEqual(fails('ROLE_ORG_MISMATCH'));
      expect(await invite(db, world.users.ownerA, A, email(), '{}')).toEqual(fails('VALIDATION_FAILED'));
      expect(await invite(db, world.users.ownerA, A, email(), '{brand_member}', '{"delete_everything": true}')).toEqual(fails('VALIDATION_FAILED'));
      expect(await invite(db, world.users.ownerA, A, 'not-an-email', '{brand_member}')).toEqual(fails('VALIDATION_FAILED'));
      const existing = await one<{ email: string }>(db, 'select email from auth.users where id = $1', [world.users.memberA]);
      expect(await invite(db, world.users.ownerA, A, existing.email, '{brand_member}')).toEqual(fails('ALREADY_MEMBER'));
    });
  });

  it('lets only the agency owner build the agency team — with the second step and a recent sign-in', async () => {
    await inWorld(async (db, world) => {
      const org = world.orgs.agency;
      const guest = await newAccount(db);
      expect(await invite(db, world.users.manager, org, guest.email, '{reviewer}', '{}', staff)).toEqual(fails('FORBIDDEN'));
      expect(await invite(db, world.users.ownerA, org, guest.email, '{reviewer}')).toEqual(fails('FORBIDDEN'));
      expect(await invite(db, world.users.owner, org, guest.email, '{reviewer}', '{}', { aal: 'aal1' })).toEqual(fails('FORBIDDEN'));
      expect(await invite(db, world.users.owner, org, guest.email, '{reviewer}', '{}', { aal: 'aal2', authAgeSeconds: 16 * 60 })).toEqual(fails('REAUTH_REQUIRED'));
      expect(await invite(db, world.users.owner, org, guest.email, '{brand_member}', '{}', staff)).toEqual(fails('ROLE_ORG_MISMATCH'));
      expect(await invite(db, world.users.owner, org, guest.email, '{reviewer}', '{"view_billing": true}', staff)).toEqual(fails('VALIDATION_FAILED'));

      const clipperEmail = await one<{ email: string }>(db, 'select email from auth.users where id = $1', [world.users.clipperX]);
      expect(await invite(db, world.users.owner, org, clipperEmail.email, '{reviewer}', '{}', staff)).toEqual(fails('CLIPPER_CANNOT_BE_STAFF'));

      const sent = await invite(db, world.users.owner, org, guest.email, '{reviewer,finance}', '{}', staff);
      expect(sent.ok).toBe(true);
      if (!sent.ok) return;
      const accepted = await call<{ agency_roles: string[]; mfa_required: boolean }>(
        db, guest.id, 'public.cmd_accept_invite($1, $2)', [sent.value.token, 'New Reviewer']);
      // They hold the roles, and are told the second step is still required before anything opens.
      expect(accepted).toMatchObject({ ok: true, value: { agency_roles: ['reviewer', 'finance'], mfa_required: true } });
    });
  });
});

describe('team changes', () => {
  it('lets the brand owner change and remove members, and nobody else', async () => {
    await inWorld(async (db, world) => {
      const target = world.memberships.memberA!;
      for (const who of ['memberA', 'teamA', 'ownerB', 'clipperX'] as const) {
        const result = await call(db, world.users[who], `public.cmd_update_member($1, '{brand_member}', '{"view_billing": true}')`, [target]);
        expect(result.ok, who).toBe(false);
        expect((await call(db, world.users[who], 'public.cmd_remove_member($1)', [target])).ok, who).toBe(false);
      }
      expect((await call(db, world.users.ownerA, `public.cmd_update_member($1, '{brand_member}', '{"view_billing": true}')`, [target])).ok).toBe(true);
      const audit = await one<{ before: object; after: object }>(
        db, `select before, after from public.audit_log where action = 'team.member_updated' and entity_id = $1`, [target]);
      expect(audit).toEqual({
        before: { roles: ['brand_member'], permissions: {} },
        after: { roles: ['brand_member'], permissions: { view_billing: true } },
      });

      expect((await call(db, world.users.ownerA, 'public.cmd_remove_member($1)', [target])).ok).toBe(true);
      expect((await one<{ n: number }>(db, 'select count(*)::int as n from public.memberships where id = $1', [target])).n).toBe(0);
      expect(await call(db, world.users.ownerA, 'public.cmd_remove_member($1)', [target])).toEqual(fails('NOT_FOUND'));
    });
  });

  it('never leaves an organisation without an owner', async () => {
    await inWorld(async (db, world) => {
      const ownerA = world.memberships.ownerA!;
      expect(await call(db, world.users.ownerA, 'public.cmd_remove_member($1)', [ownerA])).toEqual(fails('LAST_OWNER'));
      expect(await call(db, world.users.ownerA, `public.cmd_update_member($1, '{brand_member}', '{}')`, [ownerA])).toEqual(fails('LAST_OWNER'));
      // The agency cannot remove a client's only owner either.
      expect(await call(db, world.users.manager, 'public.cmd_remove_member($1)', [ownerA], staff)).toEqual(fails('LAST_OWNER'));
      const agencyOwner = world.memberships.owner!;
      expect(await call(db, world.users.owner, 'public.cmd_remove_member($1)', [agencyOwner], staff)).toEqual(fails('LAST_OWNER'));

      // With a second owner in place, the first may step down.
      expect((await call(db, world.users.ownerA, `public.cmd_update_member($1, '{brand_owner}', '{}')`, [world.memberships.teamA])).ok).toBe(true);
      expect((await call(db, world.users.ownerA, `public.cmd_update_member($1, '{brand_member}', '{}')`, [ownerA])).ok).toBe(true);
    });
  });

  it('guards agency roles: owner only, second step, recent sign-in', async () => {
    await inWorld(async (db, world) => {
      const reviewer = world.memberships.reviewer!;
      const promote = `public.cmd_update_member($1, '{reviewer,finance}', '{}')`;
      expect(await call(db, world.users.manager, promote, [reviewer], staff)).toEqual(fails('FORBIDDEN'));
      expect(await call(db, world.users.reviewer, `public.cmd_update_member($1, '{agency_owner}', '{}')`, [reviewer], staff)).toEqual(fails('FORBIDDEN'));
      expect(await call(db, world.users.owner, promote, [reviewer], { aal: 'aal1' })).toEqual(fails('FORBIDDEN'));
      expect(await call(db, world.users.owner, promote, [reviewer], { aal: 'aal2', authAgeSeconds: 3600 })).toEqual(fails('REAUTH_REQUIRED'));
      expect(await call(db, world.users.owner, `public.cmd_update_member($1, '{brand_member}', '{}')`, [reviewer], staff)).toEqual(fails('ROLE_ORG_MISMATCH'));
      expect((await call(db, world.users.owner, promote, [reviewer], staff)).ok).toBe(true);
    });
  });

  it('shows a team to its members and to the agency, with names and emails', async () => {
    await inWorld(async (db, world) => {
      const team = (who: string, org: string, session: SessionOptions = {}) =>
        call<number>(db, who, '(select count(*)::int from public.team_members($1))', [org], session);
      expect(await team(world.users.memberA, world.orgs.A)).toEqual({ ok: true, value: 5 });
      expect(await team(world.users.manager, world.orgs.A, staff)).toEqual({ ok: true, value: 5 });
      // Other files may leave staff of their own behind, so the agency is counted, not assumed.
      const { rows } = await db.query('select count(*)::int as n from public.memberships where org_id = $1', [world.orgs.agency]);
      expect(await team(world.users.reviewer, world.orgs.agency, staff)).toEqual({ ok: true, value: rows[0].n });
      expect(await team(world.users.ownerB, world.orgs.A)).toEqual(fails('NOT_FOUND'));
      expect(await team(world.users.clipperX, world.orgs.A)).toEqual(fails('NOT_FOUND'));
      expect(await team(world.users.ownerA, world.orgs.agency)).toEqual(fails('NOT_FOUND'));
      expect(await team(world.users.reviewer, world.orgs.A, staff)).toEqual(fails('NOT_FOUND'));
    });
  });

  it('two owners removing each other at the same moment: exactly one succeeds', async () => {
    // Real concurrency needs committed data and separate connections.
    const setup = await committed(async (db) => {
      const org = (await one<{ id: string }>(db, `insert into public.organizations (type, name_ar) values ('brand', 'سباق') returning id`)).id;
      const owners: Array<{ user: string; membership: string }> = [];
      for (let i = 0; i < 2; i += 1) {
        const user = randomUUID();
        await db.query('insert into auth.users (id, email) values ($1, $2)', [user, `race-${user}@example.test`]);
        await db.query(`insert into public.profiles (id, full_name) values ($1, 'Owner')`, [user]);
        const membership = (await one<{ id: string }>(db, `insert into public.memberships (user_id, org_id, roles) values ($1, $2, '{brand_owner}') returning id`, [user, org])).id;
        owners.push({ user, membership });
      }
      return { org, owners };
    });
    const [a, b] = setup.owners as [{ user: string; membership: string }, { user: string; membership: string }];
    const attempt = (actor: string, target: string) =>
      committed(async (db) => {
        await actAs(db, actor);
        await db.query('select public.cmd_remove_member($1)', [target]);
      }).then(() => 'removed', (error: Error) => error.message);

    for (let round = 0; round < 5; round += 1) {
      const results = await Promise.all([attempt(a.user, b.membership), attempt(b.user, a.membership)]);
      const owners = await one<{ n: number }>(getPool() as never, `select count(*)::int as n from public.memberships where org_id = $1`, [setup.org]);
      expect(owners.n, results.join(' / ')).toBeGreaterThanOrEqual(1);
      expect(results.filter((r) => r === 'removed').length).toBeLessThanOrEqual(1);
      if (owners.n === 1) return;
    }
    throw new Error('neither owner could be removed in five rounds');
  });
});

describe('profile', () => {
  it('lets a person edit their own name, language and phone', async () => {
    await inWorld(async (db, world) => {
      expect((await call(db, world.users.clipperX, `public.cmd_update_profile('  Rayan   Q ', 'en', '+966 55 123 4567')`)).ok).toBe(true);
      expect(await one(db, 'select full_name, locale, phone from public.profiles where id = $1', [world.users.clipperX])).toEqual({
        full_name: 'Rayan Q', locale: 'en', phone: '+966 55 123 4567',
      });
      expect(await call(db, world.users.clipperX, `public.cmd_update_profile('Rayan', 'en', 'call me')`)).toEqual(fails('VALIDATION_FAILED'));
      expect(await call(db, world.users.clipperX, `public.cmd_update_profile('', 'en', null)`)).toEqual(fails('VALIDATION_FAILED'));
      expect(await call(db, world.users.suspendedA, `public.cmd_update_profile('Back', 'ar', null)`)).toEqual(fails('UNAUTHENTICATED'));
    });
  });
});

describe('session context', () => {
  const context = (db: Db, user: string, session: SessionOptions = {}) =>
    call<Record<string, unknown>>(db, user, 'public.session_context()', [], session);

  it('tells the application who is calling and what they may open', async () => {
    await inWorld(async (db, world) => {
      expect(await context(db, world.users.owner, staff)).toMatchObject({
        ok: true, value: { agency_roles: ['agency_owner'], aal: 'aal2', mfa_required: false, brands: [], clipper: null },
      });
      expect(await context(db, world.users.owner, { aal: 'aal1' })).toMatchObject({ ok: true, value: { agency_roles: ['agency_owner'], mfa_required: true } });
      expect(await context(db, world.users.billingA)).toMatchObject({
        ok: true,
        value: { agency_roles: [], mfa_required: false, brands: [{ org_id: world.orgs.A, roles: ['brand_member'], permissions: { view_billing: true } }] },
      });
      expect(await context(db, world.users.clipperX)).toMatchObject({ ok: true, value: { clipper: { status: 'approved' }, brands: [] } });
      expect(await context(db, world.users.outsider)).toMatchObject({ ok: true, value: { has_profile: false, email_confirmed: true } });
      expect(await context(db, world.users.suspendedA)).toMatchObject({ ok: true, value: { status: 'suspended' } });
      expect(await call(db, null, 'public.session_context()')).toEqual(fails(/permission denied/));
    });
  });

  it('honours two-step verification once a person has switched it on', async () => {
    await inWorld(async (db, world) => {
      const seen = (session: SessionOptions) =>
        call<number>(db, world.users.ownerA, '(select count(*)::int from public.campaigns)', [], session);
      expect(await seen({ aal: 'aal1' })).toEqual({ ok: true, value: 2 });

      await db.query(`insert into auth.mfa_factors (user_id, status) values ($1, 'unverified')`, [world.users.ownerA]);
      expect(await seen({ aal: 'aal1' })).toEqual({ ok: true, value: 2 }); // an unfinished set-up changes nothing

      await db.query(`update auth.mfa_factors set status = 'verified' where user_id = $1`, [world.users.ownerA]);
      // Password alone now opens nothing, even when the database is called directly.
      expect(await seen({ aal: 'aal1' })).toEqual({ ok: true, value: 0 });
      expect(await call(db, world.users.ownerA, `public.cmd_update_profile('X', 'ar', null)`, [], { aal: 'aal1' })).toEqual(fails('UNAUTHENTICATED'));
      expect(await context(db, world.users.ownerA, { aal: 'aal1' })).toMatchObject({ ok: true, value: { mfa_required: true, mfa_enrolled: true } });
      expect(await seen({ aal: 'aal2' })).toEqual({ ok: true, value: 2 });
      expect(await context(db, world.users.ownerA, { aal: 'aal2' })).toMatchObject({ ok: true, value: { mfa_required: false } });
    });
  });

  it('ends an agency session after 12 idle hours and any other after 30 idle days', async () => {
    await inWorld(async (db, world) => {
      const idle = async (user: string, session: SessionOptions, interval: string) => {
        const sessionId = randomUUID();
        await context(db, user, { ...session, sessionId }); // first sight of the session
        await db.query(`update public.session_activity set last_seen_at = now() - $2::interval where session_id = $1`, [sessionId, interval]);
        const result = await context(db, user, { ...session, sessionId });
        if (!result.ok) throw new Error(result.code);
        return result.value.session_expired;
      };
      expect(await idle(world.users.reviewer, staff, '11 hours')).toBe(false);
      expect(await idle(world.users.reviewer, staff, '13 hours')).toBe(true);
      expect(await idle(world.users.reviewer, { aal: 'aal1' }, '13 hours')).toBe(true); // staff, whatever the session strength
      expect(await idle(world.users.ownerA, {}, '13 hours')).toBe(false);
      expect(await idle(world.users.ownerA, {}, '29 days')).toBe(false);
      expect(await idle(world.users.clipperX, {}, '31 days')).toBe(true);

      // The limits are settings.
      await db.query(`update public.settings set value = '30' where key = 'session_idle_minutes_agency'`);
      expect(await idle(world.users.reviewer, staff, '31 minutes')).toBe(true);
    });
  });

  it('closes the database itself to an idle session, not only the pages', async () => {
    await inWorld(async (db, world) => {
      const sessionId = randomUUID();
      const seen = (id: string) => call<number>(db, world.users.ownerA, '(select count(*)::int from public.campaigns)', [], { sessionId: id });
      await context(db, world.users.ownerA, { sessionId });
      expect(await seen(sessionId)).toEqual({ ok: true, value: 2 });
      await db.query(`update public.session_activity set last_seen_at = now() - interval '31 days' where session_id = $1`, [sessionId]);
      expect(await seen(sessionId)).toEqual({ ok: true, value: 0 });
      expect(await call(db, world.users.ownerA, `public.cmd_update_profile('X', 'ar', null)`, [], { sessionId })).toEqual(fails('UNAUTHENTICATED'));
      // Signing in again gives a new session, which works.
      expect(await seen(randomUUID())).toEqual({ ok: true, value: 2 });
    });
  });

  it('measures how recently the person proved who they are', async () => {
    await inWorld(async (db, world) => {
      const recent = (age: number) => call<boolean>(db, world.users.owner, `authz.recent_auth('15 minutes')`, [], { aal: 'aal2', authAgeSeconds: age });
      expect(await recent(0)).toEqual({ ok: true, value: true });
      expect(await recent(14 * 60)).toEqual({ ok: true, value: true });
      expect(await recent(16 * 60)).toEqual({ ok: true, value: false });
      // A token with no usable history counts as "not recent", never as an error.
      await db.query(`select set_config('request.jwt.claims', '{"sub":"${world.users.owner}","amr":"password"}', true)`);
      expect((await one<{ ok: boolean }>(db, `select authz.recent_auth('15 minutes') as ok`)).ok).toBe(false);
    });
  });
});

describe('request limits', () => {
  it('allows the configured number of attempts, then refuses and says for how long', async () => {
    await rolledBack(async (db) => {
      const hit = async (subject: string) => (await one<{ r: { allowed: boolean; retry_after_seconds?: number } }>(db, `select public.cmd_rate_limit('sign_in', $1) as r`, [subject])).r;
      for (let i = 0; i < 5; i += 1) expect((await hit('a@example.test|203.0.113.7')).allowed).toBe(true);
      const blocked = await hit('a@example.test|203.0.113.7');
      expect(blocked.allowed).toBe(false);
      expect(blocked.retry_after_seconds).toBeGreaterThan(14 * 60);
      expect(blocked.retry_after_seconds).toBeLessThanOrEqual(15 * 60);
      // Another person, or the same person from elsewhere, is not affected.
      expect((await hit('b@example.test|203.0.113.7')).allowed).toBe(true);
      expect((await hit('a@example.test|198.51.100.9')).allowed).toBe(true);

      // Attempts fall out of the window.
      await db.query(`update public.rate_limit_events set at = at - interval '16 minutes'`);
      expect((await hit('a@example.test|203.0.113.7')).allowed).toBe(true);

      // Emails and addresses are stored only as a hash.
      const stored = await one<{ text: string }>(db, 'select json_agg(e)::text as text from public.rate_limit_events e');
      expect(stored.text).not.toContain('example.test');
      expect(stored.text).not.toContain('203.0.113');
    });
  });

  it('reads the limit from settings and refuses unknown actions', async () => {
    await rolledBack(async (db) => {
      await db.query(`update public.settings set value = jsonb_set(value, '{sign_in,max}', '2') where key = 'rate_limits'`);
      const hit = async () => (await one<{ r: { allowed: boolean } }>(db, `select public.cmd_rate_limit('sign_in', 'x') as r`)).r.allowed;
      expect([await hit(), await hit(), await hit()]).toEqual([true, true, false]);
      await db.query('savepoint s');
      await expect(db.query(`select public.cmd_rate_limit('no_such_action', 'x')`)).rejects.toThrow('VALIDATION_FAILED');
      await db.query('rollback to s');
      await expect(db.query(`select public.cmd_rate_limit('sign_in', '')`)).rejects.toThrow('VALIDATION_FAILED');
    });
  });

  it('cannot be called from a browser session', async () => {
    await inWorld(async (db, world) => {
      expect(await call(db, world.users.owner, `public.cmd_rate_limit('sign_in', 'x')`, [], staff)).toEqual(fails(/permission denied/));
      expect(await call(db, null, `public.cmd_rate_limit('sign_in', 'x')`)).toEqual(fails(/permission denied/));
    });
  });

  it('30 simultaneous attempts: exactly the limit gets through', async () => {
    const subject = `race-${randomUUID()}`;
    const results = await Promise.all(
      Array.from({ length: 30 }, () =>
        committed(async (db) => (await one<{ r: { allowed: boolean } }>(db, `select public.cmd_rate_limit('sign_in', $1) as r`, [subject])).r.allowed),
      ),
    );
    expect(results.filter(Boolean)).toHaveLength(5);
  });
});

describe('first owner', () => {
  it('is granted from the database console only, to a confirmed account that is not a clipper', async () => {
    await inWorld(async (db, world) => {
      const account = await newAccount(db);
      await db.query('select internal.grant_agency_owner($1)', [account.email.toUpperCase()]);
      const roles = await one<{ roles: string }>(db, 'select roles::text from public.memberships where user_id = $1', [account.id]);
      expect(roles.roles).toBe('{agency_owner}');
      // Running it twice does not duplicate anything.
      await db.query('select internal.grant_agency_owner($1)', [account.email]);
      expect((await one<{ n: number }>(db, 'select count(*)::int as n from public.memberships where user_id = $1', [account.id])).n).toBe(1);

      for (const [email, message] of [
        ['nobody@example.test', /No account/],
        [(await newAccount(db, { confirmed: false })).email, /not confirmed/],
        [(await one<{ email: string }>(db, 'select email from auth.users where id = $1', [world.users.clipperX])).email, /CLIPPER_CANNOT_BE_STAFF/],
      ] as const) {
        await db.query('savepoint s');
        await expect(db.query('select internal.grant_agency_owner($1)', [email])).rejects.toThrow(message);
        await db.query('rollback to s');
      }
      expect(await call(db, world.users.owner, `internal.grant_agency_owner('x@example.test')`, [], staff)).toEqual(fails(/permission denied/));
    });
  });
});
