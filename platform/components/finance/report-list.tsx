import { getTranslations } from 'next-intl/server';
import type { ListedReport } from '@/lib/finance/narrow';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { CampaignStatusChip } from '@/components/campaigns/status-chips';
import { Card } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';

/** The campaigns that have a report, for either side. The agency also reads whose each one is. */
export async function ReportList({ reports, base, showClient = false, locale }: { reports: ListedReport[]; base: '/admin/reports' | '/brand/reports'; showClient?: boolean; locale: Locale }) {
  const t = await getTranslations('reports');
  if (reports.length === 0) return <EmptyState icon="columns" title={t('empty')} body={t('emptyBody')} />;
  return (
    <Card title={t('list')}>
      <DataTable
        caption={t('list')}
        rows={reports}
        rowKey={(report) => report.campaign_id}
        tableFrom="desk"
        columns={[
          {
            key: 'campaign',
            header: t('columns.campaign'),
            cell: (report) => (
              <span className="flex min-w-0 flex-col gap-0.5">
                <Link href={`${base}/${report.campaign_id}`} className="inline-flex min-h-6 items-center font-semibold text-blue-700 max-md:min-h-11 underline-offset-4 hover:underline">
                  <LocalText ar={report.title_ar} en={report.title_en} locale={locale} />
                </Link>
                {showClient ? (
                  <span className="text-label text-muted">
                    <LocalText ar={report.client_ar} en={report.client_en} locale={locale} />
                  </span>
                ) : null}
              </span>
            ),
          },
          { key: 'status', header: t('columns.status'), cell: (report) => <CampaignStatusChip status={report.status} /> },
          { key: 'views', header: t('columns.views'), numeric: true, cell: (report) => <span className="num">{formatCount(report.figure.views)}</span> },
          { key: 'spent', header: t('columns.spent'), numeric: true, cell: (report) => <Amount halalas={report.spent} simulated={report.is_simulated} locale={locale} /> },
          { key: 'budget', header: t('columns.budget'), numeric: true, cell: (report) => <Amount halalas={report.budget} locale={locale} /> },
          {
            key: 'end',
            header: t('columns.end'),
            cell: (report) => (report.settled_at !== null ? t('settledCell', { date: formatDate(report.settled_at, locale) }) : report.ends_at !== null ? formatDate(report.ends_at, locale) : '—'),
          },
        ]}
      />
      <p className="text-label text-muted">{t('source')}</p>
    </Card>
  );
}
