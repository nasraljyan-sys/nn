// Runs the access matrix (access-matrix.ts) against the database: every table and view,
// for every persona. The queries run exactly as the Data API runs them: as the role
// `authenticated` (or `anon`) with the person's token claims.
import { afterAll, beforeAll } from 'vitest';
import type pg from 'pg';
import { closePool, getPool } from './helpers';
import { registerAccessSuite } from './access-suite';
import { buildWorld, type World } from './world';

let db: pg.PoolClient;
let world: World;

beforeAll(async () => {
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
