import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { campaignReport, reportsList } from '@/lib/finance/data';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { isUuid } from '@/lib/validation/campaigns';
import { ReportDesk } from '@/components/finance/report-desk';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata<{ id: string }>({ panel: 'brand', section: 'reports' }, async ({ t, locale, params }) => {
  const report = isUuid(params.id) ? await campaignReport(params.id) : null;
  const name = report && namedIn(locale, { ar: report.title_ar, en: report.title_en });
  return name === null ? null : t('reports.titleOf', { name });
});

/** One campaign's report, printable from the browser, with the client's others beside it. */
export default async function ReportPage(props: PageProps<{ id: string }>) {
  const { locale, params } = await pageStart(props);
  const { context, brand } = await requireBrand(`/brand/reports/${params.id}`);
  const report = isUuid(params.id) ? await campaignReport(params.id) : null;
  if (!report) notFound();
  const reports = await reportsList(brand.org_id);
  const t = await getTranslations('reports');
  return (
    <PanelShell context={context} panel="brand" current="reports">
      <div className="print:hidden">
        <PageHeader title={t('title')} lead={t('stageLead')} />
      </div>
      <ReportDesk report={report} reports={reports} locale={locale} />
    </PanelShell>
  );
}
