import 'server-only';
import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { getSessionContext, panelsOf, type Panel } from '@/lib/auth/context';
import { routing, type Locale } from '@/lib/i18n/routing';
import { navOf, plannedSection } from './nav';

const texts = (locale: Locale) => getTranslations({ locale });

/** The dashboard section a page belongs to, or null for a page of the person's own account. */
type Place = { panel: Panel; section: string } | null;

const opens = async (place: Place): Promise<boolean> => {
  if (place === null) return true;
  const context = await getSessionContext();
  return context !== null && panelsOf(context).includes(place.panel) && navOf(place.panel, context).some((item) => item.key === place.section);
};

/**
 * The browser-tab title of a dashboard page: what its heading says, then the product. A tab
 * is all that tells two open campaigns apart. `nameOf` gives the heading in the page's
 * language, or null for something this person may not see.
 *
 * A title also reaches the "not found" page, so whoever may not open the section gets the
 * product's name alone.
 */
export function panelMetadata<P extends Record<string, string> = Record<never, never>>(
  place: Place,
  nameOf: (page: { t: Awaited<ReturnType<typeof texts>>; locale: Locale; params: P }) => string | null | Promise<string | null>,
) {
  return async ({ params }: { params: Promise<{ locale: string } & P> }): Promise<Metadata> => {
    const page = await params;
    if (!hasLocale(routing.locales, page.locale) || !(await opens(place))) return {};
    const t = await texts(page.locale);
    const name = await nameOf({ t, locale: page.locale, params: page });
    return name === null ? {} : { title: t('meta.page', { name }) };
  };
}

/** The same for the sections that are in the menu but not built yet. */
export function plannedMetadata(panel: Panel) {
  return async (props: { params: Promise<{ locale: string; section: string }> }): Promise<Metadata> => {
    const { section } = await props.params;
    if (!plannedSection(panel, section)) return {};
    return panelMetadata({ panel, section }, ({ t }) => (t as unknown as (key: string) => string)(`panel.${panel}.sections.${section}.nav`))(props);
  };
}

/** The title of something named in Arabic and perhaps in English, as `LocalText` shows it. */
export function namedIn(locale: Locale, name: { ar: string; en: string | null } | null): string | null {
  if (name === null) return null;
  return locale === 'en' && name.en?.trim() ? name.en : name.ar;
}
