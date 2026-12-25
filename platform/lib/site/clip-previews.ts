import 'server-only';
import { unstable_cache } from 'next/cache';
import type { Locale } from '@/lib/i18n/routing';
import type { PostedClip } from './clip-player';
import { postedClips } from './posted-clips';

/**
 * TikTok and Instagram sign the address of a clip's cover for a limited time, so the homepage asks
 * them for it again every hour and keeps only that address. A cover is never stored here. When a
 * platform does not answer, the card shows the platform's mark and the creator's name instead.
 *
 *   TikTok      the clip's public page, which names its cover (its oEmbed answer no longer does)
 *   Instagram   its public oEmbed answer
 */
const HOUR = 3_600_000;
const PATIENCE = 4000;

async function ask(url: string): Promise<Response> {
  const answer = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(PATIENCE) });
  if (!answer.ok) throw new Error(`${answer.status}`);
  return answer;
}

/** Exported for the test. The covers a clip's public TikTok page names, the owner's choice first. */
export function tiktokCovers(page: string): string[] {
  const data = /<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>(.*?)<\/script>/s.exec(page)?.[1];
  if (!data) return [];
  const video = (JSON.parse(data) as { __DEFAULT_SCOPE__?: Record<string, { itemInfo?: { itemStruct?: { video?: { cover?: unknown; originCover?: unknown } } } }> }).__DEFAULT_SCOPE__?.['webapp.video-detail']?.itemInfo?.itemStruct?.video;
  return [video?.cover, video?.originCover].filter((cover): cover is string => typeof cover === 'string' && /^https:\/\/[a-z0-9.-]+\.tiktokcdn(?:-[a-z]+)?\.com\//.test(cover));
}

const COVERS = {
  tiktok: async (url: string) => tiktokCovers(await (await ask(url)).text()),
  instagram: async (url: string) => {
    const { thumbnail_url: cover } = (await (await ask(`https://www.instagram.com/api/v1/oembed/?url=${encodeURIComponent(url)}`)).json()) as { thumbnail_url?: unknown };
    return typeof cover === 'string' && /^https:\/\/[a-z0-9.-]+\.(?:cdninstagram\.com|fbcdn\.net)\//.test(cover) ? [cover] : [];
  },
};

/** `period` is part of the key, so an address too old to work is never served. Nothing found is an error, so that it is not remembered. */
const cover = unstable_cache(async (platform: keyof typeof COVERS, url: string, period: number) => {
  const found = await COVERS[platform](url);
  if (!found.length) throw new Error(`no cover for ${url} (${period})`);
  return found;
}, ['clip-cover'], { revalidate: 3600 });

/** Clips whose platform did not answer are left alone for a while, so that they do not hold up every visit. */
const resting = new Map<string, number>();

async function previewsOf({ platform, url, previews }: PostedClip): Promise<readonly string[]> {
  if (platform === 'youtube' || (resting.get(url) ?? 0) > Date.now()) return previews;
  try {
    return await cover(platform, url, Math.floor(Date.now() / (20 * HOUR)));
  } catch {
    resting.set(url, Date.now() + HOUR / 6);
    return previews;
  }
}

export const clipsWithPreviews = (locale: Locale): Promise<readonly PostedClip[]> =>
  Promise.all(postedClips(locale).map(async (clip) => ({ ...clip, previews: await previewsOf(clip) })));
