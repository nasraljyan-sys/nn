import 'server-only';
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';

export type AgencyRole = 'agency_owner' | 'campaign_manager' | 'reviewer' | 'finance' | 'community';
export type BrandRole = 'brand_owner' | 'brand_member';
export type BrandPermission = 'request_campaign' | 'review_clips' | 'view_billing' | 'manage_team';

export interface BrandMembership {
  org_id: string;
  name_ar: string;
  name_en: string | null;
  roles: BrandRole[];
  permissions: Partial<Record<BrandPermission, boolean>>;
}

/** What the database says about the person behind this request (public.session_context). */
export interface SessionContext {
  user_id: string;
  email: string;
  email_confirmed: boolean;
  has_profile: boolean;
  full_name: string | null;
  locale: 'ar' | 'en' | null;
  status: 'active' | 'suspended' | 'deactivated' | null;
  aal: 'aal1' | 'aal2';
  mfa_enrolled: boolean;
  mfa_required: boolean;
  session_expired: boolean;
  agency_roles: AgencyRole[];
  brands: BrandMembership[];
  clipper: { status: 'applied' | 'approved' | 'suspended' | 'banned'; display_name: string } | null;
}

/**
 * Who is behind this request. Asked once per request, however many components need it.
 * The token is verified first (getClaims); the answer itself comes from the database.
 */
export const getSessionState = cache(async (): Promise<{ context: SessionContext | null; expired: boolean }> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims.sub) return { context: null, expired: false };
  const { data, error } = await supabase.rpc('session_context');
  if (error || !data) return { context: null, expired: false };
  const context = data as unknown as SessionContext;
  // Idle for too long (12 hours for agency staff, 30 days otherwise): treated as signed out.
  if (context.session_expired) return { context: null, expired: true };
  return { context, expired: false };
});

/** The signed-in person, or null. */
export async function getSessionContext(): Promise<SessionContext | null> {
  return (await getSessionState()).context;
}

export type Panel = 'admin' | 'brand' | 'clipper';

export function panelsOf(context: SessionContext): Panel[] {
  const panels: Panel[] = [];
  if (context.agency_roles.length > 0) panels.push('admin');
  if (context.brands.length > 0) panels.push('brand');
  if (context.clipper) panels.push('clipper');
  return panels;
}

/** Where this person lands after signing in. */
export function homePathOf(context: SessionContext): string {
  if (!context.has_profile) return '/welcome';
  if (context.mfa_required) return context.mfa_enrolled ? '/mfa' : '/mfa/setup';
  const [first] = panelsOf(context);
  return first ? `/${first}` : '/account';
}
