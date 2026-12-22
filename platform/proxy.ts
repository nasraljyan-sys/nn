import createMiddleware from 'next-intl/middleware';
import { routing } from '@/lib/i18n/routing';

// Locale negotiation and locale-prefixed routing. Session checks join here in Module 2.
export default createMiddleware(routing);

export const config = {
  // Everything except API routes, Next.js internals and static files.
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
