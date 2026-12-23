import type { Locale } from '@/lib/i18n/routing';

/** Dates in the Gregorian calendar with Latin digits, in both languages (design system §2.2). */
export function formatDate(value: string | Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-u-nu-latn-ca-gregory' : 'en-GB', {
    dateStyle: 'medium',
    timeZone: 'Asia/Riyadh',
  }).format(new Date(value));
}

const numbers = (locale: Locale): string => (locale === 'ar' ? 'ar-u-nu-latn-ca-gregory' : 'en-GB');

/** A moment: the day and the time of day, in Riyadh. */
export function formatDateTime(value: string | Date, locale: Locale): string {
  return new Intl.DateTimeFormat(numbers(locale), {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Riyadh',
  }).format(new Date(value));
}

const sizeUnits = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;

/**
 * The size of a file in the largest unit that keeps the figure readable. A megabyte here is
 * 1024 × 1024 bytes, the same megabyte the upload limits are counted in, so a file at its
 * limit reads as the limit. The unit's name comes from the platform, in the reader's language.
 */
export function formatFileSize(bytes: number, locale: Locale): string {
  let value = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  let step = 0;
  const digits = (): number => (step < 2 ? 0 : 1);
  const rounded = (): number => Number(value.toFixed(digits()));
  // The rounded figure decides the unit: 1,048,500 bytes is "1 MB", not "1,024 kB".
  while (step < sizeUnits.length - 1 && rounded() >= 1024) {
    value /= 1024;
    step += 1;
  }
  const unit = sizeUnits[step] ?? 'byte';
  return new Intl.NumberFormat(numbers(locale), {
    style: 'unit',
    unit,
    // Arabic has no familiar short form for these units; English spells out only "bytes".
    unitDisplay: locale === 'ar' || unit === 'byte' ? 'long' : 'short',
    maximumFractionDigits: digits(),
  }).format(value);
}

/** A percentage given as a number of percent (12.5 → 12.5%), with at most two decimals. */
export function formatPercent(value: number, locale: Locale): string {
  return new Intl.NumberFormat(numbers(locale), { style: 'percent', maximumFractionDigits: 2 }).format(
    (Number.isFinite(value) ? value : 0) / 100,
  );
}
