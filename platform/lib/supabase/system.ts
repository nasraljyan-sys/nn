import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { CAMPAIGN_BUCKET, HEAD_BYTES, isUploadPath } from '@/lib/campaigns/file-type';
import { serverEnv } from '@/lib/env.server';
import { errorCodeOf, type ErrorCode } from '@/lib/errors';
import type { Database } from './database.types';

/**
 * The one place that uses the secret key, which bypasses Row Level Security.
 *
 * It is deliberately NOT exported as a general-purpose client. Each use is a named
 * function below, so adding one is a visible, reviewable change:
 *   - countAttempt: request limits, which must be counted before anyone is signed in.
 *   - submitInquiry: a visitor's campaign request or message; visitors have no account,
 *     and the public key may write nothing (migration 0013).
 *   - readUploadHead, attestUpload, discardUpload: looking inside a file that was just
 *     uploaded, saying what it is, and deleting it when it may not stay. Called only by
 *     lib/campaigns/uploads.ts and content-actions.ts.
 *   - listStaleUploads, runDueCampaigns: periodic work nobody in particular asks for.
 *     Called only by lib/campaigns/upkeep.ts, which also uses discardUpload.
 * Payment webhooks will be added here in their module.
 */
function systemClient() {
  const env = serverEnv();
  return createClient<Database>(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export interface AttemptResult {
  allowed: boolean;
  retryAfterSeconds?: number;
}

export async function countAttempt(bucket: string, subject: string): Promise<AttemptResult> {
  const { data, error } = await systemClient().rpc('cmd_rate_limit', { p_bucket: bucket, p_subject: subject });
  if (error || !data) {
    // If attempts cannot be counted, they are not allowed.
    console.error('rate limit check failed', error?.message);
    return { allowed: false, retryAfterSeconds: 60 };
  }
  const result = data as { allowed: boolean; retry_after_seconds?: number };
  return { allowed: result.allowed, retryAfterSeconds: result.retry_after_seconds };
}

export interface InquiryInput {
  kind: 'campaign' | 'contact';
  fullName: string;
  email: string;
  phone: string | null;
  orgName: string | null;
  details: Record<string, string | string[]>;
  locale: 'ar' | 'en';
}

/** Stores a validated request from the public site. Returns false when it could not be stored. */
export async function submitInquiry(input: InquiryInput): Promise<boolean> {
  const { error } = await systemClient().rpc('cmd_submit_inquiry', {
    p_kind: input.kind,
    p_full_name: input.fullName,
    p_email: input.email,
    p_phone: input.phone as string,
    p_org_name: input.orgName as string,
    p_details: input.details,
    p_locale: input.locale,
  });
  if (error) console.error('inquiry not stored', error.message);
  return !error;
}

// ── Campaign files ───────────────────────────────────────────────────────────
//
// Every function below takes a path that at some point came from a browser. It must have
// the form a campaign's upload has, in the one bucket they live in: with this key, any
// other name could reach any object of the project.

function checkUploadPath(bucket: string, path: string): void {
  if (bucket !== CAMPAIGN_BUCKET || !isUploadPath(path)) throw new Error('not the path of a campaign upload');
}

export interface UploadHead {
  /** The first 32 bytes, fewer when the file is shorter, none when it is empty. */
  head: Uint8Array;
  /** The real size, as storage counts it. */
  size: number;
  /** The type storage wrote down at the upload: what the browser declared then. Null when it cannot be read. */
  storedType: string | null;
}

/**
 * The first bytes and the real size of an uploaded object, or null when there is none.
 * Needs the secret key: until a file is registered nobody may read it, not even the person
 * who uploaded it. The bytes stay in lib/campaigns/uploads.ts.
 */
export async function readUploadHead(bucket: string, path: string): Promise<UploadHead | null> {
  checkUploadPath(bucket, path);
  const env = serverEnv();
  try {
    const response = await fetch(`${env.SUPABASE_URL.replace(/\/+$/, '')}/storage/v1/object/${bucket}/${path}`, {
      headers: { authorization: `Bearer ${env.SUPABASE_SECRET_KEY}`, apikey: env.SUPABASE_SECRET_KEY, range: `bytes=0-${HEAD_BYTES - 1}` },
      cache: 'no-store',
      redirect: 'error',
    });
    const size = /^bytes 0-\d+\/(\d+)$/.exec(response.headers.get('content-range') ?? '')?.[1];
    if (response.status === 206 && size !== undefined) {
      return { head: new Uint8Array(await response.arrayBuffer()).subarray(0, HEAD_BYTES), size: Number(size), storedType: response.headers.get('content-type') };
    }
    // The body is not wanted: a service that ignored the range would be sending the whole file.
    await response.body?.cancel();
    // An empty object has no first byte to give, and storage says so with this status.
    if (response.status === 416) return { head: new Uint8Array(), size: 0, storedType: null };
    if (response.status !== 400 && response.status !== 404) console.error('upload not readable', response.status);
  } catch (error) {
    console.error('upload not readable', error instanceof Error ? error.message : 'unknown');
  }
  return null;
}

/**
 * Records what the server saw inside an uploaded file; without this the database registers
 * no file. Needs the secret key: if a person could say it themselves it would prove nothing.
 * Null when it is recorded, otherwise the refusal.
 */
export async function attestUpload(bucket: string, path: string, mime: string, size: number): Promise<ErrorCode | null> {
  checkUploadPath(bucket, path);
  const { error } = await systemClient().rpc('cmd_file_attest', { p_bucket: bucket, p_path: path, p_mime: mime, p_size: size });
  if (!error) return null;
  const code = errorCodeOf(error.message);
  if (code === 'INTERNAL') console.error('upload not attested', error.message);
  return code;
}

/**
 * Deletes an uploaded object that no record points at. The database is asked first and has
 * the last word: a registered file is never deleted here. Needs the secret key: nobody else
 * may delete from storage. True when nothing is left at the path.
 *
 * Who may cause this, and when, is decided by the callers — see `attachUpload`.
 */
export async function discardUpload(bucket: string, path: string): Promise<boolean> {
  checkUploadPath(bucket, path);
  const system = systemClient();
  const { data: released, error } = await system.rpc('cmd_file_release', { p_bucket: bucket, p_path: path });
  if (error) console.error('upload not released', error.message);
  if (error || released !== true) return false;
  const { error: kept } = await system.storage.from(bucket).remove([path]);
  if (kept) console.error('upload not deleted', kept.message); // the sweep finds it again
  return !kept;
}

/**
 * Uploads that no record points at, older than so many hours, oldest first, at most 200.
 * Needs the secret key: they belong to many people, and nobody sees them. The database never
 * lists one younger than an hour, whatever is asked.
 */
export async function listStaleUploads(olderThanHours: number): Promise<{ bucket: string; path: string }[]> {
  const { data, error } = await systemClient().rpc('upload_orphans', { p_older_than: `${Math.max(1, Math.ceil(olderThanHours))} hours` });
  if (error) {
    console.error('stale uploads not listed', error.message);
    return [];
  }
  return data.filter(({ bucket, path }) => bucket === CAMPAIGN_BUCKET && isUploadPath(path)).map(({ bucket, path }) => ({ bucket, path }));
}

/**
 * Completes the campaigns whose end day has passed, and says how many (BR-2.7). Needs the
 * secret key: the step is the system's own and is recorded as such, whoever's page led to it.
 */
export async function runDueCampaigns(): Promise<number> {
  const { data, error } = await systemClient().rpc('cmd_run_due_campaigns');
  if (error) console.error('due campaigns not completed', error.message);
  return data ?? 0;
}
