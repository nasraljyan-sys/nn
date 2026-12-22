import { resetDatabase } from '../../scripts/db.mjs';

/** Every `npm run test:db` starts from an empty database with all migrations applied from scratch. */
export default async function setup() {
  process.env.CLIPMODE_TEST_DB_URL = await resetDatabase('clipmode_test');
}
