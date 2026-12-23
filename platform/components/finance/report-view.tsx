import { getTranslations } from 'next-intl/server';
import type { Report } from '@/lib/finance/narrow';
import { formatDate, formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { formatAmount, formatCount } from '@/lib/money';
import { Amount } from '@/components/campaigns/amount';
import { DefinitionList, type Definition } from '@/components/campaigns/definition-list';
import { ClipLink } from '@/components/clips/clip-link';
import { Handle } from '@/components/clips/handle';
import { ClipViews, TotalViews } from '@/components/results/figures';
import { Alert } from '@/components/ui/alert';
import { BudgetBar } from '@/components/ui/budget-bar';
import { Card } from '@/components/ui/card';
import { SimulatedChip } from '@/components/ui/chips';
import { Stage } from '@/components/ui/stage';

/**
 * A campaign's report, the same for the client and the agency: figures from approved readings
 * and from the ledger. Final once the campaign is settled; until then it says it may change.
 */
export async function ReportView({ report, locale }: { report: Report; locale: Locale }) {
  const t = await getTranslations('reports');
  const tc = await getTranslations('common');
  const tp = await getTranslations('platforms');
  const { money, billing, clips, pricing, ledger, is_simulated: simulated } = report;
  const amount = (halalas: number) => <Amount halalas={halalas} simulated={simulated} locale={locale} />;
  const final = report.settled_at !== null;
  const read = report.platforms.filter(({ figure }) => figure.clips > 0);
  const terms: Definition[] = [
    { label: t('period'), value: report.starts_at !== null && report.ends_at !== null ? t('periodOf', { from: formatDate(report.starts_at, locale), to: formatDate(report.ends_at, locale) }) : '—' },
  ];
  if (pricing.rate_per_1000 !== null && pricing.model !== 'fixed') terms.push({ label: t('rate'), value: amount(pricing.rate_per_1000) });
  if (pricing.fixed_reward !== null && pricing.model !== 'cpm') terms.push({ label: t('fixed'), value: amount(pricing.fixed_reward) });

  return (
    <>
      <Stage compact titleAs="h2" title={t(final ? 'final' : 'running')}>
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="num t-stat-xl">{formatCount(report.views.views)}</span>
          <span className="text-body text-blue-on">{t('views')}</span>
        </p>
        <p className="text-body max-w-[65ch] text-blue-on">
          {final ? t('settledOn', { date: formatDate(report.settled_at ?? '', locale) }) : t('runningNote')} {t('madeAt', { when: formatDateTime(report.made_at, locale) })}
        </p>
      </Stage>
      <Card title={t('results')}>
        <DefinitionList
          columns={2}
          items={[
            { label: t('approvedViews'), value: <TotalViews total={report.views} locale={locale} />, wide: true },
            { label: t('cost'), value: report.cost_per_1000 === null ? <span className="text-muted">{t('noCost')}</span> : amount(report.cost_per_1000) },
            { label: t('clips.approved'), value: <span className="num">{formatCount(clips.approved)}</span>, note: t('clips.of', { submitted: formatCount(clips.submitted), rejected: formatCount(clips.rejected), reversed: formatCount(clips.reversed) }) },
            { label: t('clips.clippers'), value: <span className="num">{formatCount(clips.clippers)}</span> },
            ...terms,
          ]}
        />
        {read.length > 1 ? (
          <div className="flex flex-col gap-3 border-t border-line-soft pt-4">
            <h3 className="text-body font-bold">{t('byPlatform')}</h3>
            <DefinitionList columns={2} items={read.map(({ platform, figure }) => ({ label: tp(platform), value: <TotalViews total={figure} locale={locale} /> }))} />
          </div>
        ) : null}
      </Card>
      <Card title={t('money')} lead={simulated ? t('simulated') : undefined} action={simulated ? <SimulatedChip /> : undefined}>
        <BudgetBar
          spent={money.spent}
          reserved={money.reserved}
          total={money.budget}
          remaining={money.remaining}
          currency={tc('currency')}
          labels={{ spent: tc('budget.spent'), reserved: tc('budget.reserved'), remaining: tc('budget.remaining') }}
        />
        <DefinitionList
          columns={2}
          items={[
            { label: t('budget'), value: amount(money.budget) },
            { label: t('spent'), value: amount(money.spent) },
            ...(final ? [{ label: t('returned'), value: amount(money.returned), note: t('returnedNote') }] : []),
            ...(billing ? [{ label: t('fee'), value: amount(billing.fee) }, ...(billing.vat > 0 ? [{ label: t('vat'), value: amount(billing.vat) }] : []), { label: t('total'), value: amount(billing.total) }] : []),
          ]}
        />
        {ledger ? (
          ledger.matches ? (
            <Alert tone="ok">{t('matches', { spent: formatAmount(ledger.spent) })}</Alert>
          ) : (
            <Alert tone="no">{t('differs', { spent: formatAmount(money.spent), ledger: formatAmount(ledger.spent) })}</Alert>
          )
        ) : null}
      </Card>
      <Card title={t('rows')} lead={t('rowsLead')}>
        {report.rows.length > 0 ? (
          <ul className="flex min-w-0 flex-col divide-y divide-line-soft">
            {report.rows.map((row) => (
              <li key={row.clip_id} className="grid min-w-0 gap-x-6 gap-y-2 py-4 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto]">
                <div className="text-small flex min-w-0 flex-col items-start">
                  <Handle handle={row.handle} />
                  <ClipLink url={row.url} platform={row.platform} />
                </div>
                <ClipViews figure={row.figure} locale={locale} />
                <div className="text-body">
                  <Amount halalas={row.reward} simulated={simulated} locale={locale} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body text-muted">{t('noRows')}</p>
        )}
        {clips.approved > report.rows.length ? <p className="text-small text-muted">{t('rowsCut', { shown: formatCount(report.rows.length), all: formatCount(clips.approved) })}</p> : null}
      </Card>
    </>
  );
}
