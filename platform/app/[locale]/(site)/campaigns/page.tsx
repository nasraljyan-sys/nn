import { getTranslations } from 'next-intl/server';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { platforms } from '@/lib/campaigns/vocabulary';
import { allCampaigns } from '@/lib/site/campaigns';
import { sorts } from '@/lib/site/market';
import { siteMetadata } from '@/lib/site-metadata';
import { MarketPage } from '@/components/campaigns/market-page';
import { PageBody } from '@/components/site/site-shell';
import { ClientTexts } from '@/components/ui/client-texts';

export const generateMetadata = siteMetadata('campaigns');

/** The value, when it is one of those the page knows. An address is typed by anybody. */
const oneOf = <T extends string>(value: string | null, known: readonly T[]): T | undefined => known.find((one) => one === value);

export default async function CampaignsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const t = await getTranslations('market');
  const campaigns = await allCampaigns(locale);
  const fields = campaigns.flatMap((one) => (one.field ? [one.field] : []));
  const start = {
    text: (query('q') ?? '').slice(0, 60),
    field: oneOf(query('field'), fields) ?? null,
    platform: oneOf(query('platform'), platforms) ?? null,
    sort: oneOf(query('sort'), sorts) ?? 'featured',
    savedOnly: query('saved') === '1',
  };
  return (
    <ClientTexts area="home">
      <PageBody>
        <div>
          <header className="mb-7 grid gap-3 md:mb-10 md:gap-4">
            <h1 className="font-display text-[clamp(36px,5vw,72px)] leading-[1.08] font-extrabold text-balance">{t('title')}</h1>
            <p className="lead max-w-[60ch] md:text-[18px]">{t('lead')}</p>
          </header>
          <MarketPage campaigns={campaigns} start={start} />
        </div>
      </PageBody>
    </ClientTexts>
  );
}
