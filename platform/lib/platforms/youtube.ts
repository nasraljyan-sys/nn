import 'server-only';
import { z } from 'zod';
import type { Answer, PlatformAdapter } from './adapter';

/**
 * YouTube Data API v3, public figures only: no consent of the channel is needed, one unit of
 * the daily quota for each call of up to 50 videos and one more for their channels. Written
 * from Google's discovery document (revision 20261222) and never run against the real service.
 *
 * `viewCount` counts from the moment playback begins, also for Shorts.
 */
const API = 'https://youtube.googleapis.com/youtube/v3/';

const count = z.string().regex(/^\d{1,13}$/).transform(Number);
const videosAnswer = z.object({
  items: z
    .array(z.object({ id: z.string(), snippet: z.object({ channelId: z.string() }).optional(), statistics: z.object({ viewCount: count.optional().catch(undefined) }).optional() }))
    .default([]),
});
const channelsAnswer = z.object({ items: z.array(z.object({ id: z.string(), snippet: z.object({ customUrl: z.string().optional() }).optional() })).default([]) });

const plain = (handle: string) => handle.trim().replace(/^@/, '').toLowerCase();

export function youtube(key: string): PlatformAdapter {
  async function get<T>(path: 'videos' | 'channels', part: string, ids: readonly string[], shape: z.ZodType<T>): Promise<T> {
    const url = new URL(path, API);
    url.search = new URLSearchParams({ part, id: ids.join(','), maxResults: '50' }).toString();
    // The key travels in a header, so that no address that might be written down holds it.
    const response = await fetch(url, { headers: { 'x-goog-api-key': key }, redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`YouTube answered ${response.status}`);
    }
    return shape.parse(await response.json());
  }

  return {
    platform: 'youtube',
    batch: 50,
    async read(videos) {
      const { items } = await get('videos', 'snippet,statistics', videos.map((video) => video.id), videosAnswer);
      const found = new Map(items.map((item) => [item.id, item]));
      const channelIds = [...new Set(items.flatMap((item) => item.snippet?.channelId ?? []))];
      // Whose the videos are is worth knowing and not worth losing the figures for.
      const channels = channelIds.length === 0 ? null : await get('channels', 'snippet', channelIds, channelsAnswer).catch(() => null);
      const handles = new Map(channels?.items.map((item) => [item.id, item.snippet?.customUrl]));

      const answers = new Map<string, Answer>();
      for (const { id, handle } of videos) {
        const item = found.get(id);
        const views = item?.statistics?.viewCount;
        const channel = item?.snippet?.channelId;
        const owner = channel === undefined ? undefined : handles.get(channel);
        // An old custom address is not the channel's handle, so only an @handle can disagree.
        const ownerMatches = channel === undefined ? null : plain(channel) === plain(handle) ? true : owner?.startsWith('@') ? plain(owner) === plain(handle) : null;
        answers.set(id, !item ? { problem: 'not_found' } : views === undefined ? { problem: 'no_figure' } : { views, ownerMatches });
      }
      return answers;
    },
  };
}
