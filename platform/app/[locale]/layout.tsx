import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isProduction } from '@/lib/env';
import { serverEnv } from '@/lib/env.server';
import { preloadFonts } from '@/lib/fonts';
import { directionOf, routing } from '@/lib/i18n/routing';
import { ClientTexts } from '@/components/ui/client-texts';
import { EnvBanner } from '@/components/ui/env-banner';
import { ToastProvider } from '@/components/ui/toast';

// Fonts are served with the app, not from a third-party host (design system §2.2).
import '@fontsource/zain/700.css';
import '@fontsource/zain/800.css';
import '@fontsource/zain/900.css';
import '@fontsource/noto-sans-arabic/400.css';
import '@fontsource/noto-sans-arabic/500.css';
import '@fontsource/noto-sans-arabic/600.css';
import '@fontsource/noto-sans-arabic/700.css';
import '../globals.css';

// Every page is rendered per request: each response carries its own Content-Security-Policy
// nonce (proxy.ts), which a page built ahead of time could not have.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'meta' });
  return { metadataBase: new URL(serverEnv().APP_ORIGIN), title: t('title'), description: t('description') };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  preloadFonts(locale);
  const t = await getTranslations('common');

  return (
    <html lang={locale} dir={directionOf(locale)}>
      <body className={`min-h-dvh antialiased ${isProduction ? '[--bar:0px]' : '[--bar:28px]'}`}>
        <a
          href="#main"
          className="text-small sr-only rounded-control bg-surface px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:start-4 focus:top-10 focus:z-60 focus:shadow-float"
        >
          {t('skipToContent')}
        </a>
        <EnvBanner />
        <ClientTexts area="root">
          <ToastProvider closeLabel={t('close')}>{children}</ToastProvider>
        </ClientTexts>
      </body>
    </html>
  );
}
