// THE GATE of Module 2 (TEST-PLAN §4): the access matrix, called directly against the real
// stack — the real auth service issuing real tokens, the real Data API, with nothing but
// the public key a browser would hold. No application code is involved: this is what
// anyone can do with curl.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type pg from 'pg';
import { registerAccessSuite } from '../../supabase/tests/access-suite';
import { callable, hiddenColumns, matrix } from '../../supabase/tests/access-matrix';
import { actAsPersona, AGENCY, buildWorld, personas, type Persona, type World } from '../../supabase/tests/world';
import { addAuthenticator, browserClient, closeStackPool, createAccount, decodeJwt, PASSWORD, rest, signIn, stack, stackPool, type Session } from '../support/stack';
import { totp } from '../support/totp';

let db: pg.PoolClient;
let world: World;
const sessions = new Map<Persona, Session>();
const emails = {} as Record<Exclude<Persona, 'anon' | 'owner_aal1'>, string>;
const run = Date.now().toString(36);

const tokenOf = async (persona: Persona): Promise<string | null> =>
  persona === 'anon' ? null : sessions.get(persona)!.token();

beforeAll(async () => {
  // 1. Real accounts, created by the auth service.
  const ids: Partial<World['users']> = {};
  const people = personas.filter((p): p is Exclude<Persona, 'anon' | 'owner_aal1'> => p !== 'anon' && p !== 'owner_aal1');
  await Promise.all(
    people.map(async (persona) => {
      emails[persona] = `${persona.toLowerCase()}-${run}@example.test`;
      ids[persona] = await createAccount(emails[persona]);
    }),
  );

  // 2. The same world the simulated matrix uses, committed this time.
  const setup = await stackPool().connect();
  try {
    await setup.query('begin');
    world = await buildWorld(setup, ids);
    await setup.query('commit');
  } catch (error) {
    await setup.query('rollback');
    throw error;
  } finally {
    setup.release();
  }

  // 3. Real sessions. Agency staff complete the second step; `owner_aal1` is the owner
  //    signing in again with the password only.
  await Promise.all(
    people.map(async (persona) => {
      const session = await signIn(emails[persona]);
      if ((AGENCY as readonly string[]).includes(persona)) await addAuthenticator(session);
      sessions.set(persona, session);
    }),
  );
  sessions.set('owner_aal1', await signIn(emails.owner));

  db = await stackPool().connect();
  await db.query('begin');
}, 120_000);

afterAll(async () => {
  await db?.query('rollback').catch(() => undefined);
  db?.release();
  await closeStackPool();
});

// ── Part 1: the whole simulated suite again, on Supabase's own PostgreSQL ──────────────
describe('on the real database', () => {
  registerAccessSuite({ pool: stackPool, db: () => db, world: () => world, ownerHasAuthenticator: true });
});

// ── Part 2: the Data API returns exactly the same rows to real sessions ────────────────
describe('through the Data API with real tokens', () => {
  const identity = new Map<string, string[]>();
  const readable = new Map<string, string[]>();

  beforeAll(async () => {
    const keys = await stackPool().query(
      `select c.relname, array_agg(a.attname::text order by k.ord) as cols
         from pg_index i
         join pg_class c on c.oid = i.indrelid
         join pg_namespace n on n.oid = c.relnamespace
         join unnest(i.indkey) with ordinality as k(attnum, ord) on true
         join pg_attribute a on a.attrelid = c.oid and a.attnum = k.attnum
        where n.nspname = 'public' and i.indisprimary group by c.relname`,
    );
    for (const row of keys.rows) identity.set(row.relname, row.cols);
    const columns = await stackPool().query(
      `select table_name, array_agg(column_name::text order by ordinal_position) as cols
         from information_schema.columns c
        where table_schema = 'public'
          and has_column_privilege('authenticated', format('public.%I', table_name), column_name, 'SELECT')
        group by table_name`,
    );
    for (const row of columns.rows) readable.set(row.table_name, row.cols);
  });

  /** Row identities: the primary key, or every readable column for a view. */
  const columnsOf = (object: string): string[] => identity.get(object) ?? readable.get(object) ?? [];
  const normalise = (rows: Array<Record<string, unknown>>, columns: string[]): string[] =>
    rows.map((row) => columns.map((c) => JSON.stringify(row[c] ?? null)).join('|')).sort();

  async function viaApi(object: string, persona: Persona): Promise<string[] | 'denied'> {
    const columns = columnsOf(object);
    const result = await rest(await tokenOf(persona), `${object}?select=${columns.join(',')}`);
    if (result.code === '42501') return 'denied';
    if (result.status !== 200) throw new Error(`${object} as ${persona}: ${result.status} ${JSON.stringify(result.body)}`);
    return normalise(result.body as Array<Record<string, unknown>>, columns);
  }

  async function simulated(object: string, persona: Persona): Promise<string[] | 'denied'> {
    const columns = columnsOf(object);
    await db.query('savepoint sim');
    try {
      await actAsPersona(db, world, persona);
      const { rows } = await db.query(`select to_jsonb(t) as row from (select ${columns.map((c) => `"${c}"`).join(', ')} from public.${object}) t`);
      return normalise(rows.map((r) => r.row), columns);
    } catch (error) {
      if (/permission denied/.test((error as Error).message)) return 'denied';
      throw error;
    } finally {
      await db.query('rollback to savepoint sim');
    }
  }

  describe.each(matrix)('$object', (rule) => {
    it.each(personas)('%s gets the same rows as in the matrix', async (persona) => {
      expect(await viaApi(rule.object, persona)).toEqual(await simulated(rule.object, persona));
    });
  });

  it('issues tokens that carry the session, its strength and how it was proven', async () => {
    const plain = decodeJwt((await tokenOf('ownerA'))!);
    expect(plain).toMatchObject({ role: 'authenticated', aal: 'aal1', sub: world.users.ownerA });
    expect(plain.session_id).toMatch(/^[0-9a-f-]{36}$/);
    expect((plain.amr as Array<{ method: string }>).map((m) => m.method)).toEqual(['password']);
    const strong = decodeJwt((await tokenOf('owner'))!);
    expect(strong.aal).toBe('aal2');
    expect((strong.amr as Array<{ method: string }>).map((m) => m.method).sort()).toEqual(['password', 'totp']);
    expect(decodeJwt((await tokenOf('owner_aal1'))!).aal).toBe('aal1');
  });
});

// ── Part 3: the cases TEST-PLAN §4 names, each asked for by id ─────────────────────────
describe('named cases, called directly', () => {
  const get = async (persona: Persona, query: string) => rest(await tokenOf(persona), query);
  const rows = (result: { body: unknown }) => result.body as unknown[];

  it("a client cannot read another client's campaign, clips or invoices, even with the right id", async () => {
    expect(rows(await get('ownerA', `campaigns?id=eq.${world.campaigns.A}`))).toHaveLength(1);
    expect(rows(await get('ownerB', `campaigns?id=eq.${world.campaigns.A}`))).toEqual([]);
    expect(rows(await get('ownerB', `clips?select=id&campaign_id=eq.${world.campaigns.A}`))).toEqual([]);
    expect(rows(await get('ownerB', `invoices?org_id=eq.${world.orgs.A}`))).toEqual([]);
    expect(rows(await get('ownerB', `organizations?id=eq.${world.orgs.A}`))).toEqual([]);
  });

  it("a clipper cannot read another clipper's clips or earnings", async () => {
    expect(rows(await get('clipperX', `clips?select=id&id=eq.${world.clips.X}`))).toHaveLength(1);
    expect(rows(await get('clipperY', `clips?select=id&id=eq.${world.clips.X}`))).toEqual([]);
    expect(rows(await get('clipperY', `reward_accruals?clip_id=eq.${world.clips.X}`))).toEqual([]);
    expect(rows(await get('clipperY', `clipper_profiles?user_id=eq.${world.users.clipperX}`))).toEqual([]);
  });

  it('a clipper sees neither the agency fee nor the raw budget', async () => {
    expect(rows(await get('clipperX', 'campaigns?select=id'))).toEqual([]); // the table itself answers a clipper with nothing
    const view = await get('clipperX', `clipper_campaigns?id=eq.${world.campaigns.A}`);
    expect(rows(view)).toHaveLength(1);
    const columns = Object.keys(rows(view)[0] as object);
    for (const forbidden of ['budget_total', 'budget_halalas', 'agency_fee_bps', 'fee_bps', 'org_id']) expect(columns).not.toContain(forbidden);
    for (const column of ['agency_fee_bps', 'budget_total']) {
      expect((await get('clipperX', `clipper_campaigns?select=${column}`)).status).toBe(400);
    }
  });

  it('a brand member without view_billing sees no invoices; the one with it does', async () => {
    expect(rows(await get('memberA', 'invoices?select=id'))).toEqual([]);
    expect(rows(await get('billingA', 'invoices?select=id')).length).toBeGreaterThan(0);
  });

  it('a reviewer reaches neither the ledger nor withdrawals; finance reaches both', async () => {
    for (const object of ['ledger_entries', 'ledger_transactions', 'withdrawals']) {
      expect(rows(await get('reviewer', `${object}?select=id`)), object).toEqual([]);
      expect(rows(await get('finance', `${object}?select=id`)).length, object).toBeGreaterThan(0);
    }
  });

  it('the audit log is for the owner only', async () => {
    expect(rows(await get('owner', 'audit_log?select=id')).length).toBeGreaterThan(0);
    for (const persona of ['manager', 'reviewer', 'finance', 'community', 'ownerA', 'clipperX'] as const) {
      expect(rows(await get(persona, 'audit_log?select=id')), persona).toEqual([]);
    }
  });

  it('agency roles open nothing without the second step', async () => {
    expect(rows(await get('owner', 'campaigns?select=id')).length).toBeGreaterThan(0);
    for (const object of ['campaigns', 'audit_log', 'ledger_entries', 'profiles', 'memberships']) {
      expect(rows(await get('owner_aal1', `${object}?select=*`)), object).toEqual([]);
    }
  });

  it('a suspended account and an account without a profile get nothing', async () => {
    for (const persona of ['suspendedA', 'outsider'] as const) {
      for (const object of ['campaigns', 'organizations', 'memberships', 'invoices', 'profiles']) {
        expect(rows(await get(persona, `${object}?select=*`)), `${persona}/${object}`).toEqual([]);
      }
    }
  });

  it('the public key alone reads nothing', async () => {
    for (const rule of matrix) {
      const result = await rest(null, `${rule.object}?select=*`);
      expect(result.code, rule.object).toBe('42501');
    }
  });

  it('refuses every direct write, for every table and every kind of person', async () => {
    // A fingerprint of every table's content, taken before and after the attempts.
    const fingerprint = async (): Promise<Record<string, string>> => {
      const out: Record<string, string> = {};
      const tables = await stackPool().query(
        `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r'`,
      );
      for (const { relname } of tables.rows) {
        const { rows: [row] } = await stackPool().query(
          `select count(*) || ':' || coalesce(md5(string_agg(md5(o::text), '' order by md5(o::text))), '') as print from public.${relname} o`,
        );
        out[relname] = row.print;
      }
      return out;
    };
    const before = await fingerprint();
    const columns = await stackPool().query(
      `select table_name, column_name from information_schema.columns
        where table_schema = 'public' and is_identity = 'NO' and is_generated = 'NEVER'
        order by ordinal_position desc`,
    );
    const someColumn = new Map(columns.rows.map((r) => [r.table_name as string, r.column_name as string]));
    for (const persona of ['owner', 'finance', 'ownerA', 'clipperX', 'anon'] as const) {
      const token = await tokenOf(persona);
      for (const rule of matrix) {
        for (const init of [
          { method: 'POST', body: '{}' },
          // A real change to a real column, on every row: it must be refused, not ignored.
          { method: 'PATCH', body: JSON.stringify({ [someColumn.get(rule.object)!]: null }) },
          { method: 'DELETE' },
        ]) {
          // The stack refuses UPDATE and DELETE without a filter before it looks at permissions,
          // so the calls carry one that matches every row.
          const target = init.method === 'POST' ? rule.object : `${rule.object}?${someColumn.get(rule.object)!}=not.is.null`;
          const result = await rest(token, target, init);
          expect(result.status, `${persona} ${init.method} ${rule.object}`).toBeGreaterThanOrEqual(400);
          expect(['42501', '55000'], `${persona} ${init.method} ${rule.object}: ${JSON.stringify(result.body)}`).toContain(result.code);
        }
      }
    }
    expect(await fingerprint()).toEqual(before);
  });

  it.each(hiddenColumns)('never returns %s.%s', async (table, column) => {
    expect((await get('owner', `${table}?select=${column}`)).code).toBe('42501');
    const all = await get('owner', `${table}?select=*`);
    expect(all.code).toBe('42501'); // "*" includes the hidden column, so it is refused as a whole
  });

  it('exposes only the listed functions', async () => {
    const call = async (persona: Persona, fn: string, args: object = {}) =>
      rest(await tokenOf(persona), `rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) });
    // Request limits are for the server only.
    expect((await call('owner', 'cmd_rate_limit', { p_bucket: 'sign_in', p_subject: 'x' })).code).toBe('42501');
    expect((await call('anon', 'cmd_rate_limit', { p_bucket: 'sign_in', p_subject: 'x' })).code).toBe('42501');
    // Nothing from the internal or authz schemas is reachable, by name or by schema header.
    for (const fn of ['ledger_post', 'ledger_transfer', 'grant_agency_owner', 'audit_write', 'uid', 'is_owner']) {
      expect((await call('owner', fn)).status, fn).toBe(404);
    }
    for (const schema of ['internal', 'authz', 'auth']) {
      const result = await rest(await tokenOf('owner'), 'profiles?select=id', { headers: { 'accept-profile': schema } });
      expect(result.status, schema).toBe(406);
    }
    // Signed-out visitors can call the two public functions and nothing else.
    for (const fn of callable.authenticated.filter((name) => !callable.anon.includes(name))) {
      expect((await call('anon', fn)).status, fn).toBeGreaterThanOrEqual(400);
    }
    expect((await call('anon', 'signup_options')).status).toBe(200);
    expect((await call('anon', 'invite_preview', { p_token: 'x' })).status).toBe(200);
  });

  it('rejects a token that was altered or signed by someone else', async () => {
    const token = (await tokenOf('ownerA'))!;
    const [header, payload, signature] = token.split('.') as [string, string, string];
    const forged = Buffer.from(JSON.stringify({ ...decodeJwt(token), sub: world.users.owner, aal: 'aal2' })).toString('base64url');
    expect((await rest(`${header}.${forged}.${signature}`, 'campaigns?select=id')).status).toBe(401);
    expect((await rest(`${header}.${payload}.${signature.slice(0, -4)}AAAA`, 'campaigns?select=id')).status).toBe(401);
  });

  it('team commands obey the same rules when called directly', async () => {
    const call = async (persona: Persona, fn: string, args: object) =>
      rest(await tokenOf(persona), `rpc/${fn}`, { method: 'POST', body: JSON.stringify(args) });
    const invite = (persona: Persona, org: string, roles: string[]) =>
      call(persona, 'cmd_invite_member', { p_org_id: org, p_email: `guest-${run}-${Math.random().toString(36).slice(2)}@example.test`, p_roles: roles, p_permissions: {} });
    const message = (result: { body: unknown }) => (result.body as { message?: string }).message;

    expect(message(await invite('ownerB', world.orgs.A, ['brand_member']))).toBe('NOT_FOUND');
    expect(message(await invite('memberA', world.orgs.A, ['brand_member']))).toBe('FORBIDDEN');
    expect(message(await invite('teamA', world.orgs.A, ['brand_owner']))).toBe('FORBIDDEN');
    expect(message(await invite('manager', world.orgs.agency, ['reviewer']))).toBe('FORBIDDEN');
    expect(message(await invite('owner_aal1', world.orgs.agency, ['reviewer']))).toBe('UNAUTHENTICATED');
    expect(message(await invite('ownerA', world.orgs.agency, ['agency_owner']))).toBe('FORBIDDEN');
    expect(message(await call('clipperX', 'cmd_update_member', { p_membership_id: world.memberships.ownerA, p_roles: ['brand_member'], p_permissions: {} }))).toBe('NOT_FOUND');
    expect(message(await call('ownerA', 'cmd_remove_member', { p_membership_id: world.memberships.ownerA }))).toBe('LAST_OWNER');

    const ok = await invite('owner', world.orgs.agency, ['reviewer']);
    expect(ok.status).toBe(200);
    expect((ok.body as { token: string }).token).toMatch(/^[0-9a-f]{64}$/);
  });
});

// ── Part 4: the auth service itself is configured as the security plan requires ────────
describe('the auth service', () => {
  it('refuses short passwords and sign-in before the email is confirmed', async () => {
    const client = browserClient();
    const weak = await client.auth.signUp({ email: `weak-${run}@example.test`, password: 'elevenchars' });
    expect(weak.error?.code).toBe('weak_password');

    const email = `unconfirmed-${run}@example.test`;
    const signUp = await client.auth.signUp({ email, password: PASSWORD });
    expect(signUp.error).toBeNull();
    expect(signUp.data.session).toBeNull();
    const early = await client.auth.signInWithPassword({ email, password: PASSWORD });
    expect(early.error?.code).toBe('email_not_confirmed');
  });

  it('answers a wrong password and an unknown address the same way', async () => {
    const client = browserClient();
    const wrong = await client.auth.signInWithPassword({ email: emails.ownerA, password: 'not the right password' });
    const unknown = await client.auth.signInWithPassword({ email: `nobody-${run}@example.test`, password: 'not the right password' });
    expect(wrong.error?.code).toBe('invalid_credentials');
    expect({ code: unknown.error?.code, message: unknown.error?.message, status: unknown.error?.status }).toEqual({
      code: wrong.error?.code, message: wrong.error?.message, status: wrong.error?.status,
    });
  });

  it('once two-step verification is on, a password alone opens nothing — until the code is given', async () => {
    const email = `mfa-${run}@example.test`;
    const id = await createAccount(email);
    await stackPool().query(`insert into public.profiles (id, full_name) values ($1, 'MFA Person')`, [id]);
    await stackPool().query(`insert into public.memberships (user_id, org_id, roles) values ($1, $2, '{brand_owner}')`, [id, world.orgs.B]);

    const first = await signIn(email);
    const seen = async (session: Session) => (await rest(await session.token(), 'campaigns?select=id')).body as unknown[];
    expect((await seen(first)).length).toBeGreaterThan(0);
    const secret = await addAuthenticator(first);
    expect((await seen(first)).length).toBeGreaterThan(0); // this session did the second step

    const passwordOnly = await signIn(email);
    expect(decodeJwt(await passwordOnly.token()).aal).toBe('aal1');
    expect(await seen(passwordOnly)).toEqual([]);
    const context = await passwordOnly.client.rpc('session_context');
    expect(context.data).toMatchObject({ mfa_required: true, mfa_enrolled: true });

    // The next 30-second window: a code is accepted once.
    await new Promise((resolve) => setTimeout(resolve, 30_000 - (Date.now() % 30_000) + 500));
    const factors = await passwordOnly.client.auth.mfa.listFactors();
    const verified = await passwordOnly.client.auth.mfa.challengeAndVerify({ factorId: factors.data!.totp[0]!.id, code: totp(secret) });
    expect(verified.error).toBeNull();
    expect((await seen(passwordOnly)).length).toBeGreaterThan(0);
  }, 60_000);

  it('a session left idle is closed in the database, for direct calls too', async () => {
    const session = await signIn(emails.ownerB);
    const token = await session.token();
    expect((await session.client.rpc('session_context')).data).toMatchObject({ session_expired: false });
    expect(((await rest(token, 'campaigns?select=id')).body as unknown[]).length).toBeGreaterThan(0);

    await stackPool().query(`update public.session_activity set last_seen_at = now() - interval '31 days' where session_id = $1`, [decodeJwt(token).session_id]);
    expect((await rest(token, 'campaigns?select=id')).body).toEqual([]);
    expect((await session.client.rpc('session_context')).data).toMatchObject({ session_expired: true });
  });

  it('the server key counts attempts; the public key cannot', async () => {
    const subject = `stack-${run}`;
    const hit = async () =>
      (await fetch(`${stack.url}/rest/v1/rpc/cmd_rate_limit`, {
        method: 'POST',
        headers: { apikey: stack.secretKey, authorization: `Bearer ${stack.secretKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({ p_bucket: 'sign_in', p_subject: subject }),
      })).json() as Promise<{ allowed: boolean }>;
    const results = [];
    for (let i = 0; i < 6; i += 1) results.push((await hit()).allowed);
    expect(results).toEqual([true, true, true, true, true, false]);
  });
});
