import 'server-only';
import { dataOf } from '@/lib/campaigns/read';
import { createClient } from '@/lib/supabase/server';
import { audienceOf, type Audience } from './narrow';

/** A clip's audience condition and its proofs, for its clipper and its reviewers. Null for everybody else, and where the campaign has none. */
export async function clipAudience(clipId: string): Promise<Audience | null> {
  const supabase = await createClient();
  return audienceOf(dataOf('audience', await supabase.rpc('clip_audience', { p_clip: clipId })));
}
