// Access to the local Supabase stack for tests: the real auth service, the real Data API,
// and a direct database connection for fixtures. Values come from .env.local
// (`npm run env:local`); they are the local stack's defaults, not secrets.
import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import pg from 'pg';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { totp } from './totp';

try {
  process.loadEnvFile(path.join(import.meta.dirname, '..', '..', '.env.local'));
} catch {
  // CI provides the variables directly.
}

function need(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Start the local stack and run: npm run env:local`);
  return value;
}

export const stack = {
  get url() { return need('SUPABASE_URL'); },
  get publishableKey() { return need('SUPABASE_PUBLISHABLE_KEY'); },
  get secretKey() { return need('SUPABASE_SECRET_KEY'); },
  get dbUrl() { return need('SUPABASE_DB_URL'); },
  get mailUrl() { return need('MAILPIT_URL'); },
  get appUrl() { return process.env.APP_ORIGIN ?? 'http://127.0.0.1:3000'; },
};

export const PASSWORD = 'correct horse battery staple';

let pool: pg.Pool | undefined;
export function stackPool(): pg.Pool {
  pool ??= new pg.Pool({ connectionString: stack.dbUrl, max: 10 });
  return pool;
}
export async function closeStackPool(): Promise<void> {
  await pool?.end();
  pool = undefined;
}

/**
 * Empties the local stack the way every stack run begins (tests/stack/global-setup.ts), for
 * the end of a file that leaves campaigns behind: they cannot be deleted one by one, and
 * direct-api.test.ts compares every row there is, whichever file runs first. Not a blocking
 * call like the one of the global set-up: the test runner has to hear from its worker.
 */
export async function emptyStack(): Promise<void> {
  await closeStackPool();
  await promisify(execFile)('npx', ['supabase', 'db', 'reset', '--no-seed'], {
    cwd: path.join(import.meta.dirname, '..', '..'),
    env: { ...process.env, DO_NOT_TRACK: '1' },
  });
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };
export const adminClient = (): SupabaseClient => createClient(stack.url, stack.secretKey, options);
export const browserClient = (): SupabaseClient => createClient(stack.url, stack.publishableKey, options);

/** Creates a confirmed account through the auth service's admin API. Returns its id. */
export async function createAccount(email: string, password = PASSWORD): Promise<string> {
  const { data, error } = await adminClient().auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw new Error(`createUser ${email}: ${error?.message}`);
  return data.user.id;
}

export interface Session {
  client: SupabaseClient;
  token: () => Promise<string>;
}

/** Signs in with a password, as a browser would with the public key. */
export async function signIn(email: string, password = PASSWORD): Promise<Session> {
  const client = browserClient();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`signIn ${email}: ${error.message}`);
  return {
    client,
    token: async () => {
      const { data } = await client.auth.getSession();
      if (!data.session) throw new Error('no session');
      return data.session.access_token;
    },
  };
}

/** Sets up an authenticator for the signed-in account and completes the second step. Returns the secret. */
export async function addAuthenticator(session: Session): Promise<string> {
  const { data, error } = await session.client.auth.mfa.enroll({ factorType: 'totp' });
  if (error || !data) throw new Error(`enroll: ${error?.message}`);
  const verified = await session.client.auth.mfa.challengeAndVerify({ factorId: data.id, code: totp(data.totp.secret) });
  if (verified.error) throw new Error(`verify: ${verified.error.message}`);
  return data.totp.secret;
}

export interface RestResult {
  status: number;
  body: unknown;
  /** PostgreSQL or PostgREST error code, when the call was refused. */
  code?: string;
}

/** A raw call to the Data API. `token` null means "public key only" (the role anon). */
export async function rest(token: string | null, pathAndQuery: string, init: RequestInit = {}): Promise<RestResult> {
  const response = await fetch(`${stack.url}/rest/v1/${pathAndQuery}`, {
    ...init,
    headers: {
      apikey: stack.publishableKey,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      'content-type': 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    },
  });
  const text = await response.text();
  let body: unknown = text;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    // not JSON
  }
  const code = body && typeof body === 'object' && 'code' in body ? String((body as { code: unknown }).code) : undefined;
  return { status: response.status, body, code };
}

export function decodeJwt(token: string): Record<string, unknown> {
  return JSON.parse(Buffer.from(token.split('.')[1]!, 'base64url').toString('utf8')) as Record<string, unknown>;
}

/** The newest email sent to `address`, read from the local mail catcher. Waits up to 10 s. */
export async function latestEmail(address: string, sentAfter = 0): Promise<{ subject: string; html: string; links: string[] }> {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const list = (await (await fetch(`${stack.mailUrl}/api/v1/search?query=${encodeURIComponent(`to:${address}`)}`)).json()) as {
      messages: Array<{ ID: string; Subject: string; Created: string }>;
    };
    const message = list.messages.find((m) => new Date(m.Created).getTime() >= sentAfter);
    if (message) {
      const full = (await (await fetch(`${stack.mailUrl}/api/v1/message/${message.ID}`)).json()) as { HTML: string };
      const links = [...full.HTML.matchAll(/href="([^"]+)"/g)].map((m) => m[1]!.replace(/&amp;/g, '&'));
      return { subject: message.Subject, html: full.HTML, links };
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`no email arrived for ${address}`);
}
