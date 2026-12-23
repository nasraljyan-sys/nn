// Database helper for local development and tests.
//
//   node scripts/db.mjs reset   drop and recreate the test database, apply all migrations
//   node scripts/db.mjs seed    reset, then load the demo seed (supabase/seed.sql)
//
// Needs TEST_DATABASE_URL: a connection string for a role allowed to create databases,
// on a server you can throw away (a local PostgreSQL or the local Supabase stack).
// It never touches a database whose name does not end in "_test" or "_dev".

import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const migrationsDir = path.join(root, 'supabase', 'migrations');

try {
  process.loadEnvFile(path.join(root, '.env.local'));
} catch {
  // optional file
}

export function adminUrl() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error(
      'TEST_DATABASE_URL is not set. Copy .env.example to .env.local and point it at a disposable PostgreSQL server.',
    );
  }
  return url;
}

/**
 * The database the test run uses. Set TEST_DATABASE_NAME (ending in _test) to run a second
 * `npm run test:db` beside another one on the same server without the two wiping each other.
 */
export function testDatabaseName() {
  return process.env.TEST_DATABASE_NAME ?? 'clipmode_test';
}

export function databaseUrl(name) {
  const url = new URL(adminUrl());
  url.pathname = `/${name}`;
  return url.toString();
}

function assertDisposable(name) {
  if (!/^[a-z0-9_]+_(test|dev)$/.test(name)) {
    throw new Error(`Refusing to reset "${name}": the database name must end in _test or _dev.`);
  }
}

async function withClient(url, fn) {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

export async function listMigrations() {
  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort();
  return files.map((f) => path.join(migrationsDir, f));
}

/** Drops and recreates `name`, then applies the Supabase shim (if needed) and every migration. */
export async function resetDatabase(name = testDatabaseName(), { seed = false } = {}) {
  assertDisposable(name);
  await withClient(adminUrl(), async (admin) => {
    await admin.query(`drop database if exists ${name} with (force)`);
    await admin.query(`create database ${name}`);
  });

  const url = databaseUrl(name);
  await withClient(url, async (db) => {
    const { rows } = await db.query(`select 1 from pg_namespace where nspname = 'auth'`);
    if (rows.length === 0) {
      // Plain PostgreSQL: add the roles and auth helpers that Supabase would provide.
      await db.query(await readFile(path.join(root, 'supabase', 'tests', 'shim', 'supabase_shim.sql'), 'utf8'));
    }
    for (const file of await listMigrations()) {
      const sql = await readFile(file, 'utf8');
      try {
        await db.query('begin');
        await db.query(sql);
        await db.query('commit');
      } catch (error) {
        await db.query('rollback');
        throw new Error(`Migration ${path.basename(file)} failed: ${error.message}`, { cause: error });
      }
    }
    if (seed) {
      await db.query(await readFile(path.join(root, 'supabase', 'seed.sql'), 'utf8'));
    }
  });
  return url;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const command = process.argv[2];
  if (command !== 'reset' && command !== 'seed') {
    console.error('usage: node scripts/db.mjs <reset|seed>');
    process.exit(2);
  }
  const name = command === 'seed' ? (process.env.TEST_DATABASE_NAME ?? 'clipmode_dev') : testDatabaseName();
  const url = await resetDatabase(name, { seed: command === 'seed' });
  const shown = new URL(url);
  shown.password = '***';
  console.log(`${command} done: ${(await listMigrations()).length} migrations applied to ${shown}`);
}
