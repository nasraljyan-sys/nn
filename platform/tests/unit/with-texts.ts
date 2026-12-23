import { NextIntlClientProvider } from 'next-intl';
import { createElement, type ComponentProps, type ComponentType, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { messages } from '@/lib/i18n/messages';

// The provider's own type asks for `children` among its properties, where `createElement`
// takes them as arguments; the same component, typed for that.
const Texts = NextIntlClientProvider as ComponentType<Omit<ComponentProps<typeof NextIntlClientProvider>, 'children'> & { children?: ReactNode }>;

/** The HTML of `element`, rendered with the interface texts of a language as the application's layout provides them. */
export function renderWithTexts(locale: 'ar' | 'en', element: ReactElement): string {
  return renderToStaticMarkup(createElement(Texts, { locale, messages: messages[locale], timeZone: 'Asia/Riyadh' }, element));
}
