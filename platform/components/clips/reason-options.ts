import type { ReasonCode } from '@/lib/clips/types';
import type { Locale } from '@/lib/i18n/routing';

/** The reasons as a select's options, labelled in the reader's language. The value is the code, untouched. */
export function reasonOptions(reasons: readonly ReasonCode[], locale: Locale): { code: string; label: string }[] {
  return reasons.map(({ code, label_ar, label_en }) => ({ code, label: locale === 'ar' ? label_ar : label_en }));
}
