import 'server-only';
import { headers } from 'next/headers';
import { getLocale } from 'next-intl/server';
import { serverEnv } from '@/lib/env.server';
import type { Locale } from '@/lib/i18n/routing';

/**
 * The visitor's address, for request limits. It is taken from the first entry of
 * `x-forwarded-for`, which is trustworthy only when the hosting platform sets it
 * (it does on the platforms considered in SYSTEM-ARCHITECTURE §6). Behind anything
 * else, configure the proxy to overwrite that header.
 */
export async function clientAddress(): Promise<string> {
  const forwarded = (await headers()).get('x-forwarded-for');
  return forwarded?.split(',')[0]?.trim() || 'unknown';
}

/** An absolute link into this application, in the visitor's language, for emails. */
export async function absoluteUrl(path: string): Promise<string> {
  const locale = (await getLocale()) as Locale;
  return `${serverEnv().APP_ORIGIN}${locale === 'en' ? '/en' : ''}${path}`;
}
