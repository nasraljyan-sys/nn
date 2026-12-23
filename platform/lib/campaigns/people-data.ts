import 'server-only';
import { getSessionContext } from '@/lib/auth/context';
import { createClient } from '@/lib/supabase/server';
import { applicationOf } from './narrow';
import { pageOf, rangeOf } from './paging';
import { dataOf, known } from './read';
import type { Application, ClientRow, ClientStatus, ClipperRow, ClipperStatus, Page } from './types';

/**
 * The agency's clients and clippers, and a clipper's own standing. Read with the person's
 * own session, like everything in data.ts.
 */

const clientColumns = 'id, name_ar, name_en, commercial_reg, vat_number, billing_email, status, is_demo, created_at';

/** Clients a campaign can be opened for, by name. The first 200: the Data API gives no more at once. */
export async function activeClients(): Promise<Pick<ClientRow, 'id' | 'name_ar' | 'name_en'>[]> {
  const supabase = await createClient();
  const rows = dataOf(
    'clients',
    await supabase.from('organizations').select('id, name_ar, name_en').eq('type', 'brand').eq('status', 'active').order('name_ar').order('id').limit(200),
  );
  return rows ?? [];
}

export async function listClients({ status, page }: { status?: ClientStatus; page: number }): Promise<Page<ClientRow>> {
  const supabase = await createClient();
  let query = supabase.from('organizations').select(clientColumns).eq('type', 'brand');
  if (status) query = query.eq('status', status);
  const rows = dataOf('clients', await query.order('created_at', { ascending: false }).order('id').range(...rangeOf(page)));
  return pageOf(rows ?? [], page);
}

/** One client. The agency's own organisation is not one. */
export async function client(id: string): Promise<ClientRow | null> {
  const supabase = await createClient();
  return dataOf('client', await supabase.from('organizations').select(clientColumns).eq('type', 'brand').eq('id', id).maybeSingle());
}

/** Only what the browser tab says: a name that cannot be read is no reason to fail the page. */
export async function clientName(id: string): Promise<{ ar: string; en: string | null } | null> {
  const supabase = await createClient();
  const { data } = await supabase.from('organizations').select('ar:name_ar, en:name_en').eq('type', 'brand').eq('id', id).maybeSingle();
  return data;
}

export async function countClients(status?: ClientStatus): Promise<number> {
  const supabase = await createClient();
  let query = supabase.from('organizations').select('id', { count: 'exact', head: true }).eq('type', 'brand');
  if (status) query = query.eq('status', status);
  const { count, error } = await query;
  return dataOf('client count', { data: count, error }) ?? 0;
}

/** Applications nobody has decided yet. The database gives the first 200. */
export async function pendingApplications(): Promise<Application[]> {
  const supabase = await createClient();
  return known((dataOf('applications', await supabase.rpc('clipper_applications_list', { p_status: 'pending' })) ?? []).map(applicationOf));
}

export async function listClippers({ status, page }: { status?: ClipperStatus; page: number }): Promise<Page<ClipperRow>> {
  const supabase = await createClient();
  let query = supabase.from('clipper_profiles').select('user_id, display_name, status, country, city, suspension_reason, approved_at, created_at');
  if (status) query = query.eq('status', status);
  const rows = dataOf('clippers', await query.order('created_at', { ascending: false }).order('user_id').range(...rangeOf(page)));
  return pageOf(rows ?? [], page);
}

/** The clipper's own standing, with the reason when they are on hold. */
export async function myClipperProfile(): Promise<Pick<ClipperRow, 'status' | 'suspension_reason'> | null> {
  const me = await getSessionContext();
  if (!me) return null;
  const supabase = await createClient();
  return dataOf('clipper profile', await supabase.from('clipper_profiles').select('status, suspension_reason').eq('user_id', me.user_id).maybeSingle());
}
