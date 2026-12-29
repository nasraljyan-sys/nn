import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { coverTypes } from '@/lib/campaigns/cover';
import { HEAD_BYTES, downloadName, isUploadBucket, isUploadPath } from '@/lib/campaigns/file-type';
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
 *     lib/campaigns/uploads.ts, content-actions.ts and lib/rewards/proof.ts.
 *   - signDownload: the one-minute address a stored file is downloaded from. Nobody signed
 *     in may read the bucket, so a file leaves only after `cmd_file_open` has agreed and
 *     written the opening down. Called only by `openFile` in lib/campaigns/uploads.ts.
 *   - readCover: the picture of a campaign that is shown to everybody. Visitors have no account
 *     and nobody may read the bucket; the database answers only for a file that is a cover now.
 *     Called only by app/api/covers.
 *   - removeExpiredProofs: deleting the proofs of views that are past the agency's own time
 *     limit (BUSINESS-RULES §10). Called only by lib/campaigns/upkeep.ts.
 *   - claimEmails, emailDone: the addresses and texts of the notification emails that wait, and
 *     what became of each. Called only by lib/notices/deliver.ts.
 *   - claimPlatformReads, platformReadDone: the clips whose turn it is to be read from their
 *     platform, and what it answered. Called only by lib/platforms/sync.ts.
 *   - closeLogin: removing the sign-in of a person whose account the owner has just erased (BR §10).
 *     Called only by lib/account/actions.ts, with a person the database itself named.
 *   - listStaleUploads, runDueCampaigns, runDueClips, runDueRewards, runReconciliation: periodic work nobody in
 *     particular asks for. Called only by lib/campaigns/upkeep.ts, which also uses discardUpload.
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

// ── Uploaded files ───────────────────────────────────────────────────────────
//
// Every function below takes a path that at some point came from a browser. It must have
// the form an upload has, in one of the two buckets they live in: with this key, any other
// name could reach any object of the project.

function checkUploadPath(bucket: string, path: string): void {
  if (!isUploadBucket(bucket) || !isUploadPath(path)) throw new Error('not the path of an upload');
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

/** How long a download address is good for. It is followed at once. */
const DOWNLOAD_SECONDS = 60;

/**
 * An address a stored file can be downloaded from for one minute, or null when none could be
 * made. Needs the secret key: nobody signed in may read the bucket. If they could, they
 * would ask storage for the file themselves, and no record of the opening would exist.
 *
 * This function decides nothing about who may have the file. Its one caller, `openFile`,
 * first runs `cmd_file_open` under the person's own session — the database agrees and writes
 * the opening down — and passes on the bucket and the path of that answer, never anything
 * from the request. The file always arrives as a download under a name made here from the
 * item's title: without the `download` option storage would leave it to the browser to show it.
 */
export async function signDownload(bucket: string, path: string, title: string | null, mime: string): Promise<string | null> {
  checkUploadPath(bucket, path);
  const { data, error } = await systemClient().storage.from(bucket).createSignedUrl(path, DOWNLOAD_SECONDS, { download: downloadName(title, mime) });
  if (error || !data?.signedUrl) {
    console.error('download address not signed', error?.message);
    return null;
  }
  return data.signedUrl;
}

/**
 * The picture that is the cover of some campaign at this moment, or null for every other file.
 * Needs the secret key: a visitor has no account, and nobody may read the bucket. The bucket and
 * the path are the database's own answer (`campaign_cover`), never anything from the request.
 */
export async function readCover(fileId: string): Promise<{ picture: Blob; mime: string } | null> {
  const system = systemClient();
  const { data, error } = await system.rpc('campaign_cover', { p_file: fileId });
  if (error) console.error('cover not looked up', error.message);
  const cover = data as { bucket: string; path: string; mime: string } | null;
  if (error || !cover || !coverTypes.includes(cover.mime)) return null;
  checkUploadPath(cover.bucket, cover.path);
  const { data: picture, error: unread } = await system.storage.from(cover.bucket).download(cover.path);
  if (unread) console.error('cover not read', unread.message);
  return picture ? { picture, mime: cover.mime } : null;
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
  return data.filter(({ bucket, path }) => isUploadBucket(bucket) && isUploadPath(path)).map(({ bucket, path }) => ({ bucket, path }));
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

/**
 * Closes the clips whose time to fix has run out, and says how many (BR-3.6). Needs the
 * secret key: no person decides this, so the rejection it writes names none.
 */
export async function runDueClips(): Promise<number> {
  const { data, error } = await systemClient().rpc('cmd_run_due_clips');
  if (error) console.error('due clips not closed', error.message);
  return data ?? 0;
}

/**
 * Makes available the rewards whose hold has ended and that nothing holds back, and says how
 * many (BR-5.5). Needs the secret key: no person decides it, and none may hurry it.
 */
export async function runDueRewards(): Promise<number> {
  const { data, error } = await systemClient().rpc('cmd_run_due_rewards');
  if (error) console.error('due rewards not released', error.message);
  return data ?? 0;
}

/**
 * Checks the ledger against itself and the records (BR-6.16); the database runs it at most once
 * an hour and tells finance of a difference. Needs the secret key: no person asks for it.
 */
export async function runReconciliation(): Promise<void> {
  const { error } = await systemClient().rpc('cmd_run_reconciliation');
  if (error) console.error('ledger not checked', error.message);
}

/**
 * Deletes the proofs whose campaign was settled longer ago than the agency keeps them, a few
 * at a time, and says how many. The database names them, and records each one only after its
 * file is gone: a call that stops halfway is finished by the next. Needs the secret key:
 * nobody else may delete from storage.
 */
export async function removeExpiredProofs(limit = 10): Promise<number> {
  const system = systemClient();
  const { data, error } = await system.rpc('expired_proofs');
  if (error) {
    console.error('expired proofs not listed', error.message);
    return 0;
  }
  let removed = 0;
  for (const { file_id, bucket, path } of data.slice(0, limit)) {
    checkUploadPath(bucket, path);
    const { error: kept } = await system.storage.from(bucket).remove([path]);
    if (kept) {
      console.error('expired proof not deleted', kept.message);
      continue;
    }
    const { data: noted, error: unnoted } = await system.rpc('cmd_proof_removed', { p_file: file_id });
    if (unnoted) console.error('removal of a proof not recorded', unnoted.message);
    else if (noted) removed += 1;
  }
  return removed;
}

export interface ClaimedEmail {
  notification_id: string;
  email: string;
  locale: string;
  subject: string;
  body: string;
  link: string | null;
}

/**
 * Takes the notification emails that wait, so that no other process sends them too. Needs the
 * secret key: they belong to many people, and an address is nobody else's to read.
 */
export async function claimEmails(limit: number): Promise<ClaimedEmail[]> {
  const { data, error } = await systemClient().rpc('cmd_emails_claim', { p_limit: limit });
  if (error) console.error('emails not claimed', error.message);
  return data ?? [];
}

/** Writes down that an email went, or why it did not. */
export async function emailDone(notificationId: string, failure: string | null): Promise<void> {
  const { error } = await systemClient().rpc('cmd_email_done', { p_notification: notificationId, p_sent: failure === null, p_error: failure ?? undefined });
  if (error) console.error('email not recorded', error.message);
}

export type ClaimedRead = Database['public']['Functions']['cmd_platform_reads_claim']['Returns'][number];

/** Takes the clips due a reading from their platform. Empty while the platform's switch is off. */
export async function claimPlatformReads(platform: Database['public']['Enums']['platform_t'], limit: number): Promise<ClaimedRead[]> {
  const { data, error } = await systemClient().rpc('cmd_platform_reads_claim', { p_platform: platform, p_limit: limit });
  if (error) console.error('platform readings not claimed', error.message);
  return data ?? [];
}

/** Records what a platform answered for a clip. The database decides whether it counts. */
export async function platformReadDone(clipId: string, answer: { views: number; ownerMatches: boolean | null } | { problem: string }): Promise<boolean> {
  const { data, error } = await systemClient().rpc('cmd_platform_read_done', {
    p_clip: clipId,
    // The generated types do not know that these three may be null.
    p_views: ('views' in answer ? answer.views : null) as number,
    p_owner_ok: ('views' in answer ? answer.ownerMatches : null) as boolean,
    p_problem: ('problem' in answer ? answer.problem : null) as string,
  });
  if (error) console.error('platform reading not recorded', error.message);
  return data === 'approved' || data === 'waiting';
}

/**
 * Removes the sign-in of an erased person: the email, the password and every session. Needs the
 * secret key: only the sign-in service holds them. The row itself stays, emptied, because the
 * books point at it. True when nothing is left and that is written down; the owner's list offers
 * it again otherwise.
 */
export async function closeLogin(userId: string): Promise<boolean> {
  const system = systemClient();
  const { error } = await system.auth.admin.deleteUser(userId, true);
  if (error && error.status !== 404) {
    console.error('sign-in not removed', error.message);
    return false;
  }
  const { data, error: unnoted } = await system.rpc('cmd_login_closed', { p_user: userId });
  if (unnoted) console.error('removal of a sign-in not recorded', unnoted.message);
  return data === true;
}
