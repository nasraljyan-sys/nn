import { getTranslations } from 'next-intl/server';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { siteMetadata } from '@/lib/site-metadata';
import { ExampleClips, ExampleFacts, ExampleHead, ExampleMoney, ExampleNav, ExampleViews } from '@/components/site/example-campaign';
import { ViewerProvider } from '@/components/home/viewer';
import { Brief, Review, Settled } from '@/components/home/process-pieces';
import { TileLink } from '@/components/ui/tile';
import { Actions, ClosingCta, PageBody, PageIntro, Section } from '@/components/site/site-shell';
import { ClientTexts } from '@/components/ui/client-texts';

export const generateMetadata = siteMetadata('example');

/**
 * One invented campaign from its brief to its report, as its advertiser would see it. The
 * same figures are on the homepage and on every picture of a dashboard; the money is worked
 * out by the approved rules (components/home/rules.ts), and nothing here is a client's work.
 */
export default async function ExampleCampaignPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('site.example');
  const tNav = await getTranslations('site.nav');

  return (
    <ClientTexts area="home">
      <ViewerProvider>
        <PageBody>
          <div className="flex flex-col gap-9 md:gap-12">
            <PageIntro badge={t('badge')} title={t('title')} lead={t('lead')} side={<ExampleHead />}>
              <Actions>
                <TileLink href="/join/advertiser">{tNav('requestCampaign')}</TileLink>
              </Actions>
            </PageIntro>
            <ExampleFacts />
          </div>

          <ExampleNav />

          <Section id="brief" title={t('brief.title')} lead={t('brief.lead')} split>
            <Brief />
          </Section>
          <Section id="clips" title={t('clips.title')} lead={t('clips.lead')}>
            <ExampleClips />
          </Section>
          <Section id="decisions" title={t('decisions.title')} lead={t('decisions.lead')} split>
            <div className="grid min-h-[440px]">
              <Review />
            </div>
          </Section>
          <Section id="views" title={t('views.title')} lead={t('views.lead')}>
            <ExampleViews />
          </Section>
          <Section id="money" title={t('money.title')} lead={t('money.lead')} split>
            <ExampleMoney />
          </Section>
          <Section id="report" title={t('report.title')} lead={t('report.lead')} split>
            <div className="grid min-h-[430px]">
              <Settled />
            </div>
          </Section>

          <ClosingCta title={t('closing')} />
        </PageBody>
      </ViewerProvider>
    </ClientTexts>
  );
}
