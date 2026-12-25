import 'server-only';
import type { PostedClip } from './clip-player';
import { postedClips } from './posted-clips';

/**
 * TikTok gives a clip's preview picture through its public oEmbed address, signed for a limited
 * time, so it is asked for again every hour. YouTube's pictures have fixed addresses and need no
 * request. When TikTok does not answer, the card shows the platform's mark instead.
 */
async function tiktokPreview(url: string): Promise<string[]> {
  try {
    const answer = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(2500) });
    if (!answer.ok) return [];
    const { thumbnail_url: picture } = (await answer.json()) as { thumbnail_url?: unknown };
    return typeof picture === 'string' && /^https:\/\/[a-z0-9.-]+\.tiktokcdn(?:-[a-z]+)?\.com\//.test(picture) ? [picture] : [];
  } catch {
    return [];
  }
}

export function clipsWithPreviews(): Promise<readonly PostedClip[]> {
  return Promise.all(postedClips.map(async (clip) => (clip.platform === 'tiktok' ? { ...clip, previews: await tiktokPreview(clip.url) } : clip)));
}
