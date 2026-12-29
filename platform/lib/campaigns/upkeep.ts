import 'server-only';
import { serverEnv } from '@/lib/env.server';
import { deliverEmails } from '@/lib/notices/deliver';
import { syncPlatforms } from '@/lib/platforms/sync';
import { discardUpload, listStaleUploads, removeExpiredProofs, runDueCampaigns, runDueClips, runDueRewards, runReconciliation } from '@/lib/supabase/system';

/**
 * The periodic work of campaigns, their clips and rewards. On the host a scheduler does it every few
 * minutes (`runPeriodicWork`, called by app/api/v1/cron/upkeep). Where there is none, on a developer's
 * machine or in the preview, the agency's pages set it off (`upkeep`).
 */

/** Storage honours an upload address for about two hours. Six leave ample room for a file still on its way. */
export const STALE_UPLOAD_HOURS = 6;

/** Deletes stored files that were never registered. Returns how many went; the rest wait for the next call. */
export async function sweepStaleUploads({ olderThanHours = STALE_UPLOAD_HOURS, limit = 10 }: { olderThanHours?: number; limit?: number } = {}): Promise<number> {
  const stale = await listStaleUploads(olderThanHours);
  let discarded = 0;
  for (const { bucket, path } of stale.slice(0, limit)) {
    if (await discardUpload(bucket, path)) discarded += 1;
  }
  return discarded;
}

/** One question to the database each, and what the agency's pages show depends on them. */
const quick = { campaigns: runDueCampaigns, clips: runDueClips, rewards: runDueRewards };
/** What nobody opening a page should wait for: storage, the mail server and the platforms. */
const slow = { uploads: () => sweepStaleUploads(), proofs: () => removeExpiredProofs(), ledger: runReconciliation, emails: () => deliverEmails(), platforms: syncPlatforms };

/** Runs each of them and waits for all. One that fails is written in the log and does not stop the others. Returns the names of those. */
async function run(tasks: Record<string, () => Promise<unknown>>): Promise<string[]> {
  const names = Object.keys(tasks);
  const results = await Promise.allSettled(names.map(async (name) => tasks[name]!()));
  return names.filter((name, index) => {
    const result = results[index]!;
    if (result.status === 'rejected') console.error('campaign upkeep failed', name, result.reason instanceof Error ? result.reason.message : 'unknown');
    return result.status === 'rejected';
  });
}

/**
 * All of it, now, and the names of what failed: completes the campaigns that are due, closes the clips
 * whose time to fix has run out, releases the rewards whose hold has ended, sweeps a few stale uploads,
 * deletes the proofs past their time, checks the ledger against the records (BR-6.16, once an hour),
 * sends the emails that wait and reads views from the platforms that are connected. Called twice, or
 * twice at the same moment, it does nothing twice: the database hands each piece to one caller.
 */
export const runPeriodicWork = (): Promise<string[]> => run({ ...quick, ...slow });

const EVERY_MS = 5 * 60 * 1000;
let lastRun: number | null = null;

/**
 * What an agency page sets off before it is shown, at most once every five minutes in each server
 * process: everything where there is no scheduler, and only the quick part where there is one. Waits
 * for it, so the page that called it shows the result, and never throws: a page does not fail because
 * the housekeeping did.
 */
export async function upkeep(): Promise<void> {
  const now = Date.now();
  if (lastRun !== null && now - lastRun < EVERY_MS) return;
  lastRun = now; // before the work, so that two pages opened together run it once
  await run(serverEnv().CRON_SECRET ? quick : { ...quick, ...slow });
}
