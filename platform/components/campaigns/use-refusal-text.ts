'use client';

import { useCallback } from 'react';
import { useTranslations } from 'next-intl';
import type { ActionFailure } from '@/lib/errors';

/** One sentence for a refusal without a form: the field's own when the server names one. */
export function useRefusalText() {
  const tErrors = useTranslations('errors');
  const tFields = useTranslations('fieldErrors');
  return useCallback(
    (failure: ActionFailure): string => {
      const named = failure.code === 'VALIDATION_FAILED' ? Object.keys(failure.fields ?? {})[0] : undefined;
      if (named !== undefined && tFields.has(named as Parameters<typeof tFields.has>[0])) return tFields(named as Parameters<typeof tFields>[0]);
      if (failure.code === 'RATE_LIMITED') return tErrors('RATE_LIMITED', { minutes: Math.max(1, Math.ceil((failure.retryAfterSeconds ?? 900) / 60)) });
      return tErrors(failure.code);
    },
    [tErrors, tFields],
  );
}
