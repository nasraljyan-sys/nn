import type { AgencyRole, BrandMembership, BrandPermission, SessionContext } from './context';

/**
 * What a person may do, read off what the session already says about them. These decide
 * what a page shows and offers; the database decides again on every command and every row.
 *
 * Pure: types only from the session module, so tests and client components may import it.
 */

/** One of these agency roles. The agency's owner always passes. */
export function agencyHas(context: { agency_roles: readonly AgencyRole[] }, roles: readonly AgencyRole[]): boolean {
  return context.agency_roles.includes('agency_owner') || roles.some((role) => context.agency_roles.includes(role));
}

/** A permission inside a client organisation. The client's owner always passes. */
export function brandCan(brand: Pick<BrandMembership, 'roles' | 'permissions'>, permission: BrandPermission): boolean {
  return brand.roles.includes('brand_owner') || brand.permissions[permission] === true;
}

/** A clipper the agency has accepted, and whose account is not on hold. */
export function isApprovedClipper(context: Pick<SessionContext, 'clipper'>): boolean {
  return context.clipper?.status === 'approved';
}
