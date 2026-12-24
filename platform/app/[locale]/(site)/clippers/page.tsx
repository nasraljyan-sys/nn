import { getTranslations } from 'next-intl/server';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { demoWeekClips } from '@/lib/demo';
import { siteMetadata } from '@/lib/site-metadata';
import { PhoneShot } from '@/components/home/about-phone';
import { DemoChip } from '@/components/ui/chips';
import { ClipColumns } from '@/components/ui/clip-columns';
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
  await pageStart(props);
  const t = await getTranslations('site.clippers');
  const tTake = await getTranslations('site.take');
  const tNav = await getTranslations('site.nav');
  const tc = await getTranslations('common');

  return (
    <ClientTexts area="home">
      <PageBody>
        <PageIntro
          badge={t('badge')}
          title={t('title')}
          lead={t('lead')}
          side={
            <BluePanel>
              <span className="self-end text-blue-on">
                <DemoChip />
              </span>
              <ClipColumns
                tone="on-stage"
                title={t('stageTitle')}
                unit={t('stageUnit')}
                legend={{ approved: tc('chart.approved'), review: tc('chart.review') }}
                tableHeaders={{ item: tc('chart.item'), value: t('tableValue') }}
                reviewLabel={tc('chart.review')}
                columns={demoWeekClips.map((value, index) => ({
                  label: tc('chart.clip', { n: index + 1 }),
                  value,
                  display: String(value),
                  state: index === 4 ? 'review' : 'approved',
                }))}
              />
            </BluePanel>
          }
        >
          <Actions>
            <TileLink href="/join/clipper">{tNav('joinClipper')}</TileLink>
            <TileLink href="/faq" v="outline">
              {t('seeFaq')}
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

        <section className="grid items-end gap-8 overflow-hidden rounded-stage bg-ink px-[clamp(20px,5vw,72px)] text-surface md:grid-cols-[minmax(0,1fr)_auto] md:gap-14">
          <div className="flex flex-col items-start gap-4 pt-[clamp(32px,5vw,72px)] md:self-center md:pb-[clamp(32px,5vw,72px)]">
            <h2 className="h-sec max-w-[16ch]">{t('pay.title')}</h2>
            <p className="max-w-[52ch] text-[15px] leading-[1.8] text-pretty text-blue-on md:text-[17px]">{t('pay.body')}</p>
            <TextLink href="/faq#clipper" className="inline-flex min-h-11 items-center text-[15px] text-surface!">
              {t('pay.link')}
            </TextLink>
          </div>
          <div className="flex h-[360px] flex-col gap-3 pt-[clamp(8px,4vw,56px)] md:h-[460px]">
            <span className="self-center text-blue-on">
              <DemoChip />
            </span>
            <PhoneShot screen="wallet" alt={t('pay.alt')} className="mx-auto w-[280px] md:w-[300px]" />
          </div>
        </section>

        <ClosingCta title={t('closing')} primary="clipper" />
      </PageBody>
    </ClientTexts>
  );
}
