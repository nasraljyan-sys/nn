import { getTranslations } from 'next-intl/server';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { someCampaigns } from '@/lib/site/campaigns';
import { labelOfAll } from '@/lib/site/market';
import { siteMetadata } from '@/lib/site-metadata';
import { Label } from '@/components/campaigns/parts';
import { CampaignRows, EarningsOfAll } from '@/components/campaigns/try-now';
import { TextLink, TileLink } from '@/components/ui/tile';
import { Actions, BluePanel, CardGrid, ClosingCta, InfoCard, PageBody, PageIntro, Section, Ticks } from '@/components/site/site-shell';
import { ClientTexts } from '@/components/ui/client-texts';

export const generateMetadata = siteMetadata('clippers');

const take = [
  { key: 'c1', icon: 'book' },
  { key: 'c2', icon: 'scale' },
  { key: 'c3', icon: 'wallet' },
] as const;

export default async function ClippersPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const t = await getTranslations('site.clippers');
  const tTake = await getTranslations('site.take');
  const tNav = await getTranslations('site.nav');
  const tMarket = await getTranslations('market');
  const { campaigns } = await someCampaigns(locale);
  const few = campaigns.slice(0, 4);
  const label = labelOfAll(few);

  return (
    <ClientTexts area="home">
      <PageBody>
        <PageIntro
          badge={t('badge')}
          title={t('title')}
          lead={t('lead')}
          side={
            few.length > 0 && (
              <BluePanel>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h2 className="font-display text-[clamp(24px,2.4vw,32px)] leading-tight font-bold">{t(label === 'demo' ? 'stageTitle' : 'stageAnyTitle')}</h2>
                  {label && <Label what={label} />}
                </div>
                <p className="max-w-[45ch] text-[15px] leading-[1.75] text-blue-on">{t(label === 'demo' ? 'stageLead' : 'stageAnyLead')}</p>
                <CampaignRows campaigns={few} />
              </BluePanel>
            )
          }
        >
          <Actions>
            <TileLink href="/join/clipper">{tNav('joinClipper')}</TileLink>
            <TileLink href="/campaigns" v="outline">
              {tMarket('explore')}
            </TileLink>
          </Actions>
        </PageIntro>

        <Section title={t('getTitle')}>
          <CardGrid>
            {take.map(({ key, icon }) => (
              <InfoCard key={key} icon={icon} title={tTake(`${key}.t`)} body={tTake(`${key}.d`)} />
            ))}
          </CardGrid>
        </Section>

        <Section
          title={t('pay.title')}
          lead={t('pay.body')}
          action={
            <TextLink href="/faq#clipper" className="inline-flex min-h-11 items-center text-[15px]">
              {t('pay.link')}
            </TextLink>
          }
        >
          <EarningsOfAll campaigns={campaigns} />
        </Section>

        <Section title={t('join.title')}>
          <CardGrid columns={4} ordered>
            {([1, 2, 3, 4] as const).map((n) => (
              <InfoCard key={n} step={n} title={t(`join.j${n}.t`)} body={t(`join.j${n}.d`)} />
            ))}
          </CardGrid>
        </Section>

        <Section title={t('rules.title')} split>
          <Ticks items={(['r1', 'r2', 'r3', 'r4'] as const).map((key) => t(`rules.${key}`))} />
        </Section>

        <ClosingCta title={t('closing')} primary="clipper" />
      </PageBody>
    </ClientTexts>
  );
}
