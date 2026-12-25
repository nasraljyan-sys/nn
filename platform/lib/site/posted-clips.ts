import { homepageClips, homepageEpisode, type HomepageClip } from '@/content/homepage-clips';
import { readClipLink } from '@/lib/clips/link';
import type { PostedClip, PostedPlatform } from './clip-player';

/**
 * The published clips the homepage shows, read from `content/homepage-clips.ts`. Everything a
 * card needs is worked out from the post's address: its platform, the platform's own player and
 * the preview picture it offers. No clip is stored here, and nothing of a platform's is loaded
 * before a visitor presses play, apart from the preview picture.
 */
const PLAYERS: Record<PostedPlatform, ((id: string) => string) | null> = {
  // The same player as youtube.com, without cookies until the visitor presses play.
  youtube: (id) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&enablejsapi=1`,
  tiktok: (id) => `https://www.tiktok.com/player/v1/${id}?autoplay=1&rel=0`,
  // Its embed is a whole post, with its own frame and a second play button, and does not fit an upright card.
  instagram: null,
};

const PREVIEWS: Record<PostedPlatform, (id: string, wide: boolean, cover?: 1 | 2 | 3) => string[]> = {
  // Upright: the frame the settings name, else the owner's own cover, else the middle frame. The last exists for every video, with the upright picture in its middle.
  youtube: (id, wide, cover) => (wide ? ['maxresdefault', 'hqdefault'] : [cover ? `oar${cover}` : 'oardefault', cover === 2 ? 'oardefault' : 'oar2', 'hqdefault']).map((name) => `https://i.ytimg.com/vi/${id}/${name}.jpg`),
  tiktok: () => [], // given by TikTok on request, for a limited time: lib/site/clip-previews.ts
  instagram: () => [],
};

const isPosted = (platform: string): platform is PostedPlatform => platform in PLAYERS;

/** One entry of the settings file, or null when its address is not one clip on a platform we can show. */
export function readPostedClip(entry: HomepageClip, wide = false): PostedClip | null {
  const link = readClipLink(entry.url);
  if (!link.ok || !isPosted(link.platform)) return null;
  const { platform, videoId: id } = link;
  return {
    id,
    platform,
    url: entry.url.replace(/^http:/, 'https:'),
    account: entry.account,
    title: entry.title,
    topic: entry.topic ?? null,
    ofEpisode: entry.ofEpisode === true,
    wide,
    player: entry.embed === false ? null : (PLAYERS[platform]?.(id) ?? null),
    previews: PREVIEWS[platform](id, wide, entry.cover),
  };
}

/** The clips in the order of the settings file. A wrong address is left out; `npm test` names it. */
export const postedClips: readonly PostedClip[] = homepageClips.map((entry) => readPostedClip(entry)).filter((clip) => clip !== null);

/** The full episode some of them were cut from, when the settings file names one. */
export const postedEpisode: PostedClip | null = homepageEpisode && readPostedClip(homepageEpisode, true);

/** The origins of the players in use, for the pages' Content-Security-Policy. */
export const playerOrigins: readonly string[] = [...new Set([...postedClips, ...(postedEpisode ? [postedEpisode] : [])].flatMap((clip) => (clip.player ? [new URL(clip.player).origin] : [])))];
