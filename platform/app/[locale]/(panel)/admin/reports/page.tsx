import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { upkeep } from '@/lib/campaigns/upkeep';
import { isDay, todayInRiyadh } from '@/lib/dates';
import { financeSummary, reportsList } from '@/lib/finance/data';
import { formatDate } from '@/lib/format';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { spanOf } from '@/lib/validation/finance';
import { Amount } from '@/components/campaigns/amount';
import { DayField } from '@/components/campaigns/day-field';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { ReportList } from '@/components/finance/report-list';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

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
  const tp = await getTranslations('panel');
  return (
    <PanelShell context={context} panel="admin" current="reports">
      <PageHeader eyebrow={tp('admin.eyebrow')} title={t('title')} lead={t('adminLead')} />
      <Stage compact titleAs="h2" title={t('stage', { count: reports.length, shown: formatCount(reports.length) })}>
        <p className="text-body max-w-[65ch] text-blue-on">{t('stageLead')}</p>
      </Stage>
      {summary ? (
        <Card title={t('summary.title')} lead={t('summary.lead', { from: formatDate(from, locale), to: formatDate(to, locale) })}>
          <form method="get" className="flex min-w-0 flex-col gap-4">
            {wrong ? <Alert tone="no">{t('summary.wrong')}</Alert> : null}
            <div className="grid gap-4 md:grid-cols-2">
              <DayField name="from" label={t('summary.from')} defaultValue={from} required />
              <DayField name="to" label={t('summary.to')} defaultValue={to} required />
            </div>
            <div>
              <Button type="submit" variant="secondary">
                {t('summary.show')}
              </Button>
            </div>
          </form>
          <DefinitionList
            columns={2}
            items={lines.map((line) => ({ label: t(`summary.${line}`), value: <Amount halalas={summary[line]} simulated={summary.is_simulated} locale={locale} />, note: t(`summary.notes.${line}`) }))}
          />
        </Card>
      ) : null}
      <ReportList reports={reports} base="/admin/reports" showClient locale={locale} />
    </PanelShell>
  );
}
