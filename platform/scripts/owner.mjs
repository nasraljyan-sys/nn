// Grants the agency-owner role to a person, creating their account if they have none.
//
//   npm run owner:grant -- person@example.com
//
// There is nobody above the first owner to invite them, so this is done once, by whoever
// runs the installation, straight in the database. It is not reachable through the API.
// Reads SUPABASE_DB_URL, SUPABASE_URL and SUPABASE_SECRET_KEY (.env.local for the local
// stack; for a hosted project pass them in the environment of this one command and never
// store them in a file that is committed).
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { createClient } from '@supabase/supabase-js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const email = process.argv[2];
if (!email || !email.includes('@')) {
  console.error('Usage: npm run owner:grant -- person@example.com');
  process.exit(1);
}

const envFile = path.join(root, '.env.local');
const fromFile = existsSync(envFile) ? readFileSync(envFile, 'utf8') : '';
const setting = (name) => process.env[name] ?? fromFile.match(new RegExp(`^${name}=(.+)$`, 'm'))?.[1];

const dbUrl = setting('SUPABASE_DB_URL');
const apiUrl = setting('SUPABASE_URL');
const secretKey = setting('SUPABASE_SECRET_KEY');
if (!dbUrl || !apiUrl || !secretKey) {
  console.error('SUPABASE_DB_URL, SUPABASE_URL and SUPABASE_SECRET_KEY are needed. For the local stack run: npm run env:local');
  process.exit(1);
}

const client = new pg.Client({ connectionString: dbUrl });
await client.connect();
try {
  const existing = await client.query('select 1 from auth.users where lower(email) = lower($1)', [email]);
  if (existing.rowCount === 0) {
    // No account yet: create it through the auth service, confirmed and without a password.
    // The person chooses their password themselves through "forgot password".
    const admin = createClient(apiUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await admin.auth.admin.createUser({ email, email_confirm: true });
    if (error) throw new Error(`could not create the account: ${error.message}`);
    console.log(`Account created for ${email}.`);
  }
  await client.query('select internal.grant_agency_owner($1)', [email]);
  console.log(`Agency owner role granted to ${email}.`);
  console.log('Next: they open "Forgot your password?" on the sign-in page to choose a password,');
  console.log('then set up two-step verification, which the admin dashboard requires.');
} catch (error) {
  console.error(`Not granted: ${error.message}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
