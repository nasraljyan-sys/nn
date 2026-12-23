import 'server-only';
import { deliverEmails } from '@/lib/notices/deliver';
import { syncPlatforms } from '@/lib/platforms/sync';
import { discardUpload, listStaleUploads, removeExpiredProofs, runDueCampaigns, runDueClips, runDueRewards, runReconciliation } from '@/lib/supabase/system';

/**
 * The periodic work of campaigns, their clips and rewards. There is no scheduler yet, so the agency's
 * pages about them set it off; when one exists it calls the same functions and `upkeep` goes.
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

const EVERY_MS = 5 * 60 * 1000;
let lastRun: number | null = null;

/**
 * Completes the campaigns that are due, closes the clips whose time to fix has run out,
 * releases the rewards whose hold has ended, sweeps a few stale uploads, deletes the proofs past
 * their time, checks the ledger against the records (BR-6.16, once an hour), sends the emails
 * that wait and reads views from the platforms that are connected, at most once every five
 * minutes in each server process. Waits for all of it, so the page that called it shows the result, and never throws: a page does
 * not fail because the housekeeping did.
 */
export async function upkeep(): Promise<void> {
  const now = Date.now();
  if (lastRun !== null && now - lastRun < EVERY_MS) return;
  lastRun = now; // before the work, so that two pages opened together run it once
  const results = await Promise.allSettled([runDueCampaigns(), runDueClips(), runDueRewards(), sweepStaleUploads(), removeExpiredProofs(), runReconciliation(), deliverEmails(), syncPlatforms()]);
  for (const result of results) {
    if (result.status === 'rejected') console.error('campaign upkeep failed', result.reason instanceof Error ? result.reason.message : 'unknown');
  }
}
