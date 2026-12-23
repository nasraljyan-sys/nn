import { getTranslations } from 'next-intl/server';
import type { ClipCounts } from '@/lib/clips/types';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import type { Performance } from '@/lib/results/narrow';
import { Amount } from '@/components/campaigns/amount';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { ClipLink } from '@/components/clips/clip-link';
import { Handle } from '@/components/clips/handle';
import { BudgetBar } from '@/components/ui/budget-bar';
import { Card } from '@/components/ui/card';
import { ClipViews, TotalViews } from './figures';
import { ViewsChart } from './views-chart';

/** Cost per thousand and the accepted clips: the two figures beside the views. */
export async function PerformanceFacts({ performance, counts, locale }: { performance: Performance; counts: ClipCounts | null; locale: Locale }) {
  const t = await getTranslations('results.performance');
  return (
    <DefinitionList
      columns={2}
      items={[
        {
          label: t('cost'),
          value: performance.cost_per_1000 === null ? <span className="text-muted">{t('noCost')}</span> : <Amount halalas={performance.cost_per_1000} simulated={performance.is_simulated} locale={locale} />,
        },
        ...(counts === null ? [] : [{ label: t('accepted'), value: t('acceptedOf', { approved: formatCount(counts.approved), total: formatCount(counts.total) }) }]),
      ]}
    />
  );
}

/** Spent, reserved and left. What is left is the ledger's figure: after settlement nothing is. */
export async function PerformanceBudget({ performance, tone }: { performance: Performance; tone?: 'on-stage' | 'on-surface' }) {
  const t = await getTranslations('common');
  const { spent, reserved, budget, remaining } = performance;
  return (
    <BudgetBar
      spent={spent}
      reserved={reserved}
      total={budget}
      remaining={remaining}
      tone={tone}
      currency={t('currency')}
      labels={{ spent: t('budget.spent'), reserved: t('budget.reserved'), remaining: t('budget.remaining') }}
    />
  );
}

/** The most viewed clips as columns, then where each one is; and the views of each platform. */
export async function PerformanceDetails({ performance, locale }: { performance: Performance; locale: Locale }) {
  const t = await getTranslations('results.performance');
  const tp = await getTranslations('platforms');
  const { platforms, top } = performance;
  const read = platforms.filter(({ figure }) => figure.clips > 0);
  if (top.length === 0) return <p className="text-body text-muted">{t('none')}</p>;
  return (
    <>
      <ViewsChart title={t('top')} clips={top.map((clip) => ({ platform: clip.platform, figure: clip.figure, name: clip.handle }))} locale={locale} />
      <div className="flex flex-col gap-2 border-t border-line-soft pt-4">
        <h3 className="text-body font-bold">{t('topList')}</h3>
        <ol className="flex min-w-0 flex-col">
          {top.map((clip) => (
            <li key={clip.clip_id} className="grid min-w-0 items-center gap-x-6 gap-y-2 border-b border-line-soft py-3 last:border-0 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
              <div className="text-small flex min-w-0 flex-wrap items-center gap-x-3">
                <Handle handle={clip.handle} />
                <ClipLink url={clip.url} platform={clip.platform} />
              </div>
              <ClipViews figure={clip.figure} locale={locale} />
            </li>
          ))}
        </ol>
      </div>
      {read.length > 1 ? (
        <div className="flex flex-col gap-3 border-t border-line-soft pt-4">
          <h3 className="text-body font-bold">{t('byPlatform')}</h3>
          <DefinitionList columns={2} items={read.map(({ platform, figure }) => ({ label: tp(platform), value: <TotalViews total={figure} locale={locale} /> }))} />
        </div>
      ) : null}
    </>
  );
}

/** On the client's page of one campaign. */
export async function PerformanceCard({ performance, counts, locale }: { performance: Performance; counts: ClipCounts | null; locale: Locale }) {
  const t = await getTranslations('results.performance');
  return (
    <Card title={t('title')} lead={t('lead')}>
      <TotalViews total={performance.views} locale={locale} size="lg" />
      <PerformanceFacts performance={performance} counts={counts} locale={locale} />
      <div className="flex flex-col gap-3 border-t border-line-soft pt-4">
        <p className="text-body">
          {t('spentLabel')}: <Amount halalas={performance.spent} simulated={performance.is_simulated} locale={locale} /> {t('of')} <Amount halalas={performance.budget} locale={locale} />
        </p>
        <PerformanceBudget performance={performance} />
      </div>
      <div className="flex flex-col gap-4 border-t border-line-soft pt-4">
        <PerformanceDetails performance={performance} locale={locale} />
      </div>
    </Card>
  );
}
