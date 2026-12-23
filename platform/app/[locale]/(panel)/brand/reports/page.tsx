import { getTranslations } from 'next-intl/server';
import { requireBrand } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { reportsList } from '@/lib/finance/data';
import { formatCount } from '@/lib/money';
import { panelMetadata } from '@/lib/panel/metadata';
import { LocalText } from '@/components/campaigns/long-text';
import { ReportList } from '@/components/finance/report-list';
import { PageHeader, PanelShell, Stage } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata({ panel: 'brand', section: 'reports' }, ({ t }) => t('reports.title'));

/** The client's campaigns, each with its report. */
export default async function BrandReportsPage(props: PageProps) {
  const { locale } = await pageStart(props);
  const { context, brand } = await requireBrand('/brand/reports');
  const reports = await reportsList(brand.org_id);
  const t = await getTranslations('reports');
  return (
    <PanelShell context={context} panel="brand" current="reports">
      <PageHeader eyebrow={<LocalText ar={brand.name_ar} en={brand.name_en} locale={locale} />} title={t('title')} lead={t('brandLead')} />
      <Stage compact titleAs="h2" title={t('stage', { count: reports.length, shown: formatCount(reports.length) })}>
        <p className="text-body max-w-[65ch] text-blue-on">{t('stageLead')}</p>
      </Stage>
      <ReportList reports={reports} base="/brand/reports" locale={locale} />
    </PanelShell>
  );
}
