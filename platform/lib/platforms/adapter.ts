import 'server-only';
import type { Database } from '@/lib/supabase/database.types';
import { serverEnv } from '@/lib/env.server';
import { youtube } from './youtube';

/**
 * Reading a clip's views from its platform, behind one small interface: a platform the agency
 * connects later is one more file here and one more line below. Entering readings by hand is
 * not an adapter. It works for every clip whether or not its platform is connected.
 */
export interface Video {
  /** The platform's own id of the video, taken from the link the clipper gave. */
  id: string;
  /** The account the clipper says it is on. */
  handle: string;
}
export type Answer =
  /** `ownerMatches` is null when the platform does not say whose video it is. */
  | { views: number; ownerMatches: boolean | null }
  /** `not_found`: deleted or private. `no_figure`: the platform hides the views. */
  | { problem: 'not_found' | 'no_figure' };
export interface PlatformAdapter {
  platform: Database['public']['Enums']['platform_t'];
  /** The most videos one call may ask about. */
  batch: number;
  /** Answers for every video asked about, by id. Throws when the platform cannot be read at all. */
  read(videos: readonly Video[]): Promise<Map<string, Answer>>;
}

/** The platforms this server holds a key for. None, until the owner approves connecting one. */
export function connectedAdapters(): PlatformAdapter[] {
  const { YOUTUBE_API_KEY } = serverEnv();
  return YOUTUBE_API_KEY ? [youtube(YOUTUBE_API_KEY)] : [];
}
