import type { ClipCategory, ClipPlatform } from '@/content/homepage-clips';

/** A published clip as the homepage's cards and player receive it (lib/site/posted-clips.ts makes them on the server). */
export interface PostedClip {
  id: string;
  platform: ClipPlatform;
  url: string;
  /** The account's name as its platform shows it, and its handle there. */
  creator: string;
  handle: string;
  /** In the page's language. */
  title: string;
  category: ClipCategory | 'lifestyle';
  /** The long content it was cut from, where that is public. */
  source: string | null;
  /** A full video: a lying picture and player instead of an upright one. */
  wide: boolean;
  /** Its owner allows the platform's official player on other pages. */
  embeds: boolean;
  /** The platform's own preview pictures, the best first. */
  previews: readonly string[];
}

/* ── The official players ──────────────────────────────────────────────── */
/**
 * How a player is started: `sound` after a press, `muted` by itself, `picture` by itself inside a
 * card that is pressed as a whole, where the player shows no controls of its own.
 */
export type PlayerStart = 'sound' | 'muted' | 'picture';

const PLAYERS: Record<ClipPlatform, (id: string, start: PlayerStart) => string> = {
  // The same player as youtube.com, without cookies until the visitor presses play. It repeats only as a list of one.
  youtube: (id, start) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&enablejsapi=1${start === 'sound' ? '' : `&mute=1&loop=1&playlist=${id}`}`,
  tiktok: (id, start) => `https://www.tiktok.com/player/v1/${id}?autoplay=1&rel=0${start === 'sound' ? '' : '&muted=1&loop=1&music_info=0&description=0'}${start === 'picture' ? '&controls=0&closed_caption=0&native_context_menu=0' : ''}`,
  // Instagram's own embed. It starts after a tap on it, always: Instagram offers no other way.
  instagram: (id) => `https://www.instagram.com/reel/${id}/embed/`,
};
export const playerAddress = (clip: Pick<PostedClip, 'platform' | 'id'>, start: PlayerStart): string => PLAYERS[clip.platform](clip.id, start);

/** TikTok's player always starts without sound, also after a press, so it is asked for the sound once it plays. */
export const startsSilent = (clip: Pick<PostedClip, 'platform'>): boolean => clip.platform === 'tiktok';
/** The players that can start by themselves without sound, and be told to pause. */
export const startsByItself = (clip: PostedClip): boolean => clip.embeds && clip.platform !== 'instagram';
/**
 * The players that may run as a card's moving picture, under our own button. YouTube asks for nothing
 * in front of its player and for a press on the player itself, so its clips keep their still picture there.
 */
export const runsAsPicture = (clip: PostedClip): boolean => clip.embeds && clip.platform === 'tiktok';

/* ── What a running player tells the page ──────────────────────────────── */
/** `refused`: the platform plays nothing more on this site for now, whichever clip is asked for. */
export type PlayerNews = 'alive' | 'playing' | 'paused' | 'ended' | 'failed' | 'refused';

/** Reads one message of an official player. Null for anything that is not one. */
export function readPlayerNews(platform: ClipPlatform, data: unknown): PlayerNews | null {
  if (platform === 'instagram') return null; // it tells a page nothing about playing
  let message = data;
  if (platform === 'youtube') {
    // YouTube's player speaks JSON text.
    if (typeof data !== 'string') return null;
    try { message = JSON.parse(data); } catch { return null; }
  }
  if (typeof message !== 'object' || message === null) return null;
  const stateNews = (state: unknown): PlayerNews => (state === 0 ? 'ended' : state === 1 ? 'playing' : state === 2 ? 'paused' : 'alive');
  if (platform === 'youtube') {
    const { event, info } = message as { event?: unknown; info?: unknown };
    if (typeof event !== 'string') return null;
    if (event === 'onError') return 'failed';
    return stateNews(event === 'onStateChange' ? info : typeof info === 'object' && info !== null ? (info as { playerState?: unknown }).playerState : null);
  }
  const { type, value } = message as { type?: unknown; value?: unknown };
  if (typeof type !== 'string') return null;
  // 2005, TOO_MANY_REQUESTS: TikTok limits how much one site may ask of its player.
  if (type === 'onError' || type === 'onPlayerError') return (value as { errorCode?: unknown } | null)?.errorCode === 2005 ? 'refused' : 'failed';
  return type === 'onStateChange' ? stateNews(value) : 'alive';
}

/** The message that asks a player to do something, in its own language. Null where the platform has none. */
export type PlayerOrder = 'listen' | 'play' | 'pause' | 'mute' | 'unMute';
export function playerOrder(platform: ClipPlatform, order: PlayerOrder): unknown {
  if (platform === 'instagram') return null;
  if (platform === 'youtube') {
    if (order === 'listen') return JSON.stringify({ event: 'listening', id: 'laqta', channel: 'widget' });
    return JSON.stringify({ event: 'command', func: order === 'play' || order === 'pause' ? `${order}Video` : order, args: [] });
  }
  return order === 'listen' ? null : { type: order, value: null, 'x-tiktok-player': true };
}
