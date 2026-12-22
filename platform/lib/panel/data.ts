import 'server-only';
import { createClient } from '@/lib/supabase/server';

/**
 * What the dashboards read. Every query runs as the signed-in person, so Row Level
 * Security decides what comes back; a person without access simply gets nothing.
 */

export interface ClipperApplication {
  id: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  decision_note: string | null;
  sample_links: string[];
  answers: { accounts?: Array<{ platform: string; handle: string }> };
}

/** The clipper's own latest application, with the profile fields the form edits. */
export async function myClipperApplication(userId: string) {
  const supabase = await createClient();
  const [{ data: profile }, { data: application }, { data: options }] = await Promise.all([
    supabase.from('clipper_profiles').select('display_name, country, city, bio').eq('user_id', userId).maybeSingle(),
    supabase
      .from('clipper_applications')
      .select('id, status, created_at, decision_note, sample_links, answers')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.rpc('clipper_application_options'),
  ]);
  return {
    profile,
    application: application as ClipperApplication | null,
    minAge: (options as { min_age?: number } | null)?.min_age ?? 18,
  };
}

export interface Inquiry {
  id: string;
  kind: 'campaign' | 'contact';
  full_name: string;
  email: string;
  phone: string | null;
  org_name: string | null;
  details: { goal?: string; platforms?: string[]; budget_range?: string; content_url?: string; subject?: string; message?: string };
  status: 'new' | 'in_progress' | 'closed';
  note: string | null;
  created_at: string;
}

/** Requests from the public site, newest first. Empty for anyone who does not follow them up. */
export async function listInquiries(limit = 100): Promise<Inquiry[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('inquiries')
    .select('id, kind, full_name, email, phone, org_name, details, status, note, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  return (data ?? []) as unknown as Inquiry[];
}

export async function countNewInquiries(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase.from('inquiries').select('id', { count: 'exact', head: true }).eq('status', 'new');
  return count ?? 0;
}
