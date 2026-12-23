import { createTranslator, NextIntlClientProvider } from 'next-intl';
import { createElement, type ComponentProps, type ComponentType, type ReactElement, type ReactNode } from 'react';
import { prerender } from 'react-dom/static';
import { messages } from '@/lib/i18n/messages';

type Language = 'ar' | 'en';

/** The language of the page being rendered, for the stand-in of `next-intl/server`. */
let language: Language = 'ar';

/**
 * Stands in for `next-intl/server`, which needs the framework's request:
 * `vi.mock('next-intl/server', async () => (await import('./server-texts')).serverTexts)`.
 */
export const serverTexts = {
  getLocale: async () => language,
  getTranslations: async (namespace?: string) => createTranslator({ locale: language, messages: messages[language], namespace: namespace as never }),
};

const Texts = NextIntlClientProvider as ComponentType<Omit<ComponentProps<typeof NextIntlClientProvider>, 'children'> & { children?: ReactNode }>;

/**
 * The HTML of a server component, async ones inside it included. `renderWithTexts` is for
 * components that answer at once. The comments React leaves between texts are taken out.
 */
export async function renderServer(locale: Language, element: ReactElement): Promise<string> {
  language = locale;
  const { prelude } = await prerender(createElement(Texts, { locale, messages: messages[locale], timeZone: 'Asia/Riyadh' }, element), {
    onError: (error) => {
      throw error;
    },
  });
  return (await new Response(prelude as ReadableStream).text()).replace(/<!--.*?-->/g, '');
}
