import { getTranslations } from 'next-intl/server';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { demoWeekClips } from '@/lib/demo';
import { siteMetadata } from '@/lib/site-metadata';
import { DemoChip } from '@/components/ui/chips';
import { ClipColumns } from '@/components/ui/clip-columns';
import { Icon } from '@/components/ui/icon';
import { Stage } from '@/components/ui/stage';
import { CardGrid, ClosingCta, InfoCard, PageBody, PageIntro, Section } from '@/components/site/site-shell';

export const generateMetadata = siteMetadata('clippers');

export default async function ClippersPage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('site.clippers');
  const tHome = await getTranslations('site.home');
  const tc = await getTranslations('common');

  return (
    <PageBody>
      <div className="flex flex-col gap-8">
        <PageIntro title={t('title')} lead={t('lead')} />
        <Stage eyebrow={<DemoChip />}>
          <ClipColumns
            tone="on-stage"
            title={t('stageTitle')}
            unit={t('stageUnit')}
            legend={{ approved: tc('chart.approved'), review: tc('chart.review') }}
            tableHeaders={{ item: tc('chart.item'), value: tHome('stage.tableValue') }}
            reviewLabel={tc('chart.review')}
            columns={demoWeekClips.map((value, index) => ({
              label: tc('chart.clip', { n: index + 1 }),
              value,
              display: String(value),
              state: index === 4 ? 'review' : 'approved',
            }))}
          />
        </Stage>
      </div>

      <Section title={t('getTitle')}>
        <CardGrid>
          {([1, 2, 3] as const).map((n) => (
            <InfoCard key={n} title={tHome(`take.c${n}.t`)} body={tHome(`take.c${n}.d`)} />
          ))}
        </CardGrid>
      </Section>

      <Section title={t('join.title')}>
        <ol className="grid gap-4 md:grid-cols-2 desk:grid-cols-4">
          {([1, 2, 3, 4] as const).map((n) => (
            <InfoCard key={n} step={n} title={t(`join.j${n}.t`)} body={t(`join.j${n}.d`)} />
          ))}
        </ol>
      </Section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="flex flex-col gap-4 rounded-card bg-surface p-[clamp(16px,3vw,28px)] shadow-card">
          <h2 className="t-h2">{t('rules.title')}</h2>
          <ul className="flex flex-col gap-3">
            {(['r1', 'r2', 'r3', 'r4'] as const).map((key) => (
              <li key={key} className="text-body flex items-start gap-3 text-muted">
                <span className="mt-1 text-blue-700">
                  <Icon name="check" />
                </span>
                {t(`rules.${key}`)}
              </li>
            ))}
          </ul>
        </section>
        <section className="flex flex-col gap-3 rounded-card bg-surface p-[clamp(16px,3vw,28px)] shadow-card">
          <h2 className="t-h2">{t('pay.title')}</h2>
          <p className="text-body text-muted">{t('pay.body')}</p>
        </section>
      </div>

      <ClosingCta title={t('closing')} primary="clipper" />
    </PageBody>
  );
}
