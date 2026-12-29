import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { requireAgency } from '@/lib/auth/guards';
import { pageStart, type PageProps } from '@/lib/auth/page';
import { campaignReport } from '@/lib/finance/data';
import { namedIn, panelMetadata } from '@/lib/panel/metadata';
import { isUuid } from '@/lib/validation/campaigns';
import { BackLink } from '@/components/campaigns/back-link';
import { LocalText } from '@/components/campaigns/long-text';
import { CampaignStatusChip } from '@/components/campaigns/status-chips';
import { PrintButton } from '@/components/finance/print-button';
import { ReportView } from '@/components/finance/report-view';
import { PageHeader, PanelShell } from '@/components/panel/panel-shell';

export const generateMetadata = panelMetadata<{ id: string }>({ panel: 'admin', section: 'reports' }, async ({ t, locale, params }) => {
  const report = isUuid(params.id) ? await campaignReport(params.id) : null;
  const name = report && namedIn(locale, { ar: report.title_ar, en: report.title_en });
  return name === null ? null : t('reports.titleOf', { name });
});

/** One campaign's report, printable from the browser. */
export default async function ReportPage(props: PageProps<{ id: string }>) {
  const { locale, params } = await pageStart(props);
  const context = await requireAgency(`/admin/reports/${params.id}`, ['finance', 'campaign_manager']);
  const report = isUuid(params.id) ? await campaignReport(params.id) : null;
  if (!report) notFound();
  const t = await getTranslations('reports');
  return (
    <PanelShell context={context} panel="admin" current="reports">
      <PageHeader
        title={<LocalText ar={report.title_ar} en={report.title_en} locale={locale} />}
        chip={<CampaignStatusChip status={report.status} />}
        lead={
          <>
            <LocalText ar={report.client_ar} en={report.client_en} locale={locale} /> ·{' '}
            <bdi dir="ltr" className="num">
              {report.code}
            </bdi>
          </>
        }
        action={
          <div className="flex flex-wrap gap-2 print:hidden">
            <BackLink href="/admin/reports" label={t('back')} />
            <PrintButton label={t('print')} />
          </div>
        }
      />
      <ReportView report={report} locale={locale} />
    </PanelShell>
  );
}
