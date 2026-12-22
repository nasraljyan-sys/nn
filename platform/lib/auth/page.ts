import 'server-only';
import { hasLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing, type Locale } from '@/lib/i18n/routing';

export interface PageProps<P extends Record<string, string> = Record<never, never>> {
  params: Promise<{ locale: string } & P>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Common start of every page: a valid language, and the first value of each query parameter. */
export async function pageStart<P extends Record<string, string>>(props: PageProps<P>) {
  const params = await props.params;
  if (!hasLocale(routing.locales, params.locale)) notFound();
  setRequestLocale(params.locale);
  const raw = await props.searchParams;
  const query = (name: string): string | null => {
    const value = raw[name];
    return (Array.isArray(value) ? value[0] : value) ?? null;
  };
  return { locale: params.locale as Locale, params, query };
}
