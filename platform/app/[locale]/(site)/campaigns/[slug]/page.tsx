import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { demoCampaigns } from '@/content/demo-campaigns';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { routing } from '@/lib/i18n/routing';
import { campaignCard, campaignPage } from '@/lib/site/demo-campaigns';
import { CampaignDetails } from '@/components/campaigns/campaign-details';
import { PageBody } from '@/components/site/site-shell';
import { ClientTexts } from '@/components/ui/client-texts';

type Props = PageProps<{ slug: string }>;

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const { locale, slug } = await params;
  const entry = demoCampaigns.find((one) => one.slug === slug);
  if (!entry || !hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'market' });
  // An invented campaign in a real creator's name has no place in a search engine's results.
  return { title: t('page.metaTitle', { title: entry.title[locale] }), description: entry.summary[locale], robots: { index: false } };
}

export default async function CampaignDetailsPage(props: Props) {
  const { locale, params } = await pageStart(props);
  const at = demoCampaigns.findIndex((one) => one.slug === params.slug);
  const after = demoCampaigns[(at + 1) % demoCampaigns.length];
  if (at < 0 || !after) notFound();
  const [campaign, next] = await Promise.all([campaignPage(params.slug, locale), campaignCard(after.slug, locale)]);
  if (!campaign || !next) notFound();
  return (
    <ClientTexts area="home">
      <PageBody>
        <div className="pb-14 lg:pb-0"><CampaignDetails campaign={campaign} next={next} /></div>
      </PageBody>
    </ClientTexts>
  );
}
