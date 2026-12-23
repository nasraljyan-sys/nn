import 'server-only';
import { claimPlatformReads, platformReadDone } from '@/lib/supabase/system';
import { connectedAdapters } from './adapter';

const AT_ONCE = 5;

/**
 * Reads the views of the clips whose turn it is, one batch from each connected platform, and
 * says how many readings were recorded. A platform that cannot be read leaves its clips where
 * they were, on the list of those read by hand, and is asked again later.
 */
export async function syncPlatforms(): Promise<number> {
  let recorded = 0;
  for (const adapter of connectedAdapters()) {
    const clips = await claimPlatformReads(adapter.platform, adapter.batch);
    if (clips.length === 0) continue;
    const answers = await adapter.read(clips.map((clip) => ({ id: clip.video_id, handle: clip.handle }))).catch((error: unknown) => {
      console.error(`${adapter.platform} not read`, error instanceof Error ? error.message : 'unknown');
      return null;
    });
    for (let from = 0; from < clips.length; from += AT_ONCE) {
      const done = await Promise.all(clips.slice(from, from + AT_ONCE).map((clip) => platformReadDone(clip.clip_id, answers?.get(clip.video_id) ?? { problem: 'unavailable' })));
      recorded += done.filter(Boolean).length;
    }
  }
  return recorded;
}
