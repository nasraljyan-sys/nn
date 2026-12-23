import { describe, expect, it } from 'vitest';
import { agencyHas, brandCan, isApprovedClipper } from '@/lib/auth/permissions';
import type { AgencyRole, BrandMembership, BrandPermission, SessionContext } from '@/lib/auth/context';

const staff = (...roles: AgencyRole[]) => ({ agency_roles: roles });
const member = (permissions: BrandMembership['permissions'], roles: BrandMembership['roles'] = ['brand_member']) => ({ roles, permissions });
const permissions: BrandPermission[] = ['request_campaign', 'review_clips', 'view_billing', 'manage_team'];

describe('agency roles', () => {
  it('lets the owner pass every check', () => {
    expect(agencyHas(staff('agency_owner'), ['finance'])).toBe(true);
    expect(agencyHas(staff('agency_owner'), ['campaign_manager', 'community'])).toBe(true);
    expect(agencyHas(staff('agency_owner'), [])).toBe(true);
  });

  it('asks anyone else for one of the roles', () => {
    expect(agencyHas(staff('campaign_manager'), ['campaign_manager'])).toBe(true);
    expect(agencyHas(staff('finance'), ['campaign_manager', 'finance'])).toBe(true);
    expect(agencyHas(staff('reviewer', 'community'), ['community'])).toBe(true);
    expect(agencyHas(staff('finance'), ['campaign_manager'])).toBe(false);
    expect(agencyHas(staff('community'), ['campaign_manager', 'finance'])).toBe(false);
    expect(agencyHas(staff('campaign_manager'), [])).toBe(false);
    expect(agencyHas(staff(), ['campaign_manager'])).toBe(false);
  });
});

describe('client permissions', () => {
  it('lets the client owner pass every check, whatever the permissions say', () => {
    for (const permission of permissions) {
      expect(brandCan(member({}, ['brand_owner']), permission), permission).toBe(true);
      expect(brandCan(member({ [permission]: false }, ['brand_owner']), permission), permission).toBe(true);
    }
  });

  it('asks a member for the permission itself', () => {
    for (const permission of permissions) {
      expect(brandCan(member({ [permission]: true }), permission), permission).toBe(true);
      expect(brandCan(member({}), permission), permission).toBe(false);
      expect(brandCan(member({ [permission]: false }), permission), permission).toBe(false);
    }
    expect(brandCan(member({ view_billing: true }), 'request_campaign')).toBe(false);
    expect(brandCan(member({ request_campaign: true }), 'view_billing')).toBe(false);
  });

  it('takes nothing but a real "true" for a yes', () => {
    const odd = { request_campaign: 'true' } as unknown as BrandMembership['permissions'];
    expect(brandCan(member(odd), 'request_campaign')).toBe(false);
  });
});

describe('clipper standing', () => {
  const clipper = (status: NonNullable<SessionContext['clipper']>['status'] | null) => ({
    clipper: status === null ? null : { status, display_name: 'x' },
  });

  it('counts only an approved clipper as approved', () => {
    expect(isApprovedClipper(clipper('approved'))).toBe(true);
    for (const status of ['applied', 'suspended', 'banned'] as const) expect(isApprovedClipper(clipper(status)), status).toBe(false);
    expect(isApprovedClipper(clipper(null))).toBe(false);
  });
});
