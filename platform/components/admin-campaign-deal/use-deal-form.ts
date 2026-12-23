'use client';

import { useEffect, useId, useRef } from 'react';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import type { ActionFailure } from '@/lib/errors';

/**
 * What the long forms of an agreement share: each field with its saved or typed value and
 * its sentence, and an answer the person is taken to — the button they pressed is far below
 * it, and disappears when a saved form closes again.
 */
export function useDealForm<Name extends string>(state: ActionFailure | { ok: true } | null, saved: Partial<Record<Name, string>> | null, shown: readonly Name[]) {
  const { formError, fieldError, valueOf, failure } = useAnswer(state, shown);
  const form = useFirstError(state);
  const id = useId();
  const answer = useRef<HTMLDivElement>(null);
  const spoke = state?.ok === true || formError !== null;

  useEffect(() => {
    if (state !== null && spoke) answer.current?.focus();
  }, [state, spoke]);

  const value = (name: Name): string => valueOf(name, saved?.[name] ?? '');
  return {
    formError,
    fieldError,
    /** The form comes back open with its sentences, also when it was sent before any script ran. */
    refused: failure !== null,
    form,
    answer,
    value,
    /** Everything a field needs but its label. Its id is this form's own: the page has other forms with the same names. */
    field: (name: Name) => ({ id: `${id}-${name}`, name, defaultValue: value(name), error: fieldError(name) }),
    /** The key makes a field take the typed value back after a refusal, and the saved one after a save. */
    keyOf: (name: Name): string => `${name}:${value(name)}`,
    /** A box that is not ticked is not posted: after a refusal that means "no", not "as saved". */
    ticked: (name: Name): boolean => (failure?.values ? (failure.values[name] ?? '') !== '' : (saved?.[name] ?? '') !== ''),
  };
}
