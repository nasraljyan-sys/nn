import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { upkeep } from '@/lib/campaigns/upkeep';
import { isDay, todayInRiyadh } from '@/lib/dates';
import { financeSummary, reportsList } from '@/lib/finance/data';
import { formatDate } from '@/lib/format';
import { panelMetadata } from '@/lib/panel/metadata';
import { spanOf } from '@/lib/validation/finance';
import { Amount } from '@/components/campaigns/amount';
import { ReportList } from '@/components/finance/report-list';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { surfaceClass } from '@/components/ui/card';
import { SimulatedChip } from '@/components/ui/chips';
import { Field } from '@/components/ui/field';

export const generateMetadata = panelMetadata({ panel: 'admin', section: 'reports' }, ({ t }) => t('reports.title'));

const lines = ['received', 'fees', 'vat', 'rewards', 'reversed', 'paid', 'refunded'] as const;

/** For finance and the owner, what moved in a period, from the ledger alone; and every campaign's report. */
export default async function AdminReportsPage(props: PageProps) {
  const { locale, query } = await pageStart(props);
  const context = await requireAgency('/admin/reports', ['finance', 'campaign_manager']);
  await upkeep();
  const money = context.agency_roles.some((role) => role === 'finance' || role === 'agency_owner');
  const today = todayInRiyadh();
  const [askedFrom, askedTo] = [query('from'), query('to')];
  const asked = askedFrom !== null || askedTo !== null;
  const wrong = asked && spanOf(askedFrom, askedTo) === null;
  const from = !wrong && isDay(askedFrom) ? askedFrom : `${today.slice(0, 8)}01`;
  const to = !wrong && isDay(askedTo) ? askedTo : today;
  const span = spanOf(from, to);
  const [reports, summary] = await Promise.all([reportsList(), money && span ? financeSummary(span.from, span.to) : null]);
  const t = await getTranslations('reports');
  const td = await getTranslations('campaignParts.day');
  return (
    <PanelShell context={context} panel="admin" current="reports">
      <PageHeader title={t('title')} lead={t('stageLead')} />
      {summary ? (
        <section aria-labelledby="period" className={`${surfaceClass} flex flex-col`}>
          <div className="flex min-w-0 flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-line-soft p-4 md:px-5">
            <div className="min-w-0">
              <h2 id="period" className="t-h4 flex flex-wrap items-center gap-2">
                {t('summary.title')}
                {summary.is_simulated ? <SimulatedChip /> : null}
              </h2>
              <p className="text-label text-muted">
                {t('summary.lead', { from: formatDate(from, locale), to: formatDate(to, locale) })} · {td('riyadh')}
              </p>
            </div>
            <form method="get" className="grid min-w-0 grid-cols-2 items-end gap-3 max-md:w-full md:flex">
              <Field type="date" name="from" label={t('summary.from')} defaultValue={from} required className="min-w-0" />
              <Field type="date" name="to" label={t('summary.to')} defaultValue={to} required className="min-w-0" />
              <Button type="submit" variant="secondary" className="col-span-2">
                {t('summary.show')}
              </Button>
            </form>
          </div>
          {wrong ? (
            <div className="p-4 pb-0 md:px-5">
              <Alert tone="no">{t('summary.wrong')}</Alert>
            </div>
          ) : null}
          <dl className="grid min-w-0 grid-cols-2 gap-px overflow-hidden rounded-b-card bg-line-soft md:grid-cols-4">
            {lines.map((line, index) => (
              <div key={line} className={`flex min-w-0 flex-col gap-0.5 bg-surface p-4 md:px-5 ${index === 0 ? 'max-md:col-span-2 md:row-span-2' : ''}`}>
                <dt className="text-label font-medium text-muted">{t(`summary.${line}`)}</dt>
                <dd className={index === 0 ? '' : 'text-[17px] leading-snug font-bold'}>
                  <Amount halalas={summary[line]} size={index === 0 ? 'stat' : 'inherit'} locale={locale} />
                </dd>
                <dd className="text-micro text-muted">{t(`summary.notes.${line}`)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
      <ReportList reports={reports} base="/admin/reports" showClient locale={locale} />
    </PanelShell>
  );
}
