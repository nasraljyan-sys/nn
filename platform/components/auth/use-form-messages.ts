'use client';

import { useTranslations } from 'next-intl';
import { missingWordsOf, sentenceKeyOf, type ActionFailure, type MissingWord } from '@/lib/errors';
import type { messages } from '@/lib/i18n/messages';

type FieldName = keyof (typeof messages)['ar']['fieldErrors'];
/** Every sentence but the one that needs its minutes. */
type Sentence = Exclude<keyof (typeof messages)['ar']['errors'], 'RATE_LIMITED'>;

/**
 * Turns the outcome of a server action into text: one message for the form, and one per
 * field. Codes, and the known details of a code, are translated here; nothing coming from the server is shown as-is.
 *
 * A field the server names always gets a sentence: its own (`fieldErrors.<name>`) when one
 * was written, otherwise the general one — so a wrong field is never left unmarked because
 * nobody listed its name here. `detailWords` are the things a refusal lists as missing
 * (sending for review, approving, settling); each has a text under `campaigns.missing`.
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
      formError = tErrors(sentenceKeyOf(failure) as Sentence);
    }
  }

  const fieldError = (name: string): string | undefined => {
    if (!failure?.fields?.[name]) return undefined;
    return tFields.has(name as FieldName) ? tFields(name as FieldName) : tFields('invalid');
  };
  const valueOf = (name: string, fallback = ''): string => failure?.values?.[name] ?? fallback;
  const detailWords: MissingWord[] = missingWordsOf(failure?.detail);

  return { formError, fieldError, valueOf, failure, detailWords };
}
