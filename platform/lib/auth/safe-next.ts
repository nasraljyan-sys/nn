import { locales } from '@/lib/i18n/routing';

/**
 * Turns an untrusted "where to go next" value into a path inside this application,
 * without its language prefix, or returns null. Absolute URLs are accepted only when they
 * point at `origin`; anything else (another site, `//host`, `javascript:`) is dropped,
 * so the sign-in pages can never be used to bounce people to another site.
 */
export function safeNextPath(value: string | null | undefined, origin?: string): string | null {
  if (!value) return null;
  let path: string;
  if (value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\')) {
    path = value;
  } else if (origin) {
    try {
      const url = new URL(value);
      if (url.origin !== new URL(origin).origin) return null;
      path = `${url.pathname}${url.search}`;
    } catch {
      return null;
    }
  } else {
    return null;
  }
  if (/[\u0000-\u001f\\]/.test(path)) return null;
  for (const locale of locales) {
    if (path === `/${locale}`) return '/';
    if (path.startsWith(`/${locale}/`)) {
      path = path.slice(locale.length + 1);
      break;
    }
  }
  return path.startsWith('//') ? null : path;
}

/** The language a "next" value was written for, when it carries a prefix. */
export function localeOfPath(value: string | null | undefined, origin?: string): (typeof locales)[number] | null {
  if (!value) return null;
  let pathname = value;
  if (!value.startsWith('/')) {
    try {
      const url = new URL(value);
      if (origin && url.origin !== new URL(origin).origin) return null;
      pathname = url.pathname;
    } catch {
      return null;
    }
  }
  return locales.find((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`)) ?? null;
}
