import { getTranslations } from 'next-intl/server';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { campaignReport, reportsList } from '@/lib/finance/data';
import { panelMetadata } from '@/lib/panel/metadata';
import { leadingFirst, ReportDesk } from '@/components/finance/report-desk';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'brand', section: 'reports' }, ({ t }) => t('reports.title'));

/** The client's reports: the one that matters most now is open, the others are beside it. */
export default async function BrandReportsPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand/reports');
  const reports = await reportsList(brand.org_id);
  const first = leadingFirst(reports)[0];
  const report = first ? await campaignReport(first.campaign_id) : null;
  const t = await getTranslations('reports');
  return (
    <PanelShell context={context} panel="brand" current="reports">
      <div className="print:hidden">
        <PageHeader title={t('title')} lead={t('stageLead')} />
      </div>
      {report ? <ReportDesk report={report} reports={reports} locale={locale} /> : <EmptyState icon="columns" title={t('empty')} body={t('emptyBody')} />}
    </PanelShell>
  );
}
