import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { routing } from '@/lib/i18n/routing';

type Page = 'home' | 'campaigns' | 'how' | 'advertisers' | 'clippers' | 'faq' | 'contact' | 'joinBrand' | 'joinClipper' | 'legal.terms' | 'legal.privacy';

/** The browser-tab title of a public page, in the page's language. */
export function siteMetadata(page: Page) {
  return async ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => {
    const { locale } = await params;
    if (!hasLocale(routing.locales, locale)) return {};
    const t = await getTranslations({ locale, namespace: 'site' });
    return { title: t(`${page}.metaTitle`) };
  };
}
