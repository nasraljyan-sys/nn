import { defineRouting } from 'next-intl/routing';

export const locales = ['ar', 'en'] as const;
export type Locale = (typeof locales)[number];

/** Arabic is the primary language (decision D4): it lives at "/", English at "/en". */
export const routing = defineRouting({
  locales,
  defaultLocale: 'ar',
  localePrefix: 'as-needed',
  // Arabic first: a visitor gets Arabic unless they choose English themselves.
  localeDetection: false,
  // The public pages name their two addresses themselves (lib/site-metadata.ts); the dashboards need none.
  alternateLinks: false,
});

export function directionOf(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}
