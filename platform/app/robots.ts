import type { MetadataRoute } from 'next';
import { isProduction } from '@/lib/env';
import { serverEnv } from '@/lib/env.server';

export const dynamic = 'force-dynamic';

/**
 * What a crawler may read. The dashboards and what stands behind them answer nobody who has not
 * signed in; saying so here only spares it the visit. Outside production every answer carries
 * "noindex" (next.config.ts), which a crawler has to be let in to see.
 */
export default function robots(): MetadataRoute.Robots {
  if (!isProduction) return { rules: { userAgent: '*', allow: '/' } };
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['', '/en'].flatMap((language) => ['admin', 'brand', 'clipper', 'account'].map((area) => `${language}/${area}/`)).concat('/api/') },
    sitemap: new URL('/sitemap.xml', serverEnv().APP_ORIGIN).href,
  };
}
