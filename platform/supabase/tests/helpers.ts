import pg from 'pg';
import { randomUUID } from 'node:crypto';
import { databaseUrl, testDatabaseName } from '../../scripts/db.mjs';

// bigint columns (money, views) come back as strings by default; the suite compares numbers.
pg.types.setTypeParser(20, (value) => Number(value));

export type Db = pg.PoolClient | pg.Client;

let pool: pg.Pool | undefined;

export function getPool(): pg.Pool {
  pool ??= new pg.Pool({ connectionString: databaseUrl(testDatabaseName()), max: 60 });
  return pool;
}

export async function closePool(): Promise<void> {
  await pool?.end();
  pool = undefined;
}

/** Runs `fn` inside a transaction that is always rolled back, so tests leave no trace. */
export async function rolledBack<T>(fn: (db: pg.PoolClient) => Promise<T>): Promise<T> {
  const db = await getPool().connect();
  try {
    await db.query('begin');
    return await fn(db);
  } finally {
    await db.query('rollback').catch(() => undefined);
    db.release();
  }
}

/** Runs `fn` inside a transaction and commits it. Rolls back and rethrows on error. */
export async function committed<T>(fn: (db: pg.PoolClient) => Promise<T>): Promise<T> {
  const db = await getPool().connect();
  try {
    await db.query('begin');
    const result = await fn(db);
    await db.query('commit');
    return result;
  } catch (error) {
    await db.query('rollback').catch(() => undefined);
    throw error;
  } finally {
    db.release();
  }
}

export async function one<T = Record<string, unknown>>(db: Db, sql: string, params: unknown[] = []): Promise<T> {
  const { rows } = await db.query(sql, params);
  if (rows.length !== 1) throw new Error(`expected one row, got ${rows.length}: ${sql}`);
  return rows[0] as T;
}

// ── Fixtures ────────────────────────────────────────────────────────────────

export async function createUser(db: Db, name = 'Test User'): Promise<string> {
  const id = randomUUID();
  await db.query('insert into auth.users (id, email) values ($1, $2)', [id, `${id}@example.test`]);
  await db.query('insert into public.profiles (id, full_name) values ($1, $2)', [id, name]);
  return id;
}

export async function createBrand(db: Db): Promise<string> {
  const row = await one<{ id: string }>(
    db,
    `insert into public.organizations (type, name_ar) values ('brand', 'علامة اختبار') returning id`,
  );
  return row.id;
}

export async function createClipper(db: Db): Promise<string> {
  const id = await createUser(db, 'Test Clipper');
  await db.query(`insert into public.clipper_profiles (user_id, display_name) values ($1, 'كليبر اختبار')`, [id]);
  return id;
}

export async function createCampaign(db: Db, orgId: string): Promise<string> {
  const row = await one<{ id: string }>(
    db,
    `insert into public.campaigns (org_id, title_ar, platforms) values ($1, 'حملة اختبار', '{tiktok}') returning id`,
    [orgId],
  );
  return row.id;
}

export async function account(
  db: Db,
  kind: string,
  scope: { org?: string; campaign?: string; clipper?: string } = {},
): Promise<string> {
  const row = await one<{ id: string }>(db, 'select internal.ledger_account($1, $2, $3, $4) as id', [
    kind,
    scope.org ?? null,
    scope.campaign ?? null,
    scope.clipper ?? null,
  ]);
  return row.id;
}

export async function balance(db: Db, accountId: string): Promise<number> {
  const row = await one<{ balance: number }>(db, 'select balance from public.ledger_balances where account_id = $1', [
    accountId,
  ]);
  return row.balance;
}

export function key(prefix = 'test'): string {
  return `${prefix}-${randomUUID()}`;
}

/** Simulated transfer through the posting API. Returns the transaction id. */
export async function transfer(
  db: Db,
  from: string,
  to: string,
  amount: number,
  options: { kind?: string; idempotencyKey?: string; simulated?: boolean } = {},
): Promise<string> {
  const row = await one<{ id: string }>(
    db,
    'select internal.ledger_transfer($1, $2, $3, $4, $5, $6) as id',
    [options.kind ?? 'campaign_funded', options.idempotencyKey ?? key(), from, to, amount, options.simulated ?? true],
  );
  return row.id;
}

export async function reconcile(db: Db): Promise<unknown[]> {
  const { rows } = await db.query('select * from internal.ledger_reconcile()');
  return rows;
}
