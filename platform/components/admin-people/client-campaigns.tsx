import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { CampaignListItem } from '@/lib/campaigns/types';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { LocalText } from '@/components/campaigns/long-text';
import { CampaignStatusChip } from '@/components/campaigns/status-chips';
import { DemoChip } from '@/components/ui/chips';
import { DataTable } from '@/components/ui/data-table';
import { rowLink } from './client-table';

/** One client's campaigns, for the agency. */
export async function ClientCampaigns({ rows, empty, locale }: { rows: CampaignListItem[]; empty: ReactNode; locale: Locale }) {
  const t = await getTranslations('adminClients.campaigns');
  return (
    <DataTable
      caption={t('caption')}
      rows={rows}
      rowKey={(row) => row.id}
      empty={empty}
      columns={[
        {
          key: 'campaign',
          header: t('campaign'),
          cell: (row) => (
            <span className="flex min-w-0 flex-col items-start gap-1">
              <Link href={`/admin/campaigns/${row.id}`} className={rowLink}>
                <LocalText ar={row.title_ar} en={row.title_en} locale={locale} />
              </Link>
              <span className="flex flex-wrap items-center gap-2">
                <span dir="ltr" className="num text-label text-muted">
                  {row.code}
                </span>
                {row.is_demo ? <DemoChip /> : null}
              </span>
            </span>
          ),
        },
        { key: 'status', header: t('status'), cell: (row) => <CampaignStatusChip status={row.status} /> },
        {
          key: 'days',
          header: t('days'),
          cell: (row) =>
            row.starts_at !== null && row.ends_at !== null ? (
              t.rich('period', { start: formatDate(row.starts_at, locale), end: formatDate(row.ends_at, locale), day: (chunks) => <span className="whitespace-nowrap">{chunks}</span> })
            ) : (
              <span className="text-muted">{t('noDays')}</span>
            ),
        },
      ]}
    />
  );
}
