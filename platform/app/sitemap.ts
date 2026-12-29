import type { MetadataRoute } from 'next';
import { isProduction } from '@/lib/env';
import { addressOf, languagesOf, sitePages } from '@/lib/site-metadata';
import { openCampaigns } from '@/lib/site/open-campaigns';

export const dynamic = 'force-dynamic';

/** The public pages and the campaigns that are open now, each in its two languages. Empty outside production. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isProduction) return [];
  const campaigns = (await openCampaigns('ar')).filter((campaign) => !campaign.isDemo).map((campaign) => `/campaigns/${campaign.slug}`);
  return [...Object.values(sitePages), ...campaigns].flatMap((path) => (['ar', 'en'] as const).map((locale) => ({ url: addressOf(locale, path), alternates: { languages: languagesOf(path) } })));
}
