import { describe, expect, it } from 'vitest';
import * as v from '@/lib/validation/auth';

describe('account input rules', () => {
  it('normalises email addresses', () => {
    expect(v.email.parse('  Sara@Example.COM ')).toBe('sara@example.com');
    for (const bad of ['', 'sara', 'sara@', '@example.com', 'a b@example.com', `${'a'.repeat(250)}@example.com`]) {
      expect(v.email.safeParse(bad).success, bad).toBe(false);
    }
  });

  it('asks for 12 characters and nothing else of a password', () => {
    expect(v.password.safeParse('elevenchars').success).toBe(false);
    expect(v.password.safeParse('twelve chars').success).toBe(true);
    expect(v.password.safeParse('كلمة مرور طويلة').success).toBe(true);
    // Beyond 72 bytes the hash would ignore the rest; refuse instead of silently truncating.
    expect(v.password.safeParse('a'.repeat(72)).success).toBe(true);
    expect(v.password.safeParse('a'.repeat(73)).success).toBe(false);
    expect(v.password.safeParse('م'.repeat(37)).success).toBe(false); // 74 bytes
  });

  it('accepts only six digits as a verification code', () => {
    expect(v.otpCode.parse(' 123456 ')).toBe('123456');
    for (const bad of ['12345', '1234567', '12345a', '١٢٣٤٥٦', '']) expect(v.otpCode.safeParse(bad).success, bad).toBe(false);
  });

  it('accepts only a 64-character hexadecimal invitation token', () => {
    expect(v.inviteToken.safeParse('a'.repeat(64)).success).toBe(true);
    for (const bad of ['a'.repeat(63), 'A'.repeat(64), `${'a'.repeat(63)}g`, `${'a'.repeat(64)}/..`]) {
      expect(v.inviteToken.safeParse(bad).success, bad).toBe(false);
    }
  });

  it('rejects roles and permissions that do not exist', () => {
    const base = { org_id: '6f1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d', email: 'x@example.com' };
    expect(v.inviteInput.safeParse({ ...base, roles: ['reviewer'] }).success).toBe(true);
    expect(v.inviteInput.safeParse({ ...base, roles: [] }).success).toBe(false);
    expect(v.inviteInput.safeParse({ ...base, roles: ['superuser'] }).success).toBe(false);
    expect(v.inviteInput.safeParse({ ...base, roles: ['clipper'] }).success).toBe(false);
    expect(v.inviteInput.safeParse({ ...base, roles: ['brand_member'], permissions: ['delete_everything'] }).success).toBe(false);
    expect(v.inviteInput.safeParse({ ...base, org_id: 'not-an-id', roles: ['reviewer'] }).success).toBe(false);
  });

  it('accepts an empty phone or an international number', () => {
    const base = { full_name: 'سارة', locale: 'ar' };
    expect(v.profileInput.safeParse({ ...base, phone: '' }).success).toBe(true);
    expect(v.profileInput.safeParse({ ...base, phone: '+966 50 000 0000' }).success).toBe(true);
    expect(v.profileInput.safeParse({ ...base, phone: 'call me' }).success).toBe(false);
    expect(v.profileInput.safeParse({ ...base, locale: 'fr' }).success).toBe(false);
  });

  it('reports one problem per field, by code', () => {
    const result = v.signUpBrandInput.safeParse({ full_name: '', org_name: 'x'.repeat(200), email: 'nope', password: 'short' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(v.fieldErrors(result.error)).toEqual({ full_name: 'TOO_SHORT', org_name: 'TOO_LONG', email: 'INVALID', password: 'TOO_SHORT' });
    }
  });
});
