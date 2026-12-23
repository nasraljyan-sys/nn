import 'server-only';
import { dataOf, known } from '@/lib/campaigns/read';
import { createClient } from '@/lib/supabase/server';
import { erasureRequestOf, myErasureOf, type ErasureRequest, type MyErasure } from './narrow';

/** The person's own request to be erased, and what stands in its way. Null for the agency's staff. */
export async function myErasure(): Promise<MyErasure | null> {
  const supabase = await createClient();
  return myErasureOf(dataOf('erasure', await supabase.rpc('my_erasure')));
}

/** Every request that was not taken back, for the owner. Empty for anybody else. */
export async function erasureRequests(): Promise<ErasureRequest[]> {
  const supabase = await createClient();
  return known((dataOf('erasure requests', await supabase.rpc('erasure_requests_list')) ?? []).map(erasureRequestOf));
}
