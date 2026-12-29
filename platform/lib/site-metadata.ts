import 'server-only';
import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { serverEnv } from '@/lib/env.server';
import { routing, type Locale } from '@/lib/i18n/routing';

/**
 * What a public page says of itself to a browser's tab, a search engine and a link that is shared:
 * its title and description, its one address in each language, and a picture.
 */

/** The public pages and where they are. The sitemap lists these, and the open campaigns after them. */
export const sitePages = {
  home: '/',
  campaigns: '/campaigns',
  how: '/how-it-works',
  advertisers: '/advertisers',
  clippers: '/clippers',
  faq: '/faq',
  contact: '/contact',
  joinBrand: '/join/advertiser',
  joinClipper: '/join/clipper',
  'legal.terms': '/terms',
  'legal.privacy': '/privacy',
} as const;
type Page = keyof typeof sitePages;

/** The whole address of a public page: Arabic at the root, English under /en. */
export function addressOf(locale: Locale, path: string): string {
  const inLanguage = locale === 'en' ? `/en${path === '/' ? '' : path}` : path;
  return new URL(inLanguage, serverEnv().APP_ORIGIN).href;
}

/** The same page in each language, and Arabic for whoever reads neither. */
export const languagesOf = (path: string) => ({ ar: addressOf('ar', path), en: addressOf('en', path), 'x-default': addressOf('ar', path) });

/** The picture of a link to the site, one in each language (`npm run share-images`). */
const picture = { width: 1200, height: 630 };

export async function described(locale: Locale, path: string, title: string, description: string): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'meta' });
  const url = addressOf(locale, path);
  const images = [{ url: `/media/share-${locale}.png`, ...picture, alt: t('picture') }];
  return {
    title,
    description,
    // A list filtered by an address ending in "?…" is still the one page.
    alternates: { canonical: url, languages: languagesOf(path) },
    openGraph: { type: 'website', siteName: t('title'), title, description, url, locale: locale === 'ar' ? 'ar_SA' : 'en_US', alternateLocale: locale === 'ar' ? 'en_US' : 'ar_SA', images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

/** The metadata of a public page, in the page's language. */
export function siteMetadata(page: Page) {
  return async ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => {
    const { locale } = await params;
    if (!hasLocale(routing.locales, locale)) return {};
    const t = await getTranslations({ locale, namespace: 'site' });
    return described(locale, sitePages[page], t(`${page}.metaTitle`), t(`${page}.metaDescription`));
  };
}
