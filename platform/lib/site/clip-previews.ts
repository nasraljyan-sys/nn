import 'server-only';
import { unstable_cache } from 'next/cache';
import type { Locale } from '@/lib/i18n/routing';
import type { PostedClip } from './clip-player';
import { postedClips } from './posted-clips';

/**
 * TikTok and Instagram sign the address of a clip's cover for a limited time, so the public pages ask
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

interface TiktokPost {
  video?: { cover?: unknown; originCover?: unknown };
  author?: { avatarLarger?: unknown; avatarMedium?: unknown };
}
function readTiktokPage(page: string): TiktokPost {
  const data = /<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>(.*?)<\/script>/s.exec(page)?.[1];
  if (!data) return {};
  return (JSON.parse(data) as { __DEFAULT_SCOPE__?: Record<string, { itemInfo?: { itemStruct?: TiktokPost } }> }).__DEFAULT_SCOPE__?.['webapp.video-detail']?.itemInfo?.itemStruct ?? {};
}
const tiktokPictures = (...addresses: unknown[]) => addresses.filter((one): one is string => typeof one === 'string' && /^https:\/\/[a-z0-9.-]+\.tiktokcdn(?:-[a-z]+)?\.com\//.test(one));

/** Exported for the test. The covers a clip's public TikTok page names, the owner's choice first. */
export function tiktokCovers(page: string): string[] {
  const { video } = readTiktokPage(page);
  return tiktokPictures(video?.cover, video?.originCover);
}
/** Exported for the test. The profile picture of the account that posted it. */
export function tiktokAvatar(page: string): string[] {
  const { author } = readTiktokPage(page);
  return tiktokPictures(author?.avatarLarger, author?.avatarMedium).slice(0, 1);
}

const COVERS = {
  tiktok: async (url: string) => tiktokCovers(await (await ask(url)).text()),
  avatar: async (url: string) => tiktokAvatar(await (await ask(url)).text()),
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

async function pictures(kind: keyof typeof COVERS, url: string): Promise<readonly string[]> {
  if ((resting.get(kind + url) ?? 0) > Date.now()) return [];
  try {
    return await cover(kind, url, Math.floor(Date.now() / (20 * HOUR)));
  } catch {
    resting.set(kind + url, Date.now() + HOUR / 6);
    return [];
  }
}

/** The clip with the pictures its platform offers now. YouTube's have fixed addresses and are already there. */
export const withPreviews = async (clip: PostedClip): Promise<PostedClip> => (clip.platform === 'youtube' ? clip : { ...clip, previews: await pictures(clip.platform, clip.url) });
/** The profile picture of the account that posted this TikTok clip, or null when TikTok does not answer. */
export const avatarOf = async (url: string): Promise<string | null> => (await pictures('avatar', url))[0] ?? null;

export const clipsWithPreviews = (locale: Locale): Promise<readonly PostedClip[]> =>
  Promise.all(postedClips(locale).map(withPreviews));
