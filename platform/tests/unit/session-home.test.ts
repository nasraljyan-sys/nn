import { describe, expect, it, vi } from 'vitest';
import type { SessionContext } from '@/lib/auth/context';

// What the database would answer to `session_context()`, set by each test.
let answer: unknown = null;
vi.mock('server-only', () => ({}));
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: answer === null ? null : { claims: { sub: 'u' } } }) },
    rpc: async () => ({ data: answer, error: null }),
  }),
}));
const { getSessionState, homePathOf, panelsOf, suspendedBrandsOf } = await import('@/lib/auth/context');

const onHold = { org_id: 'o1', name_ar: 'x', name_en: null };
const membership = { org_id: 'o2', name_ar: 'y', name_en: null, roles: ['brand_owner' as const], permissions: {} };

const person = (change: Partial<SessionContext> = {}): SessionContext => ({
  user_id: 'u',
  email: 'person@example.com',
  email_confirmed: true,
  has_profile: true,
  full_name: 'x',
  locale: 'ar',
  status: 'active',
  aal: 'aal1',
  mfa_enrolled: false,
  mfa_required: false,
  session_expired: false,
  agency_roles: [],
  brands: [],
  suspended_brands: [],
  clipper: null,
  ...change,
});

describe('where a person lands after signing in', () => {
  it('someone whose only client organisation is on hold is told so', () => {
    expect(homePathOf(person({ suspended_brands: [onHold] }))).toBe('/account/suspended');
    expect(panelsOf(person({ suspended_brands: [onHold] }))).toEqual([]);
  });

  it('someone with any dashboard goes to it, as before', () => {
    expect(homePathOf(person({ brands: [membership], suspended_brands: [onHold] }))).toBe('/brand');
    expect(homePathOf(person({ agency_roles: ['finance'], suspended_brands: [onHold] }))).toBe('/admin');
    expect(homePathOf(person({ clipper: { status: 'approved', display_name: 'x' }, suspended_brands: [onHold] }))).toBe('/clipper');
    expect(homePathOf(person({ brands: [membership] }))).toBe('/brand');
  });

  it('sign-up and the second step still come first', () => {
    expect(homePathOf(person({ has_profile: false, suspended_brands: [onHold] }))).toBe('/welcome');
    expect(homePathOf(person({ mfa_required: true, mfa_enrolled: true, suspended_brands: [onHold] }))).toBe('/mfa');
    expect(homePathOf(person({ mfa_required: true, suspended_brands: [onHold] }))).toBe('/mfa/setup');
  });

  it('someone who belongs nowhere goes to the account page', () => {
    expect(homePathOf(person())).toBe('/account');
  });

  it('reads a session that does not name the organisations on hold as having none', () => {
    const older = person();
    delete (older as Partial<SessionContext>).suspended_brands;
    expect(suspendedBrandsOf(older)).toEqual([]);
    expect(homePathOf(older)).toBe('/account');
    expect(suspendedBrandsOf(person({ suspended_brands: [onHold] }))).toEqual([onHold]);
  });
});

describe('the session as the database answers it', () => {
  it('carries the organisations on hold', async () => {
    answer = person({ suspended_brands: [onHold] });
    const { context } = await getSessionState();
    expect(context?.suspended_brands).toEqual([onHold]);
    expect(context?.brands).toEqual([]);
  });

  it('treats an answer that does not send the list as nobody on hold', async () => {
    const older: Partial<SessionContext> = person({ brands: [membership] });
    delete older.suspended_brands;
    answer = older;
    const { context } = await getSessionState();
    expect(context?.suspended_brands).toEqual([]);
    expect(context?.brands).toEqual([membership]);
  });

  it('is nobody without a verified token', async () => {
    answer = null;
    expect(await getSessionState()).toEqual({ context: null, expired: false });
  });
});
