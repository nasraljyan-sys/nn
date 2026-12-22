import type { Locale } from '@/lib/i18n/routing';

/** Dates in the Gregorian calendar with Latin digits, in both languages (design system §2.2). */
export function formatDate(value: string | Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-u-nu-latn-ca-gregory' : 'en-GB', {
    dateStyle: 'medium',
    timeZone: 'Asia/Riyadh',
  }).format(new Date(value));
}
