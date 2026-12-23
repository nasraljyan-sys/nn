import 'server-only';
import { notFound, redirect as plainRedirect } from 'next/navigation';
import { getLocale } from 'next-intl/server';
import { redirect } from '@/lib/i18n/navigation';
import { getSessionState, suspendedBrandsOf, type AgencyRole, type BrandMembership, type BrandPermission, type SessionContext } from './context';
import { shownBrand } from './brand-choice';
import { brandCan } from './permissions';

/**
 * Page-level access checks. They decide what a person is shown; they are not what keeps
 * data safe — Row Level Security in the database does that, whatever these functions do.
 *
 * Rule: someone who may not open a page gets "not found", the same answer as for a page
 * that does not exist (SECURITY-PLAN §3.2).
 */

async function go(path: string): Promise<never> {
  return redirect({ href: path, locale: await getLocale() });
}

/** A signed-in, active person who has finished sign-up and any required second step. */
export async function requireUser(nextPath?: string): Promise<SessionContext> {
  const context = await requireSignedIn(nextPath);
  if (!context.has_profile) return go('/welcome');
  if (context.status !== 'active') return go('/account/suspended');
  if (context.mfa_required) return go(context.mfa_enrolled ? '/mfa' : '/mfa/setup');
  return context;
}

/** Any signed-in person, whatever is still missing. For the pages that finish sign-in. */
export async function requireSignedIn(nextPath?: string): Promise<SessionContext> {
  const { context, expired } = await getSessionState();
  if (expired) plainRedirect(`/api/session/expired?l=${await getLocale()}`);
  if (!context) return go(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login');
  return context;
}

/** Agency staff. With `roles`, one of them is required; the owner always passes. */
export async function requireAgency(nextPath: string, roles?: AgencyRole[]): Promise<SessionContext> {
  const context = await requireUser(nextPath);
  if (context.agency_roles.length === 0 || context.aal !== 'aal2') notFound();
  if (roles && !context.agency_roles.includes('agency_owner') && !roles.some((r) => context.agency_roles.includes(r))) {
    notFound();
  }
  return context;
}

/**
 * A member of a client organisation; they act for the first one. With `permission`, a
 * member who lacks it gets "not found" (the client's owner always passes). Someone whose
 * only organisation is on hold is told so, instead of being shown a page that does not exist.
 */
export async function requireBrand(
  nextPath: string,
  permission?: BrandPermission,
): Promise<{ context: SessionContext; brand: BrandMembership }> {
  const context = await requireUser(nextPath);
  const brand = await shownBrand(context);
  if (!brand) {
    if (suspendedBrandsOf(context).length > 0) return go('/account/suspended');
    notFound();
  }
  if (permission && !brandCan(brand, permission)) notFound();
  return { context, brand };
}

export async function requireClipper(nextPath: string): Promise<SessionContext> {
  const context = await requireUser(nextPath);
  if (!context.clipper) notFound();
  return context;
}
