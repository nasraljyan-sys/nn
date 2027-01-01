import createIntlMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { routing } from '@/lib/i18n/routing';
import { playerOrigins } from '@/lib/site/posted-clips';
import { publicEnv } from '@/lib/env';
import { sessionCookieOptions } from '@/lib/supabase/cookies';
import { doorOf, isPass, TRIAL_COOKIE, TRIAL_NEXT } from '@/lib/trial';

/**
 * Runs before every page request. In order:
 *   1. builds this response's Content-Security-Policy, with a one-time nonce;
 *   2. while the trial is closed, shows its door to whoever has not given the code (lib/trial.ts);
 *   3. keeps the session fresh (an expired access token is renewed here);
 *   4. sends signed-out visitors away from the private areas;
 *   5. hands over to the language router.
 *
 * Step 4 is a convenience, not the protection: each page checks again on the server
 * (lib/auth/guards.ts) and the database enforces access whatever happens here.
 */
const intl = createIntlMiddleware(routing);

const PRIVATE = /^\/(?:(?:ar|en)\/)?(admin|brand|clipper|account|welcome|mfa|reset-password)(?:\/|$)/;

/** The origin of the Supabase project, or nothing when the variable is missing or is not a web address. */
function storageOrigin(): string {
  const address = process.env.SUPABASE_URL ?? '';
  if (!URL.canParse(address)) return '';
  const { protocol, origin } = new URL(address);
  return protocol === 'https:' || protocol === 'http:' ? ` ${origin}` : '';
}

function contentSecurityPolicy(nonce: string, isPrivate: boolean): string {
  const dev = process.env.NODE_ENV === 'development';
  const https = (process.env.APP_ORIGIN ?? '').startsWith('https://');
  return [
    `default-src 'self'`,
    // Only scripts carrying this response's nonce run. No inline script, no third party.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? ` 'unsafe-eval'` : ''}`,
    `style-src 'self'${dev ? ` 'unsafe-inline'` : ` 'nonce-${nonce}'`}`,
    `img-src 'self' data: blob:`,
    `font-src 'self'`,
    // The browser talks to this server, which calls Supabase for it, with one exception: a
    // campaign file goes straight to storage, to an address the server signs for that one
    // file. So exactly that origin is added, and only here: nothing stored is ever shown in
    // a page, and img-src and media-src stay closed to it.
    `connect-src 'self'${storageOrigin()}${dev ? ' ws:' : ''}`,
    // The official players of the clips on the homepage, and nothing else. On every public page,
    // because a visitor can reach the homepage from any of them without a new document; never
    // inside the dashboards.
    `frame-src ${!isPrivate && playerOrigins.length ? playerOrigins.join(' ') : "'none'"}`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    ...(https ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
}

export default async function proxy(request: NextRequest): Promise<NextResponse> {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const isPrivate = PRIVATE.test(request.nextUrl.pathname);
  const csp = contentSecurityPolicy(nonce, isPrivate);
  // Next.js reads the nonce from the request's own CSP header and applies it to its scripts.
  request.headers.set('x-nonce', nonce);
  request.headers.set('Content-Security-Policy', csp);
  request.headers.delete(TRIAL_NEXT);

  const code = process.env.TRIAL_CODE;
  if (doorOf({ code, appEnv: publicEnv.NEXT_PUBLIC_APP_ENV }) !== 'open' && !isPass(request.cookies.get(TRIAL_COOKIE)?.value, code)) {
    // The door stands at the address that was asked for, so that a link in an email still leads where it should.
    const { pathname, search } = request.nextUrl;
    const locale = /^\/en(?:\/|$)/.test(pathname) ? 'en' : 'ar';
    request.headers.set(TRIAL_NEXT, /^\/(?:(?:ar|en)\/)?enter$/.test(pathname) ? '/' : `${pathname}${search}`);
    request.headers.set('X-NEXT-INTL-LOCALE', locale);
    const door = NextResponse.rewrite(new URL(`/${locale}/enter`, request.url), { request });
    door.headers.set('Content-Security-Policy', csp);
    door.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return door;
  }

  const pendingCookies: Array<{ name: string; value: string; options?: Record<string, unknown> }> = [];
  let signedIn = false;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const hasSession = request.cookies.getAll().some((c) => c.name.startsWith('sb-'));
  if (url && key && hasSession) {
    const supabase = createServerClient(url, key, {
      cookieOptions: sessionCookieOptions,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list) => {
          for (const cookie of list) {
            request.cookies.set(cookie.name, cookie.value); // seen by the page rendered next
            pendingCookies.push(cookie); // sent back to the browser
          }
        },
      },
    });
    const { data } = await supabase.auth.getClaims();
    signedIn = Boolean(data?.claims.sub);
  }

  let response: NextResponse;
  const { pathname, search } = request.nextUrl;
  if (!signedIn && isPrivate) {
    const prefix = pathname.startsWith('/en/') || pathname === '/en' ? '/en' : '';
    const login = new URL(`${prefix}/login`, request.url);
    login.searchParams.set('next', `${pathname}${search}`);
    response = NextResponse.redirect(login);
  } else {
    response = intl(request);
  }

  for (const { name, value, options } of pendingCookies) {
    response.cookies.set(name, value, { ...options, ...sessionCookieOptions });
  }
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

export const config = {
  // Everything except our own API routes and real files, each named exactly. A page's actions run at any
  // address that reaches the page, so an address left out here is a way around the door.
  matcher: '/((?!_next/static/|_next/image$|media/[^/]+\\.(?:png|webp)$|api/(?:covers|files|session|v1)/|(?:apple-icon\\.png|icon\\.svg|manifest\\.webmanifest|robots\\.txt|sitemap\\.xml)$).*)',
};
