// Everything is closed by default (SECURITY-PLAN §3.2). These checks read the catalogue, so
// a table or function added by any later migration is covered without touching this file.
import { afterAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { closePool, getPool, one, rolledBack } from './helpers';
import { databaseUrl, resetDatabase } from '../../scripts/db.mjs';

afterAll(closePool);

describe('access baseline', () => {
  it('has Row Level Security enabled on every table in public', async () => {
    const { rows } = await getPool().query(
      `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity order by 1`,
    );
    expect(rows.map((r) => r.relname)).toEqual([]);
  });

  it('gives anon and authenticated no privilege on any table or sequence', async () => {
    const { rows } = await getPool().query(
      `select grantee, table_name, privilege_type from information_schema.role_table_grants
        where table_schema = 'public' and grantee in ('anon', 'authenticated', 'PUBLIC')
       union all
       select r.rolname, c.relname, 'SEQUENCE'
         from pg_class c join pg_namespace n on n.oid = c.relnamespace, pg_roles r
        where n.nspname = 'public' and c.relkind = 'S' and r.rolname in ('anon', 'authenticated')
          and has_sequence_privilege(r.rolname, c.oid, 'USAGE, SELECT, UPDATE')`,
    );
    expect(rows).toEqual([]);
  });

  it('lets anon and authenticated execute no function in public or internal', async () => {
    const { rows } = await getPool().query(
      `select r.rolname, n.nspname || '.' || p.proname as fn
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace, pg_roles r
        where n.nspname in ('public', 'internal') and r.rolname in ('anon', 'authenticated')
          and has_function_privilege(r.rolname, p.oid, 'EXECUTE')
        order by 1, 2`,
    );
    expect(rows).toEqual([]);
  });

  it('actually returns nothing to a signed-in user who has no policy yet', async () => {
    await rolledBack(async (db) => {
      for (const role of ['authenticated', 'anon']) {
        await db.query(`set local role ${role}`);
        for (const sql of [
          'select * from public.settings',
          'select * from public.ledger_entries',
          'select * from public.profiles',
          `insert into public.audit_log (action, entity) values ('x', 'y')`,
          `select internal.ledger_account('external')`,
        ]) {
          await db.query('savepoint s');
          await expect(db.query(sql), `${role}: ${sql}`).rejects.toThrow(/permission denied/);
          await db.query('rollback to s');
        }
        await db.query('reset role');
      }
    });
  });

  it('pins search_path on every SECURITY DEFINER function', async () => {
    const { rows } = await getPool().query(
      `select n.nspname || '.' || p.proname as fn
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname in ('public', 'internal') and p.prosecdef
          and not exists (select from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')`,
    );
    expect(rows).toEqual([]);
  });
});

describe('money is stored as whole halalas', () => {
  it('uses no floating-point or decimal column, except the named percentage settings', async () => {
    const { rows } = await getPool().query(
      `select table_name || '.' || column_name as col, data_type
         from information_schema.columns
        where table_schema = 'public' and data_type in ('numeric', 'real', 'double precision', 'money')
        order by 1`,
    );
    expect(rows.map((r) => r.col)).toEqual(['campaigns.close_submissions_pct', 'campaigns.review_reserve_pct']);
  });
});

describe('reference data', () => {
  it('ships the configurable settings and the rejection reasons', async () => {
    const settings = await getPool().query('select key from public.settings order by 1');
    const keys = settings.rows.map((r) => r.key);
    for (const required of ['ledger_mode', 'hold_days', 'min_withdrawal', 'require_dual_control', 'vat_base', 'payouts_frozen']) {
      expect(keys).toContain(required);
    }
    const vatBase = await one<{ value: unknown }>(getPool() as never, `select value from public.settings where key = 'vat_base'`);
    expect(vatBase.value).toBeNull(); // undecided until the accountant rules on it
    const reasons = await one<{ n: number }>(getPool() as never, 'select count(*)::int as n from public.rejection_reasons');
    expect(reasons.n).toBeGreaterThanOrEqual(10);
  });
});

describe('demo seed', () => {
  it('applies to a fresh database, flags everything as demo, and leaves the ledger consistent', async () => {
    await resetDatabase('clipmode_seed_test', { seed: true });
    const db = new pg.Client({ connectionString: databaseUrl('clipmode_seed_test') });
    await db.connect();
    try {
      const orgs = await db.query(`select is_demo from public.organizations where type = 'brand'`);
      expect(orgs.rows.length).toBeGreaterThan(0);
      expect(orgs.rows.every((r) => r.is_demo)).toBe(true);
      const real = await db.query('select count(*)::int as n from public.ledger_transactions where not is_simulated');
      expect(real.rows[0].n).toBe(0);
      const problems = await db.query('select * from internal.ledger_reconcile()');
      expect(problems.rows).toEqual([]);
    } finally {
      await db.end();
    }
  });
});
