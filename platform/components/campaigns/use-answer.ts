'use client';

import { useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { useFormMessages } from '@/components/auth/use-form-messages';
import type { ActionFailure } from '@/lib/errors';

/**
 * `useFormMessages` for a form that does not show every field it sends. When the server
 * names only fields the person cannot see (a hidden id), the refusal would have no sentence
 * anywhere; here it becomes the form's own.
 *
 * `shown` are the fields with a place for their sentence.
 */
export function useAnswer(state: ActionFailure | { ok: true } | null, shown: readonly string[] = []) {
  const messages = useFormMessages(state);
  const tErrors = useTranslations('errors');
  const named = Object.keys(messages.failure?.fields ?? {});
  const unseen = messages.formError === null && named.length > 0 && !named.some((name) => shown.includes(name));
  return { ...messages, formError: unseen ? tErrors('VALIDATION_FAILED') : messages.formError };
}

/**
 * Takes the person to the first field that was refused: on a phone it is often above what
 * they see when they press the button. Give the answer to the form's `ref`.
 */
export function useFirstError(state: unknown) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state === null) return;
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"], fieldset[aria-describedby*="-error"] input')?.focus();
  }, [state]);
  return form;
}
