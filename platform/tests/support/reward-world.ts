// Readings, flags and rewards for tests that need a clip somewhere along that way. Not a test
// itself. Built on clip-world.ts and in the same way: every step is the real command, called
// with the token of a person allowed to call it. Written straight into the database: only the
// clip's submission, moved two hours back, because a reading cannot be older than its clip.
import { agencyPerson, as, sendTo, type WorldPerson } from './campaign-world';
import { clipAt, sharedReviewer, type ClipOptions, type ClipTarget, type ClipWorld } from './clip-world';
import { samples } from './sample-files';
import { adminClient, stackPool } from './stack';

let second: Promise<WorldPerson> | undefined;
/** The person who approves what `sharedReviewer` entered. */
export function secondReviewer(): Promise<WorldPerson> {
  second ??= agencyPerson(['reviewer']);
  second.catch(() => (second = undefined));
  return second;
}

/** A clip as `clipAt` makes it, submitted two hours ago, whose reward is held for no time at all unless said otherwise. */
export async function earningClip(target: ClipTarget = 'approved', options: ClipOptions = {}): Promise<ClipWorld> {
  const world = await clipAt(target, { ...options, campaign: { ...options.campaign, terms: { hold_days: 0, ...options.campaign?.terms } } });
  await stackPool().query(`update public.clips set submitted_at = submitted_at - interval '2 hours' where id = $1`, [world.clipId]);
  return world;
}

/** Enters a reading with a sample picture as its proof. Returns the reading and its proof's file. */
export async function enterReading(clipId: string, views: number, by?: WorldPerson, minutesAgo = 1): Promise<{ snapshotId: string; fileId: string }> {
  const who = by ?? (await sharedReviewer());
  const sample = samples['image/png'];
  const { bucket, path } = await as<{ bucket: string; path: string }>(who, 'cmd_view_proof_prepare', { p_clip: clipId, p_mime: sample.mimeType, p_size: sample.buffer.length });
  await sendTo(who, bucket, path, sample);
  const made = await as<{ snapshot_id: string; file_id: string }>(who, 'cmd_view_reading_record', {
    p_clip: clipId,
    p_views: views,
    p_captured_at: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
    p_path: path,
  });
  return { snapshotId: made.snapshot_id, fileId: made.file_id };
}

export async function approvedReading(clipId: string, views: number): Promise<{ snapshotId: string; fileId: string }> {
  const made = await enterReading(clipId, views);
  await as(await secondReviewer(), 'cmd_view_reading_approve', { p_snapshot: made.snapshotId });
  return made;
}

/** The periodic task that makes rewards available. It releases every hold that is due, not only one clip's. */
export async function runRewardsTask(): Promise<number> {
  const { data, error } = await adminClient().rpc('cmd_run_due_rewards');
  if (error) throw new Error(`cmd_run_due_rewards: ${error.message}`);
  return data as number;
}
