// Runs the access matrix (access-matrix.ts) against the database: every table and view,
// for every persona. The queries run exactly as the Data API runs them: as the role
// `authenticated` (or `anon`) with the person's token claims.
import { afterAll, beforeAll } from 'vitest';
import type pg from 'pg';
import { resetDatabase } from '../../scripts/db.mjs';
import { closePool, getPool } from './helpers';
import { registerAccessSuite } from './access-suite';
import { buildWorld, type World } from './world';

let db: pg.PoolClient;
let world: World;

beforeAll(async () => {
  // The matrix describes every row in the database, so it starts from an empty one: other
  // test files commit rows of their own (the concurrency tests have to), and the order in
  // which files run is not fixed.
  await resetDatabase('clipmode_test');
  db = await getPool().connect();
  await db.query('begin');
  world = await buildWorld(db);
});

afterAll(async () => {
  await db.query('rollback').catch(() => undefined);
  db.release();
  await closePool();
});

registerAccessSuite({ pool: getPool, db: () => db, world: () => world });
