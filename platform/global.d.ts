import type { messages } from './lib/i18n/messages';
import type { Locale } from './lib/i18n/routing';

// Makes every translation key a compile-time check: a key that is missing from the
// message files is a type error, not a broken screen.
declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: (typeof messages)['ar'];
  }
}
