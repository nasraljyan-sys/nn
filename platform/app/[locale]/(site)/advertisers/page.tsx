import { getTranslations } from 'next-intl/server';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { demoCampaign } from '@/lib/demo';
import { formatAmount } from '@/lib/money';
import { siteMetadata } from '@/lib/site-metadata';
import { PhoneShot } from '@/components/home/about-phone';
import { Booking } from '@/components/home/booking';
import { DemoChip } from '@/components/ui/chips';
import { TextLink, TileLink } from '@/components/ui/tile';
import { Actions, BluePanel, CardGrid, ClosingCta, DashboardShot, InfoCard, PageBody, PageIntro, Section, Ticks } from '@/components/site/site-shell';
import { ClientTexts } from '@/components/ui/client-texts';

export const generateMetadata = siteMetadata('advertisers');

const who = [
  { key: 'w1', icon: 'users' },
  { key: 'w2', icon: 'megaphone' },
  { key: 'w3', icon: 'building' },
] as const;
const take = [
  { key: 'b1', icon: 'book' },
  { key: 'b2', icon: 'eye' },
  { key: 'b3', icon: 'receipt' },
] as const;

export default async function AdvertisersPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('site.advertisers');
  const tTake = await getTranslations('site.take');
  const tNav = await getTranslations('site.nav');
  const tc = await getTranslations('common');
  const d = demoCampaign;

  return (
    <ClientTexts area="home">
      <PageBody>
        <PageIntro
          badge={t('badge')}
          title={t('title')}
          lead={t('lead')}
          side={
            <BluePanel className="relative h-[clamp(400px,96vw,560px)] pb-0! sm:h-[520px]">
              <div className="flex items-start justify-between gap-4">
                <p className="grid gap-1">
                  <span className="text-small text-blue-on">{t('stageFigure')}</span>
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="fig text-[clamp(30px,3.4vw,46px)]">{formatAmount(d.spent)}</span>
                    <span className="text-small text-blue-on">
                      {tc('of')} <span className="fig text-[20px] text-surface">{formatAmount(d.budget)}</span> {tc('currency')}
                    </span>
                  </span>
                </p>
                <span className="text-blue-on">
                  <DemoChip />
                </span>
              </div>
              <PhoneShot first screen="overview" alt={t('shotAlt')} className="mx-auto mt-2 w-full max-w-[300px]" />
            </BluePanel>
          }
        >
          <Actions>
            <TileLink href="/join/advertiser">{tNav('requestCampaign')}</TileLink>
            <TileLink href="#booking" v="outline">
              {t('book')}
            </TileLink>
          </Actions>
        </PageIntro>

        <Section title={t('who.title')}>
          <CardGrid>
            {who.map(({ key, icon }) => (
              <InfoCard key={key} icon={icon} title={t(`who.${key}.t`)} body={t(`who.${key}.d`)} />
            ))}
          </CardGrid>
        </Section>

        <Section title={t('getTitle')}>
          <CardGrid>
            {take.map(({ key, icon }) => (
              <InfoCard key={key} icon={icon} title={tTake(`${key}.t`)} body={tTake(`${key}.d`)} />
            ))}
          </CardGrid>
        </Section>

        <Section title={t('dash.title')}>
          <div className="grid items-center gap-7 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
            <DashboardShot screen="campaign" alt={t('dash.alt')} />
            <Ticks items={(['d1', 'd2', 'd3', 'd4', 'd5'] as const).map((key) => t(`dash.${key}`))} />
          </div>
        </Section>

        <div className="grid gap-3 md:grid-cols-2 md:gap-5">
          {(['pricing', 'manage'] as const).map((key) => (
            <section key={key} className="flex flex-col items-start gap-3 rounded-stage p-[clamp(20px,3.4vw,40px)] ring-1 ring-line ring-inset">
              <h2 className="h-item">{t(`${key}.title`)}</h2>
              <p className="lead">{t(`${key}.body`)}</p>
              {key === 'manage' && (
                <TextLink href="/how-it-works" className="mt-auto inline-flex min-h-11 items-center text-[15px]">
                  {t('manage.link')}
                </TextLink>
              )}
            </section>
          ))}
        </div>

        <Booking />

        <ClosingCta title={t('closing')} />
      </PageBody>
    </ClientTexts>
  );
}
