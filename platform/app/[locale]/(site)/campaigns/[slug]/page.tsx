import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { demoCampaigns } from '@/content/demo-campaigns';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { routing, type Locale } from '@/lib/i18n/routing';
import { demoShown } from '@/lib/site/campaigns';
import { campaignCard, campaignPage } from '@/lib/site/demo-campaigns';
import { openCampaign } from '@/lib/site/open-campaigns';
import { described } from '@/lib/site-metadata';
import { CampaignDetails } from '@/components/campaigns/campaign-details';
import { OpenCampaign } from '@/components/campaigns/open-campaign';
import { PageBody } from '@/components/site/site-shell';
import { ClientTexts } from '@/components/ui/client-texts';

type Props = PageProps<{ slug: string }>;

/** Asked once for the page and its title. */
const open = cache(openCampaign);
/** Its place among the nine, or -1: it is not one of them, or they are not shown. */
const demoAt = (slug: string): number => (demoShown() ? demoCampaigns.findIndex((one) => one.slug === slug) : -1);

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'market' });
  const entry = demoCampaigns[demoAt(slug)];
  // An invented campaign in a real creator's name has no place in a search engine's results.
  if (entry) return { ...(await described(locale, `/campaigns/${slug}`, t('page.metaTitle', { title: entry.title[locale] }), entry.summary[locale])), robots: { index: false } };
  const campaign = await open(slug, locale);
  if (!campaign) return {};
  return { ...(await described(locale, `/campaigns/${slug}`, t('page.metaTitle', { title: campaign.title }), t('page.openMeta', { title: campaign.title }))), ...(campaign.isDemo && { robots: { index: false } }) };
}

export default async function CampaignDetailsPage(props: Props) {
  const { locale, params } = await pageStart(props);
  const at = demoAt(params.slug);
  return (
    <ClientTexts area="home">
      <PageBody>
        <div className="pb-14 lg:pb-0">{at < 0 ? await openOne(params.slug, locale) : await demoOne(at, locale)}</div>
      </PageBody>
    </ClientTexts>
  );
}

async function openOne(slug: string, locale: Locale) {
  const campaign = await open(slug, locale);
  if (!campaign) notFound();
  return <OpenCampaign campaign={campaign} />;
}

async function demoOne(at: number, locale: Locale) {
  const [campaign, next] = await Promise.all([campaignPage(demoCampaigns[at]!.slug, locale), campaignCard(demoCampaigns[(at + 1) % demoCampaigns.length]!.slug, locale)]);
  if (!campaign || !next) notFound();
  return <CampaignDetails campaign={campaign} next={next} />;
}
