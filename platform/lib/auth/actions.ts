'use server';

import { revalidatePath } from 'next/cache';
import { getLocale } from 'next-intl/server';
import type { z } from 'zod';
import { redirect } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { errorCodeOf, type ActionFailure, type ErrorCode, type FormState } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';
import { countAttempt } from '@/lib/supabase/system';
import * as v from '@/lib/validation/auth';
import { homePathOf, type SessionContext } from './context';
import { absoluteUrl, clientAddress } from './request';
import { safeNextPath } from './safe-next';

/**
 * Every account action. Each one follows the same path (SYSTEM-ARCHITECTURE §3.1):
 * validate the input → count the attempt where a limit applies → call Supabase Auth or a
 * database command → translate the outcome into a stable code.
 *
 * Next.js checks the Origin of every Server Action call against the Host, which is the
 * CSRF protection asked for in SECURITY-PLAN §3.4.
 */

type Supabase = Awaited<ReturnType<typeof createClient>>;

function fail(code: ErrorCode, extra: Partial<ActionFailure> = {}): ActionFailure {
  return { ok: false, code, ...extra };
}

/** Form values safe to send back so the form keeps what was typed. Passwords and codes never are. */
function typed(form: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value === 'string' && !/password|code|token/.test(key) && !key.startsWith('$')) out[key] = value;
  }
  return out;
}

function parse<S extends z.ZodType>(schema: S, form: FormData, input: unknown): { data: z.infer<S> } | { failure: ActionFailure } {
  const result = schema.safeParse(input);
  if (result.success) return { data: result.data };
  return { failure: fail('VALIDATION_FAILED', { fields: v.fieldErrors(result.error), values: typed(form) }) };
}

async function limited(bucket: string, subject: string, form: FormData): Promise<ActionFailure | null> {
  const attempt = await countAttempt(bucket, subject);
  if (attempt.allowed) return null;
  return fail('RATE_LIMITED', { retryAfterSeconds: attempt.retryAfterSeconds, values: typed(form) });
}

async function go(path: string, locale?: Locale): Promise<never> {
  return redirect({ href: path, locale: locale ?? ((await getLocale()) as Locale) });
}

async function contextOf(supabase: Supabase): Promise<SessionContext | null> {
  const { data } = await supabase.rpc('session_context');
  return (data as SessionContext | null) ?? null;
}

/**
 * Finishes sign-up for a confirmed account that has no profile yet, from the details the
 * person typed when they registered. Returns the fresh context either way.
 */
async function ensureProfile(supabase: Supabase): Promise<SessionContext | null> {
  const context = await contextOf(supabase);
  if (!context || context.has_profile) return context;
  const { data } = await supabase.auth.getUser();
  const meta = (data.user?.user_metadata ?? {}) as Record<string, unknown>;
  const parsed = v.completeSignupInput.safeParse({ kind: meta.kind, full_name: meta.full_name, org_name: meta.org_name });
  if (!parsed.success) return context; // invited people and odd cases finish on /welcome or the invitation page
  const { data: completed } = await supabase.rpc('cmd_complete_signup', {
    p_kind: parsed.data.kind,
    p_full_name: parsed.data.full_name,
    p_org_name: parsed.data.kind === 'brand' ? parsed.data.org_name : undefined,
    p_locale: meta.locale === 'en' ? 'en' : 'ar',
  });
  return (completed as SessionContext | null) ?? context;
}

/** After any successful sign-in step: the second step if one is due, else where they were going. */
async function continueTo(supabase: Supabase, next: string | null): Promise<never> {
  const context = await ensureProfile(supabase);
  if (!context) return go('/login');
  const home = homePathOf(context);
  if (!context.has_profile || context.mfa_required) {
    return go(next && context.has_profile ? `${home}?next=${encodeURIComponent(next)}` : next?.startsWith('/invite/') ? next : home);
  }
  return go(next ?? home);
}

// ── Sign in, sign out ──────────────────────────────────────────────────────

export async function signInAction(_previous: FormState, form: FormData): Promise<FormState> {
  const parsed = parse(v.signInInput, form, { email: form.get('email'), password: form.get('password') });
  if ('failure' in parsed) return parsed.failure;
  const { email, password } = parsed.data;

  const blocked = await limited('sign_in', `${email}|${await clientAddress()}`, form);
  if (blocked) return blocked;

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    // "Email not confirmed" is only ever reported after the password was right, so saying
    // so reveals nothing. Every other failure gets one answer (no account enumeration).
    return fail(error.code === 'email_not_confirmed' ? 'EMAIL_NOT_CONFIRMED' : 'INVALID_CREDENTIALS', { values: typed(form) });
  }
  return continueTo(supabase, safeNextPath(form.get('next') as string | null));
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: 'local' });
  return go('/login');
}

// ── Sign up ────────────────────────────────────────────────────────────────

async function register(
  form: FormData,
  email: string,
  password: string,
  data: Record<string, string>,
  nextPath: string,
): Promise<FormState> {
  const blocked = await limited('sign_up', await clientAddress(), form);
  if (blocked) return blocked;

  const supabase = await createClient();
  const locale = (await getLocale()) as Locale;
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { ...data, locale }, emailRedirectTo: await absoluteUrl(nextPath) },
  });
  if (error) {
    if (error.code === 'weak_password') return fail('WEAK_PASSWORD', { fields: { password: 'TOO_SHORT' }, values: typed(form) });
    if (error.code === 'signup_disabled') return fail('SIGNUP_CLOSED', { values: typed(form) });
    if (error.code === 'over_email_send_rate_limit' || error.status === 429) return fail('RATE_LIMITED', { values: typed(form) });
    // An address that is already registered gets the same answer as a new one.
    if (error.code !== 'user_already_exists' && error.code !== 'email_exists') {
      console.error('sign-up failed', error.code, error.message);
      return fail('INTERNAL', { values: typed(form) });
    }
  }
  return go('/check-email?for=signup');
}

export async function signUpBrandAction(_previous: FormState, form: FormData): Promise<FormState> {
  const parsed = parse(v.signUpBrandInput, form, {
    full_name: form.get('full_name'),
    org_name: form.get('org_name'),
    email: form.get('email'),
    password: form.get('password'),
  });
  if ('failure' in parsed) return parsed.failure;
  const { email, password, full_name, org_name } = parsed.data;
  return register(form, email, password, { kind: 'brand', full_name, org_name }, '/brand');
}

export async function signUpClipperAction(_previous: FormState, form: FormData): Promise<FormState> {
  const parsed = parse(v.signUpClipperInput, form, {
    full_name: form.get('full_name'),
    email: form.get('email'),
    password: form.get('password'),
  });
  if ('failure' in parsed) return parsed.failure;
  const supabase = await createClient();
  const { data: options } = await supabase.rpc('signup_options');
  if ((options as { clipper_signup?: string } | null)?.clipper_signup !== 'application') return fail('SIGNUP_CLOSED');
  const { email, password, full_name } = parsed.data;
  return register(form, email, password, { kind: 'clipper', full_name }, '/clipper');
}

/** The button on the page an email link opens. Verifying on a click, not on page load,
 *  keeps mail scanners that pre-open links from using the link up. */
export async function confirmEmailAction(_previous: FormState, form: FormData): Promise<FormState> {
  const tokenHash = String(form.get('token_hash') ?? '');
  const type = String(form.get('type') ?? '');
  if (!/^(?:pkce_)?[0-9a-f]{20,128}$/i.test(tokenHash) || !['signup', 'recovery', 'email_change', 'email'].includes(type)) {
    return fail('LINK_INVALID');
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as 'signup' | 'recovery' | 'email_change' | 'email' });
  if (error) return fail('LINK_INVALID');
  if (type === 'recovery') {
    // With two-step verification on, the password can be changed only after the second step.
    const context = await contextOf(supabase);
    return go(context?.mfa_enrolled ? '/mfa?next=%2Freset-password' : '/reset-password');
  }
  return continueTo(supabase, safeNextPath(form.get('next') as string | null));
}

export async function completeSignupAction(_previous: FormState, form: FormData): Promise<FormState> {
  const parsed = parse(v.completeSignupInput, form, {
    kind: form.get('kind'),
    full_name: form.get('full_name'),
    org_name: form.get('org_name') || undefined,
  });
  if ('failure' in parsed) return parsed.failure;
  const supabase = await createClient();
  const { error } = await supabase.rpc('cmd_complete_signup', {
    p_kind: parsed.data.kind,
    p_full_name: parsed.data.full_name,
    p_org_name: parsed.data.kind === 'brand' ? parsed.data.org_name : undefined,
    p_locale: (await getLocale()) as Locale,
  });
  if (error) return fail(errorCodeOf(error.message), { values: typed(form) });
  return continueTo(supabase, null);
}

// ── Passwords ──────────────────────────────────────────────────────────────

export async function requestPasswordResetAction(_previous: FormState, form: FormData): Promise<FormState> {
  const parsed = parse(v.resetRequestInput, form, { email: form.get('email') });
  if ('failure' in parsed) return parsed.failure;
  const blocked = await limited('password_reset', `${parsed.data.email}|${await clientAddress()}`, form);
  if (blocked) return blocked;
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: await absoluteUrl('/reset-password') });
  if (error && error.status !== 429) console.error('password reset request failed', error.code);
  // The same answer whether or not the address has an account.
  return go('/check-email?for=reset');
}

export async function updatePasswordAction(_previous: FormState, form: FormData): Promise<FormState> {
  const parsed = parse(v.newPasswordInput, form, { password: form.get('password') });
  if ('failure' in parsed) return parsed.failure;
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === 'same_password') return fail('SAME_PASSWORD');
    if (error.code === 'weak_password') return fail('WEAK_PASSWORD', { fields: { password: 'TOO_SHORT' } });
    if (error.code === 'reauthentication_needed' || error.code === 'insufficient_aal') return fail('REAUTH_REQUIRED');
    if (error.status === 401 || error.code === 'session_not_found') return fail('UNAUTHENTICATED');
    console.error('password update failed', error.code, error.message);
    return fail('INTERNAL');
  }
  // A changed password ends every other session of this account.
  await supabase.auth.signOut({ scope: 'others' });
  return continueTo(supabase, null);
}

// ── Two-step verification ──────────────────────────────────────────────────

async function verifyCode(supabase: Supabase, factorId: string, code: string): Promise<ActionFailure | null> {
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return fail('UNAUTHENTICATED');
  const attempt = await countAttempt('mfa_verify', userId);
  if (!attempt.allowed) return fail('RATE_LIMITED', { retryAfterSeconds: attempt.retryAfterSeconds });
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  return error ? fail('INVALID_CODE') : null;
}

export async function verifyMfaAction(_previous: FormState, form: FormData): Promise<FormState> {
  const code = v.otpCode.safeParse(form.get('code'));
  if (!code.success) return fail('INVALID_CODE');
  const supabase = await createClient();
  const factorId = String(form.get('factor_id') ?? '');
  const { data: factors } = await supabase.auth.mfa.listFactors();
  // While setting up, the factor is the one just created; afterwards, the verified one.
  const factor = factorId ? factors?.all.find((f) => f.id === factorId) : factors?.totp[0];
  if (!factor) return fail('INVALID_CODE');
  const failure = await verifyCode(supabase, factor.id, code.data);
  if (failure) return failure;
  return continueTo(supabase, safeNextPath(form.get('next') as string | null));
}

export interface MfaSetup {
  factorId: string;
  /** The QR code as an image address (an SVG data URL made by the auth service). */
  qr: string;
  secret: string;
}

/** Starts (or restarts) setting up an authenticator app. Nothing is on until a code is verified. */
export async function startMfaSetupAction(): Promise<FormState<MfaSetup>> {
  const supabase = await createClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  if (!factors) return fail('UNAUTHENTICATED');
  if (factors.totp.length > 0) return fail('FORBIDDEN'); // already on
  for (const factor of factors.all) {
    if (factor.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: factor.id });
  }
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', issuer: 'Laqta' });
  if (error || !data) {
    console.error('mfa enrol failed', error?.code, error?.message);
    return fail('INTERNAL');
  }
  return { ok: true, data: { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret } };
}

export async function disableMfaAction(): Promise<FormState> {
  const supabase = await createClient();
  const context = await contextOf(supabase);
  // Agency staff cannot switch it off: for them it is mandatory.
  if (!context || context.agency_roles.length > 0) return fail('FORBIDDEN');
  if (context.aal !== 'aal2') return fail('REAUTH_REQUIRED');
  const { data: factors } = await supabase.auth.mfa.listFactors();
  for (const factor of factors?.all ?? []) await supabase.auth.mfa.unenroll({ factorId: factor.id });
  await supabase.auth.refreshSession();
  return go('/account');
}

// ── Profile ────────────────────────────────────────────────────────────────

export async function updateProfileAction(_previous: FormState, form: FormData): Promise<FormState> {
  const parsed = parse(v.profileInput, form, {
    full_name: form.get('full_name'),
    locale: form.get('locale'),
    phone: form.get('phone') ?? '',
  });
  if ('failure' in parsed) return parsed.failure;
  const supabase = await createClient();
  const { error } = await supabase.rpc('cmd_update_profile', {
    p_full_name: parsed.data.full_name,
    p_locale: parsed.data.locale,
    p_phone: parsed.data.phone || undefined,
  });
  if (error) return fail(errorCodeOf(error.message), { values: typed(form) });
  revalidatePath('/[locale]/(panel)', 'layout');
  // The interface follows the chosen language at once.
  return go('/account?saved=1', parsed.data.locale);
}

// ── Invitations and teams ──────────────────────────────────────────────────

const permissionsObject = (list: readonly string[]) => Object.fromEntries(list.map((p) => [p, true]));

export async function inviteMemberAction(_previous: FormState<{ link: string; email: string }>, form: FormData): Promise<FormState<{ link: string; email: string }>> {
  const parsed = parse(v.inviteInput, form, {
    org_id: form.get('org_id'),
    email: form.get('email'),
    roles: form.getAll('roles'),
    permissions: form.getAll('permissions'),
  });
  if ('failure' in parsed) return parsed.failure;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('cmd_invite_member', {
    p_org_id: parsed.data.org_id,
    p_email: parsed.data.email,
    p_roles: parsed.data.roles,
    p_permissions: permissionsObject(parsed.data.permissions),
  });
  if (error || !data) return fail(errorCodeOf(error?.message), { values: typed(form) });
  revalidatePath('/[locale]/(panel)', 'layout');
  const token = (data as { token: string }).token;
  // Shown once. Until the notifications module sends it by email (Module 10), the person
  // inviting copies this link and sends it themselves.
  return { ok: true, data: { link: await absoluteUrl(`/invite/${token}`), email: parsed.data.email } };
}

export async function revokeInviteAction(_previous: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('cmd_revoke_invite', { p_invitation_id: String(form.get('invitation_id') ?? '') });
  if (error) return fail(errorCodeOf(error.message));
  revalidatePath('/[locale]/(panel)', 'layout');
  return { ok: true };
}

export async function updateMemberAction(_previous: FormState, form: FormData): Promise<FormState> {
  const parsed = parse(v.memberUpdateInput, form, {
    membership_id: form.get('membership_id'),
    roles: form.getAll('roles'),
    permissions: form.getAll('permissions'),
  });
  if ('failure' in parsed) return parsed.failure;
  const supabase = await createClient();
  const { error } = await supabase.rpc('cmd_update_member', {
    p_membership_id: parsed.data.membership_id,
    p_roles: parsed.data.roles,
    p_permissions: permissionsObject(parsed.data.permissions),
  });
  if (error) return fail(errorCodeOf(error.message));
  revalidatePath('/[locale]/(panel)', 'layout');
  return { ok: true };
}

export async function removeMemberAction(_previous: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('cmd_remove_member', { p_membership_id: String(form.get('membership_id') ?? '') });
  if (error) return fail(errorCodeOf(error.message));
  revalidatePath('/[locale]/(panel)', 'layout');
  return { ok: true };
}

export async function acceptInviteAction(_previous: FormState, form: FormData): Promise<FormState> {
  const token = v.inviteToken.safeParse(form.get('token'));
  if (!token.success) return fail('INVITE_INVALID');
  const name = v.personName.safeParse(form.get('full_name'));
  const supabase = await createClient();
  const { error } = await supabase.rpc('cmd_accept_invite', {
    p_token: token.data,
    p_full_name: name.success ? name.data : undefined,
  });
  if (error) {
    const code = errorCodeOf(error.message);
    return fail(code, code === 'VALIDATION_FAILED' ? { fields: { full_name: 'INVALID' } } : {});
  }
  return continueTo(supabase, null);
}

/** Creates the account of an invited person. The email comes from the invitation, never from the form. */
export async function inviteSignUpAction(_previous: FormState, form: FormData): Promise<FormState> {
  const token = v.inviteToken.safeParse(form.get('token'));
  if (!token.success) return fail('INVITE_INVALID');
  const parsed = parse(v.signUpClipperInput.omit({ email: true }), form, {
    full_name: form.get('full_name'),
    password: form.get('password'),
  });
  if ('failure' in parsed) return parsed.failure;
  const supabase = await createClient();
  const { data: preview } = await supabase.rpc('invite_preview', { p_token: token.data });
  const email = (preview as { email?: string } | null)?.email;
  if (!email) return fail('INVITE_INVALID');
  return register(form, email, parsed.data.password, { full_name: parsed.data.full_name }, `/invite/${token.data}`);
}
