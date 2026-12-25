import { homepageClips, homepageOriginal, type ClipThumbnail, type HomepageClip } from '@/content/homepage-clips';
import { readClipLink } from '@/lib/clips/link';
import type { Locale } from '@/lib/i18n/routing';
import { playerAddress, type PostedClip } from './clip-player';

/**
 * The published clips the homepage shows, read from `content/homepage-clips.ts`. The post's address
 * decides what plays; `platform` and `videoId` in the settings are there to be read by people, and
 * `npm test` compares them with it. No clip is stored here, only shown from its platform.
 */

/** YouTube's own frames of a video: its owner's cover, and three moments of it. Upright for a Short, wide for a long video. */
const FRAME: Record<ClipThumbnail, string> = { official: 'oardefault', start: 'oar1', middle: 'oar2', end: 'oar3' };
const WIDE_FRAME: Record<ClipThumbnail, string> = { official: 'maxresdefault', start: 'maxres1', middle: 'maxres2', end: 'maxres3' };

/** YouTube's pictures have fixed addresses. The last one exists for every video. TikTok and Instagram give theirs on request: clip-previews.ts. */
function previewsOf(entry: HomepageClip, id: string, wide: boolean): string[] {
  if (entry.platform !== 'youtube') return [];
  const names = wide ? [...new Set([WIDE_FRAME[entry.thumbnail], WIDE_FRAME.official, 'hqdefault'])] : [...new Set([FRAME[entry.thumbnail], entry.thumbnail === 'middle' ? FRAME.official : FRAME.middle, 'hqdefault'])];
  return names.map((name) => `https://i.ytimg.com/vi/${id}/${name}.jpg`);
}

/** One entry of the settings file, or null when its address is not one clip on the platform it names. */
export function readPostedClip(entry: HomepageClip, locale: Locale = 'ar', wide = false): PostedClip | null {
  const link = readClipLink(entry.url);
  if (!link.ok || link.platform !== entry.platform) return null;
  return {
    id: link.videoId,
    platform: entry.platform,
    url: entry.url.replace(/^http:/, 'https:'),
    creator: entry.creator,
    handle: entry.handle,
    title: locale === 'en' ? entry.titleEn : entry.title,
    category: entry.category,
    source: entry.source ?? null,
    wide,
    embeds: entry.embed !== false,
    previews: previewsOf(entry, link.videoId, wide),
  };
}

/** The clips by their `order`. A wrong address is left out; `npm test` names it. */
export const postedClips = (locale: Locale = 'ar'): readonly PostedClip[] =>
  [...homepageClips].sort((a, b) => a.order - b.order).map((entry) => readPostedClip(entry, locale)).filter((clip) => clip !== null);

/** The long video one of them was cut from, when the settings file names one. */
export const postedOriginal = (locale: Locale = 'ar'): PostedClip | null => homepageOriginal && readPostedClip(homepageOriginal, locale, true);

/** The origins of the players in use, for the pages' Content-Security-Policy. */
export const playerOrigins: readonly string[] = (() => {
  const original = postedOriginal();
  return [...new Set([...postedClips(), ...(original ? [original] : [])].filter((clip) => clip.embeds).map((clip) => new URL(playerAddress(clip, 'sound')).origin))];
})();
