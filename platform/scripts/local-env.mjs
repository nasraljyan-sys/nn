// Writes the local Supabase stack's connection values into .env.local (git-ignored), so
// nobody copies keys by hand. Run after `npx supabase start`:  npm run env:local
// The values are the fixed defaults of the local stack; they open nothing outside this machine.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, '.env.local');

let status;
try {
  status = execFileSync('npx', ['supabase', 'status', '-o', 'env'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
} catch {
  console.error('The local Supabase stack is not running. Start it with: npx supabase start');
  process.exit(1);
}
const stack = Object.fromEntries(
  [...status.matchAll(/^([A-Z_]+)="?([^"\n]*)"?$/gm)].map((match) => [match[1], match[2]]),
);
const wanted = {
  APP_ORIGIN: process.env.APP_ORIGIN ?? 'http://127.0.0.1:3000',
  SUPABASE_URL: stack.API_URL,
  SUPABASE_PUBLISHABLE_KEY: stack.PUBLISHABLE_KEY ?? stack.ANON_KEY,
  SUPABASE_SECRET_KEY: stack.SECRET_KEY ?? stack.SERVICE_ROLE_KEY,
  SUPABASE_DB_URL: stack.DB_URL,
  MAILPIT_URL: stack.MAILPIT_URL ?? stack.INBUCKET_URL,
};
const missing = Object.entries(wanted).filter(([, value]) => !value).map(([key]) => key);
if (missing.length > 0) {
  console.error(`Could not read from the local stack: ${missing.join(', ')}`);
  process.exit(1);
}

const lines = existsSync(file) ? readFileSync(file, 'utf8').split('\n') : [];
for (const [key, value] of Object.entries(wanted)) {
  const index = lines.findIndex((line) => line.startsWith(`${key}=`));
  if (index >= 0) lines[index] = `${key}=${value}`;
  else lines.push(`${key}=${value}`);
}
if (!lines.some((line) => line.startsWith('NEXT_PUBLIC_APP_ENV='))) lines.push('NEXT_PUBLIC_APP_ENV=development');
writeFileSync(file, `${lines.filter((line, i) => line !== '' || i < lines.length - 1).join('\n').trimEnd()}\n`);
console.log(`.env.local updated: ${Object.keys(wanted).join(', ')}`);
