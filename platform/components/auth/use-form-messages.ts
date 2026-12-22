'use client';

import { useTranslations } from 'next-intl';
import type { ActionFailure } from '@/lib/errors';

const fieldNames = [
  'email', 'password', 'full_name', 'org_name', 'phone', 'roles', 'code',
  'goal', 'platforms', 'budget_range', 'content_url', 'message', 'subject', 'consent',
  'display_name', 'country', 'city', 'bio', 'accounts', 'sample_links', 'age', 'terms',
] as const;
type FieldName = (typeof fieldNames)[number];

/**
 * Turns the outcome of a server action into text: one message for the form, and one per
 * field. Codes are translated here; nothing coming from the server is shown as-is.
 */
export function useFormMessages(state: ActionFailure | { ok: true } | null) {
  const tErrors = useTranslations('errors');
  const tFields = useTranslations('fieldErrors');
  const failure = state && !state.ok ? state : null;

  let formError: string | null = null;
  if (failure) {
    const hasFields = failure.fields && Object.keys(failure.fields).length > 0;
    if (failure.code === 'RATE_LIMITED') {
      formError = tErrors('RATE_LIMITED', { minutes: Math.max(1, Math.ceil((failure.retryAfterSeconds ?? 900) / 60)) });
    } else if (!(failure.code === 'VALIDATION_FAILED' && hasFields)) {
      formError = tErrors(failure.code);
    }
  }

  const fieldError = (name: string): string | undefined =>
    failure?.fields?.[name] && (fieldNames as readonly string[]).includes(name) ? tFields(name as FieldName) : undefined;
  const valueOf = (name: string, fallback = ''): string => failure?.values?.[name] ?? fallback;

  return { formError, fieldError, valueOf, failure };
}
