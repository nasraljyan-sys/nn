// The access checks themselves: the matrix (access-matrix.ts) run for every table, view and
// persona, plus the catalogue checks (grants, policies, callable functions). They are
// written once and run twice: against a plain PostgreSQL with simulated sessions
// (access-matrix.test.ts) and against the real Supabase stack (tests/stack).
import { describe, expect, it } from 'vitest';
import type pg from 'pg';
import { callable, clipperCampaignForbiddenColumns, hiddenColumns, matrix, type Rule } from './access-matrix';
import { actAsPersona, actAsSystem, personas, type Persona, type World } from './world';

export interface AccessContext {
  pool: () => pg.Pool;
  /** A connection inside an open transaction that holds (or can see) the test world. */
  db: () => pg.PoolClient;
  world: () => World;
  /** True when the owner persona has a verified authenticator in this database. */
  ownerHasAuthenticator?: boolean;
}

export function registerAccessSuite(ctx: AccessContext): void {
  /** Labels of the rows `persona` gets from `rule.object`, or 'denied' when the query is refused. */
  async function visible(rule: Rule, persona: Persona | 'system'): Promise<string[] | 'denied'> {
    const sql = `select distinct (${rule.label ?? `'row'`})::text as label from public.${rule.object} o`;
    await ctx.db().query('savepoint probe');
    try {
      if (persona === 'system') await actAsSystem(ctx.db());
      else await actAsPersona(ctx.db(), ctx.world(), persona);
      const { rows } = await ctx.db().query(sql);
      return rows.map((r) => r.label as string).sort(); // sorted here: databases differ in collation
    } catch (error) {
      if (/permission denied/.test((error as Error).message)) return 'denied';
      throw error;
    } finally {
      await ctx.db().query('rollback to savepoint probe');
    }
  }

  function expected(rule: Rule, persona: Persona, everything: string[]): string[] | 'denied' {
    if (persona === 'anon' || rule.closed) return 'denied';
    // With real sessions the owner has an authenticator set up, so a password-only session
    // of that account opens no more than an account without a profile — stricter than the
    // simulated case.
    if (persona === 'owner_aal1' && ctx.ownerHasAuthenticator) return expected(rule, 'outsider', everything);
    const labels = new Set<string>();
    for (const [who, rows] of rule.see ?? []) {
      const list = (typeof who === 'string' ? [who] : who) as readonly Persona[];
      if (!list.includes(persona)) continue;
      for (const label of rows === 'all' ? everything : rows) labels.add(label);
    }
    // "self": the row named after the persona, when the world holds one.
    // A suspended account and an account without a profile have no "self" to see.
    const own = persona === 'owner_aal1' ? 'owner' : persona;
    if (rule.self && persona !== 'suspendedA' && persona !== 'outsider' && everything.includes(own)) labels.add(own);
    return [...labels].sort();
  }

  describe('the matrix covers the whole schema', () => {
    it('lists every table and view in public, and nothing that does not exist', async () => {
      const { rows } = await ctx.pool().query(
        `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
          where n.nspname = 'public' and c.relkind in ('r', 'v', 'm', 'p') order by 1`,
      );
      expect(matrix.map((r) => r.object).sort()).toEqual(rows.map((r) => r.relname));
    });

    it('has at least one row in the test world for every object, so no check passes on an empty table', async () => {
      for (const rule of matrix) {
        const all = await visible(rule, 'system');
        expect(all, rule.object).not.toBe('denied');
        // The two clipper views answer only to a clipper, so the database owner sees nothing in
        // them; there the matrix itself must name rows that some clipper is expected to see.
        const named = (rule.see ?? []).flatMap(([, rows]) => (rows === 'all' ? [] : rows));
        const count = (all as string[]).length || named.length;
        expect(count, `${rule.object} is empty in the test world`).toBeGreaterThan(0);
        expect(all as string[], `${rule.object} has a row without a label`).not.toContain(null);
      }
    });
  });

  const everythingIn = new Map<string, string[]>();

  describe.each(matrix)('who can read $object', (rule) => {
    it.each(personas)('%s', async (persona) => {
      if (!everythingIn.has(rule.object)) everythingIn.set(rule.object, (await visible(rule, 'system')) as string[]);
      const everything = everythingIn.get(rule.object)!;
      expect(await visible(rule, persona)).toEqual(expected(rule, persona, everything));
    });
  });

  describe('writes and hidden columns', () => {
    it('grants signed-in users nothing but SELECT, and anon nothing at all', async () => {
      const { rows } = await ctx.pool().query(
        `select grantee, table_name, privilege_type from information_schema.role_table_grants
          where table_schema = 'public' and grantee in ('anon', 'authenticated', 'PUBLIC')
            and not (grantee = 'authenticated' and privilege_type = 'SELECT')
         union all
         select grantee, table_name || '.' || column_name, privilege_type from information_schema.column_privileges
          where table_schema = 'public' and grantee in ('anon', 'authenticated', 'PUBLIC')
            and not (grantee = 'authenticated' and privilege_type = 'SELECT')`,
      );
      expect(rows).toEqual([]);
    });

    it('refuses direct INSERT, UPDATE and DELETE on every table and view, for every persona', async () => {
      const { rows } = await ctx.pool().query(
        `select table_name, column_name from information_schema.columns
          where table_schema = 'public' and is_identity = 'NO' and is_generated = 'NEVER'
          order by ordinal_position desc`,
      );
      const firstColumn = new Map(rows.map((r) => [r.table_name as string, r.column_name as string]));
      for (const persona of ['owner', 'finance', 'ownerA', 'clipperX', 'outsider', 'anon'] as const) {
        for (const rule of matrix) {
          const column = firstColumn.get(rule.object)!;
          for (const sql of [
            `insert into public.${rule.object} default values`,
            `update public.${rule.object} set ${column} = ${column} where false`,
            `delete from public.${rule.object} where false`,
          ]) {
            await ctx.db().query('savepoint w');
            await actAsPersona(ctx.db(), ctx.world(), persona);
            const outcome = await ctx.db().query(sql).then(() => 'allowed', (error: Error) => error.message);
            await ctx.db().query('rollback to savepoint w');
            expect(outcome, `${persona}: ${sql}`).toMatch(/permission denied|cannot (insert into|update|delete from) view/);
          }
        }
      }
    });

    it.each(hiddenColumns)('never exposes %s.%s', async (table, column) => {
      const { rows } = await ctx.pool().query(
        `select r.rolname from pg_roles r
          where r.rolname in ('anon', 'authenticated') and has_column_privilege(r.rolname, $1, $2, 'SELECT')`,
        [`public.${table}`, column],
      );
      expect(rows).toEqual([]);
      await ctx.db().query('savepoint c');
      await actAsPersona(ctx.db(), ctx.world(), 'owner');
      const outcome = await ctx.db().query(`select ${column} from public.${table}`).then(() => 'allowed', (error: Error) => error.message);
      await ctx.db().query('rollback to savepoint c');
      expect(outcome).toMatch(/permission denied/);
    });

    it('offers clippers no column about the fee or the budget of a campaign', async () => {
      const { rows } = await ctx.pool().query(
        `select column_name from information_schema.columns
          where table_schema = 'public' and table_name in ('clipper_campaigns', 'clipper_campaign_terms')`,
      );
      const columns = rows.map((r) => r.column_name);
      expect(columns).toContain('rate_per_1000');
      for (const forbidden of [...clipperCampaignForbiddenColumns, 'terms']) expect(columns).not.toContain(forbidden);
    });
  });

  describe('functions reachable through the API', () => {
    const executableBy = async (role: string) => {
      const { rows } = await ctx.pool().query(
        `select distinct p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public' and has_function_privilege($1, p.oid, 'EXECUTE') order by 1`,
        [role],
      );
      return rows.map((r) => r.proname as string);
    };

    it('lets anon call only the invitation preview and the sign-up options', async () => {
      expect(await executableBy('anon')).toEqual(callable.anon);
    });

    it('lets signed-in users call exactly the listed commands', async () => {
      expect(await executableBy('authenticated')).toEqual(callable.authenticated);
    });

    it('keeps every function in `internal` out of reach, and `authz` out of reach of anon', async () => {
      const { rows } = await ctx.pool().query(
        `select r.rolname || ':' || n.nspname || '.' || p.proname as fn
           from pg_proc p join pg_namespace n on n.oid = p.pronamespace, pg_roles r
          where ((n.nspname = 'internal' and r.rolname in ('anon', 'authenticated'))
              or (n.nspname = 'authz' and r.rolname = 'anon')
              or (n.nspname = 'authz' and r.rolname = 'authenticated' and p.proname like '\\_%'))
            and has_function_privilege(r.rolname, p.oid, 'EXECUTE')`,
      );
      expect(rows).toEqual([]);
    });

    it('pins search_path on every SECURITY DEFINER function', async () => {
      const { rows } = await ctx.pool().query(
        `select n.nspname || '.' || p.proname as fn
           from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname in ('public', 'internal', 'authz') and p.prosecdef
            and not exists (select from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')`,
      );
      expect(rows).toEqual([]);
    });

    it('has a policy for every table that grants SELECT, and Row Level Security on all of them', async () => {
      const { rows } = await ctx.pool().query(
        `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
          where n.nspname = 'public' and c.relkind = 'r'
            and (not c.relrowsecurity
                 or (has_table_privilege('authenticated', c.oid, 'SELECT')
                     and not exists (select from pg_policy p where p.polrelid = c.oid)))`,
      );
      expect(rows).toEqual([]);
    });
  });
}
