'use client';

import '@fontsource/zain/800.css';
import '@fontsource/noto-sans-arabic/400.css';
import '@fontsource/noto-sans-arabic/600.css';
import './globals.css';
import ar from '@/lib/i18n/messages/ar/globalError.json';
import en from '@/lib/i18n/messages/en/globalError.json';
import { Button } from '@/components/ui/button';
import { Wordmark } from '@/components/ui/logo';

/**
 * The last resort: the frame around every page failed, for instance because the server was started
 * without its configuration. Neither the visitor's language nor the usual texts can be counted on
 * here, so it brings its own words, a small section of three, and says them in both languages.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  const said = [
    { lang: 'ar', dir: 'rtl', words: ar },
    { lang: 'en', dir: 'ltr', words: en },
  ] as const;
  return (
    <html lang="ar" dir="rtl">
      <body className="antialiased">
        <title>{ar.title}</title>
        <main id="main" className="mx-auto flex min-h-dvh max-w-[60ch] flex-col items-stretch justify-center gap-10 px-6 py-16">
          <Wordmark className="h-10 w-auto self-start text-blue-600" />
          {said.map(({ lang, dir, words }) => (
            <section key={lang} lang={lang} dir={dir} className="grid justify-items-start gap-4">
              <h1 className="font-display text-[clamp(28px,4vw,40px)] leading-[1.2] font-extrabold">{words.title}</h1>
              <p className="text-body text-muted">{words.text}</p>
              <Button onClick={() => retry()}>{words.retry}</Button>
            </section>
          ))}
        </main>
      </body>
    </html>
  );
}
