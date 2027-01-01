'use server';

import { revalidatePath } from 'next/cache';
import { getLocale } from 'next-intl/server';
import type { z } from 'zod';
import { clientAddress } from '@/lib/auth/request';
import { errorCodeOf, type ActionFailure, type ErrorCode, type FormState } from '@/lib/errors';
import type { Locale } from '@/lib/i18n/routing';
import { createClient } from '@/lib/supabase/server';
import { countAttempt, submitInquiry } from '@/lib/supabase/system';
import { fieldErrors } from '@/lib/validation/auth';
import * as v from '@/lib/validation/site';

/**
 * The public site's forms, the clipper's application, and the follow-up of requests.
 * Same path as every other action: validate → count the attempt where a limit applies →
 * call a database command → translate the outcome into a stable code.
 */

function fail(code: ErrorCode, extra: Partial<ActionFailure> = {}): ActionFailure {
  return { ok: false, code, ...extra };
}

/** What was typed, so an error does not empty the form. Lists are joined with commas. */
function typed(form: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value !== 'string' || key.startsWith('$')) continue;
    out[key] = key in out ? `${out[key]},${value}` : value;
  }
  return out;
}

function parse<S extends z.ZodType>(schema: S, form: FormData, input: unknown): { data: z.infer<S> } | { failure: ActionFailure } {
  const result = schema.safeParse(input);
  if (result.success) return { data: result.data };
  return { failure: fail('VALIDATION_FAILED', { fields: fieldErrors(result.error), values: typed(form) }) };
}

const text = (form: FormData, name: string): string => {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
};

/**
 * A field no person sees or fills (it is hidden from sight and from assistive tools).
 * Automated senders fill every field; their request is dropped but answered like a
 * success, so they learn nothing.
 */
const isTrap = (form: FormData) => text(form, 'website') !== '';

async function send(form: FormData, input: Parameters<typeof submitInquiry>[0]): Promise<FormState> {
  const attempt = await countAttempt('inquiry', await clientAddress());
  if (!attempt.allowed) return fail('RATE_LIMITED', { retryAfterSeconds: attempt.retryAfterSeconds, values: typed(form) });
  if (!(await submitInquiry(input))) return fail('INTERNAL', { values: typed(form) });
  return { ok: true };
}

export async function requestCampaignAction(_previous: FormState, form: FormData): Promise<FormState> {
  if (isTrap(form)) return { ok: true };
  const parsed = parse(v.campaignRequestInput, form, {
    full_name: text(form, 'full_name'),
    email: text(form, 'email'),
    phone: text(form, 'phone').trim(),
    org_name: text(form, 'org_name'),
    goal: text(form, 'goal'),
    platforms: form.getAll('platforms'),
    budget_range: text(form, 'budget_range'),
    content_url: text(form, 'content_url').trim(),
    consent: text(form, 'consent'),
  });
  if ('failure' in parsed) return parsed.failure;
  const d = parsed.data;
  return send(form, {
    kind: 'campaign',
    fullName: d.full_name,
    email: d.email,
    phone: d.phone || null,
    orgName: d.org_name,
    details: {
      goal: d.goal,
      ...(d.platforms.length ? { platforms: d.platforms } : {}),
      ...(d.budget_range ? { budget_range: d.budget_range } : {}),
      ...(d.content_url ? { content_url: d.content_url } : {}),
    },
    locale: (await getLocale()) as Locale,
  });
}

export async function contactAction(_previous: FormState, form: FormData): Promise<FormState> {
  if (isTrap(form)) return { ok: true };
  const parsed = parse(v.contactInput, form, {
    full_name: text(form, 'full_name'),
    email: text(form, 'email'),
    phone: text(form, 'phone').trim(),
    subject: text(form, 'subject').trim(),
    message: text(form, 'message'),
    consent: text(form, 'consent'),
  });
  if ('failure' in parsed) return parsed.failure;
  const d = parsed.data;
  return send(form, {
    kind: 'contact',
    fullName: d.full_name,
    email: d.email,
    phone: d.phone || null,
    orgName: null,
    details: { message: d.message, ...(d.subject ? { subject: d.subject } : {}) },
    locale: (await getLocale()) as Locale,
  });
}

/** The clipper's application: up to three accounts and three sample links; empty rows are skipped. */
export async function submitClipperApplicationAction(_previous: FormState, form: FormData): Promise<FormState> {
  const rows = [1, 2, 3];
  const accounts = rows
    .map((n) => ({ platform: text(form, `platform_${n}`), handle: text(form, `handle_${n}`).trim() }))
    .filter((row) => row.platform !== '' || row.handle !== '');
  const parsed = parse(v.clipperApplicationInput, form, {
    display_name: text(form, 'display_name'),
    country: text(form, 'country'),
    city: text(form, 'city'),
    bio: text(form, 'bio'),
    accounts,
    sample_links: rows.map((n) => text(form, `sample_${n}`).trim()).filter(Boolean),
    age: text(form, 'age'),
    terms: text(form, 'terms'),
  });
  if ('failure' in parsed) return parsed.failure;
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc('cmd_submit_clipper_application', {
    p_display_name: d.display_name,
    p_country: d.country,
    p_city: d.city,
    p_bio: d.bio,
    p_accounts: d.accounts,
    p_sample_links: d.sample_links,
    p_age_confirmed: true,
    p_terms_accepted: true,
  });
  if (error) return fail(errorCodeOf(error.message), { values: typed(form) });
  revalidatePath('/[locale]/(panel)', 'layout');
  return { ok: true };
}

/** The team marks a request from the site as being followed up, closed, or new again. */
export async function updateInquiryAction(form: FormData): Promise<void> {
  const parsed = v.inquiryUpdateInput.safeParse({
    id: text(form, 'id'),
    status: text(form, 'status'),
    note: text(form, 'note') || undefined,
  });
  if (!parsed.success) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc('cmd_update_inquiry', {
    p_id: parsed.data.id,
    p_status: parsed.data.status,
    p_note: parsed.data.note,
  });
  if (error) console.error('inquiry not updated', errorCodeOf(error.message));
  revalidatePath('/[locale]/(panel)', 'layout');
}
