import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { demoCampaign } from '@/lib/demo';
import { formatAmount, formatCount } from '@/lib/money';
import { siteMetadata } from '@/lib/site-metadata';
import { BudgetBar } from '@/components/ui/budget-bar';
import { buttonClass } from '@/components/ui/button';
import { DemoChip } from '@/components/ui/chips';
import { ClipColumns } from '@/components/ui/clip-columns';
import { ClipThumb } from '@/components/ui/clip-thumb';
import { SourcedNumber } from '@/components/ui/sourced-number';
import { Stage } from '@/components/ui/stage';
import { StatusChip } from '@/components/ui/status-chip';
import { Tabs } from '@/components/ui/tabs';
import { CardGrid, ClosingCta, FaqList, InfoCard, Section } from '@/components/site/site-shell';

export const generateMetadata = siteMetadata('home');

export default async function HomePage(props: PageProps) {
  await pageStart(props);
  const t = await getTranslations('site');
  const tc = await getTranslations('common');
  const ts = await getTranslations('status');
  const d = demoCampaign;

  const cards = (side: 'b' | 'c') => (
    <CardGrid>
      {([1, 2, 3] as const).map((n) => (
        <InfoCard key={n} title={t(`home.take.${side}${n}.t`)} body={t(`home.take.${side}${n}.d`)} />
      ))}
    </CardGrid>
  );

  return (
    <>
      <div className="flex flex-col gap-8">
        <div className="flex max-w-[860px] flex-col items-start gap-5">
          <StatusChip tone="info">{t('home.chip')}</StatusChip>
          <h1 className="t-display">
            {t('home.title1')} <span className="text-blue-700">{t('home.title2')}</span>
          </h1>
          <p className="text-body max-w-[62ch] text-muted md:text-[18px]">{t('home.lead')}</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/join/advertiser" className={buttonClass('primary')}>
              {t('nav.requestCampaign')}
            </Link>
            <Link href="/join/clipper" className={buttonClass('secondary')}>
              {t('nav.joinClipper')}
            </Link>
          </div>
        </div>

        <Stage
          aside={
            <div className="flex flex-col gap-4 rounded-card bg-surface p-[clamp(16px,3vw,24px)] text-ink">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-body font-bold">{t('home.demo.campaign')}</h2>
                <DemoChip />
              </div>
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="num t-stat-xl text-[clamp(34px,5vw,48px)]">{formatCount(d.approvedViews)}</span>
                <span className="text-small text-muted">{t('home.demo.views')}</span>
              </p>
              <dl className="text-small grid grid-cols-2 gap-4 border-t border-line-soft pt-4">
                <div className="flex flex-col gap-0.5">
                  <dt className="text-label text-muted">{t('home.demo.accepted')}</dt>
                  <dd className="flex items-baseline gap-1.5">
                    <span className="num t-stat">{d.acceptedClips}</span>
                    <span className="text-muted">{tc('of')}</span>
                    <span className="num font-bold">{d.submittedClips}</span>
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5">
                  <dt className="text-label text-muted">{t('home.demo.clippers')}</dt>
                  <dd className="num t-stat">{d.clippers}</dd>
                </div>
              </dl>
              <div className="flex flex-col gap-2 border-t border-line-soft pt-4">
                <p className="text-small flex flex-wrap items-baseline gap-x-1.5">
                  <span className="text-muted">{t('home.demo.spent')}</span>
                  <span className="num font-bold">{formatAmount(d.spent)}</span>
                  <span className="text-muted">{tc('of')}</span>
                  <span className="num font-bold">{formatAmount(d.budget)}</span>
                  <span className="text-muted">{tc('currency')}</span>
                </p>
                <BudgetBar
                  spent={d.spent}
                  reserved={d.reserved}
                  total={d.budget}
                  currency={tc('currency')}
                  labels={{ spent: tc('budget.spent'), reserved: tc('budget.reserved'), remaining: tc('budget.remaining') }}
                />
              </div>
            </div>
          }
        >
          <ClipColumns
            tone="on-stage"
            title={t('home.stage.title')}
            unit={t('home.stage.unit')}
            legend={{ approved: tc('chart.approved'), review: tc('chart.review') }}
            tableHeaders={{ item: tc('chart.item'), value: t('home.stage.tableValue') }}
            reviewLabel={tc('chart.review')}
            columns={d.topClips.map((value, index) => ({
              label: tc('chart.clip', { n: index + 1 }),
              value,
              display: String(value),
              state: index >= d.underReviewFrom ? 'review' : 'approved',
            }))}
          />
        </Stage>
      </div>

      <Section title={t('home.take.title')}>
        <Tabs
          variant="toggle"
          label={t('home.take.toggle')}
          items={[
            { id: 'brand', label: t('home.take.brand'), content: cards('b') },
            { id: 'clipper', label: t('home.take.clipper'), content: cards('c') },
          ]}
        />
      </Section>

      <Section
        title={t('home.steps.title')}
        action={
          <Link href="/how-it-works" className={buttonClass('text')}>
            {t('home.steps.more')}
          </Link>
        }
      >
        <ol className="grid gap-4 md:grid-cols-2 desk:grid-cols-4">
          {([1, 2, 3, 4] as const).map((n) => (
            <InfoCard key={n} step={n} title={t(`home.steps.s${n}.t`)} body={t(`home.steps.s${n}.d`)} />
          ))}
        </ol>
      </Section>

      <Section title={t('home.source.title')} lead={t('home.source.lead')}>
        <div className="flex flex-col gap-3 rounded-card bg-surface p-[clamp(16px,3vw,24px)] shadow-card">
          <ul aria-label={t('home.source.listLabel')} className="flex flex-col">
            {(
              [
                { name: t('home.source.r1'), value: 61_200, source: 'platform', when: t('home.source.r1when'), tone: 'ok', status: ts('approved') },
                { name: t('home.source.r2'), value: 16_000, source: 'manual', when: t('home.source.r2when'), tone: 'wait', status: ts('review') },
              ] as const
            ).map((row) => (
              <li key={row.name} className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line-soft py-3 last:border-0">
                <ClipThumb label={row.name} />
                <span className="text-body min-w-[10rem] flex-1 font-semibold">{row.name}</span>
                <SourcedNumber value={formatCount(row.value)} source={row.source} sourceLabel={tc(`source.${row.source}`)} readAt={row.when} />
                <StatusChip tone={row.tone}>{row.status}</StatusChip>
              </li>
            ))}
          </ul>
          <p className="text-label text-muted">{t('home.source.note')}</p>
        </div>
      </Section>

      <Section
        title={t('home.faq.title')}
        action={
          <Link href="/faq" className={buttonClass('text')}>
            {t('home.faq.all')}
          </Link>
        }
      >
        <FaqList items={(['b1', 'b2', 'b3', 'c1'] as const).map((key) => ({ q: t(`faq.items.${key}.q`), a: t(`faq.items.${key}.a`) }))} />
      </Section>

      <ClosingCta title={t('home.closing')} />
    </>
  );
}
