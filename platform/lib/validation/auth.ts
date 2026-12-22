import { z } from 'zod';

/** Input rules for the account forms. The same schemas run on the server for every action. */

export const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

// SECURITY-PLAN §3.1: at least 12 characters. No composition rules: length is what matters.
// 72 bytes is the most the password hash takes into account.
export const password = z
  .string()
  .min(12)
  .refine((value) => new TextEncoder().encode(value).length <= 72);

export const personName = z.string().trim().min(1).max(120);
export const orgName = z.string().trim().min(1).max(160);
export const locale = z.enum(['ar', 'en']);
export const otpCode = z.string().trim().regex(/^\d{6}$/);
export const inviteToken = z.string().regex(/^[0-9a-f]{64}$/);

export const signInInput = z.object({ email, password: z.string().min(1).max(200) });
export const signUpBrandInput = z.object({ full_name: personName, org_name: orgName, email, password });
export const signUpClipperInput = z.object({ full_name: personName, email, password });
export const resetRequestInput = z.object({ email });
export const newPasswordInput = z.object({ password });
export const completeSignupInput = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('brand'), full_name: personName, org_name: orgName }),
  z.object({ kind: z.literal('clipper'), full_name: personName }),
]);
export const profileInput = z.object({
  full_name: personName,
  locale,
  phone: z.string().trim().regex(/^\+?[0-9 ]{6,20}$/).or(z.literal('')).optional(),
});

export const agencyRoles = ['agency_owner', 'campaign_manager', 'reviewer', 'finance', 'community'] as const;
export const brandRoles = ['brand_owner', 'brand_member'] as const;
export const brandPermissions = ['request_campaign', 'review_clips', 'view_billing', 'manage_team'] as const;

export const inviteInput = z.object({
  org_id: z.uuid(),
  email,
  roles: z.array(z.enum([...agencyRoles, ...brandRoles])).min(1),
  permissions: z.array(z.enum(brandPermissions)).default([]),
});
export const memberUpdateInput = z.object({
  membership_id: z.uuid(),
  roles: z.array(z.enum([...agencyRoles, ...brandRoles])).min(1),
  permissions: z.array(z.enum(brandPermissions)).default([]),
});

/** Field name → problem code, in the shape the forms display. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? 'form');
    out[field] ??= issue.code === 'too_small' ? 'TOO_SHORT' : issue.code === 'too_big' ? 'TOO_LONG' : 'INVALID';
  }
  return out;
}
