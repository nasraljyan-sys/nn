import type { ClipTopic } from '@/content/homepage-clips';

/** A published clip as the homepage's cards and player receive it (lib/site/posted-clips.ts makes them on the server). */
export type PostedPlatform = 'youtube' | 'tiktok' | 'instagram';

export interface PostedClip {
  id: string;
  platform: PostedPlatform;
  url: string;
  account: string;
  title: string;
  topic: ClipTopic | null;
  /** Cut from the full episode the settings file names. */
  ofEpisode: boolean;
  /** A full episode: a lying picture and player instead of an upright one. */
  wide: boolean;
  /** The official player's address, or null when the clip can only be watched on its platform. */
  player: string | null;
  /** The platform's own preview pictures, the best first. */
  previews: readonly string[];
}

/* ── What a running player tells the page ──────────────────────────────── */
export type PlayerNews = 'alive' | 'ended' | 'failed';

/** Reads one message of an official player. Null for anything that is not one. */
export function readPlayerNews(platform: PostedPlatform, data: unknown): PlayerNews | null {
  let message = data;
  if (platform === 'youtube') {
    // YouTube's player speaks JSON text.
    if (typeof data !== 'string') return null;
    try { message = JSON.parse(data); } catch { return null; }
  }
  if (typeof message !== 'object' || message === null) return null;
  if (platform === 'youtube') {
    const { event, info } = message as { event?: unknown; info?: unknown };
    if (typeof event !== 'string') return null;
    if (event === 'onError') return 'failed';
    const state = event === 'onStateChange' ? info : typeof info === 'object' && info !== null ? (info as { playerState?: unknown }).playerState : null;
    return state === 0 ? 'ended' : 'alive';
  }
  const { type, value } = message as { type?: unknown; value?: unknown };
  if (typeof type !== 'string') return null;
  if (type === 'onError' || type === 'onPlayerError') return 'failed';
  return type === 'onStateChange' && value === 0 ? 'ended' : 'alive';
}

/** The message that asks a player to do something, in its own language. */
export function playerOrder(platform: PostedPlatform, order: 'listen' | 'play' | 'pause'): unknown {
  if (platform === 'youtube') {
    return JSON.stringify(order === 'listen' ? { event: 'listening', id: 'laqta', channel: 'widget' } : { event: 'command', func: `${order}Video`, args: [] });
  }
  return order === 'listen' ? null : { type: order, value: null, 'x-tiktok-player': true };
}
