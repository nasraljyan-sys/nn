import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { CampaignListItem } from '@/lib/campaigns/types';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { Period } from '@/components/campaigns/period';
import { CampaignStatusChip } from '@/components/campaigns/status-chips';
import { DemoChip } from '@/components/ui/chips';
import { DataTable } from '@/components/ui/data-table';
import { StatusChip } from '@/components/ui/status-chip';

/** Every client's campaigns, for the agency. */
export async function CampaignTable({ rows, empty, locale }: { rows: CampaignListItem[]; empty: ReactNode; locale: Locale }) {
  const t = await getTranslations('adminCampaigns.list');
  const cell = 'flex min-w-0 flex-col items-end gap-1 desk:items-start';
  /** The budget as it stands: what the client asked for, until the agency sets its own figure, fixed at approval. */
  const budget = (row: CampaignListItem) => {
    if (row.rewards_budget === null) return { halalas: row.requested_budget, label: t('budgetRequested') };
    return { halalas: row.rewards_budget, label: t(row.status === 'draft' || row.status === 'in_review' ? 'budgetProposed' : 'budgetAgreed') };
  };
  return (
    <DataTable
      caption={t('caption')}
      rows={rows}
      rowKey={(row) => row.id}
      tableFrom="desk"
      empty={empty}
      columns={[
        {
          key: 'campaign',
          header: t('campaign'),
          cell: (row) => (
            <span className="flex min-w-0 flex-col items-start gap-1">
              <Link href={`/admin/campaigns/${row.id}`} className="inline-flex min-h-11 items-center font-semibold text-blue-700 underline-offset-4 [overflow-wrap:anywhere] hover:underline desk:min-h-0 desk:py-1">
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
        {
          key: 'client',
          header: t('client'),
          cell: (row) => (
            <span className="block desk:min-w-40 [overflow-wrap:anywhere]">
              <LocalText ar={row.client_name_ar} en={row.client_name_en} locale={locale} />
            </span>
          ),
        },
        {
          key: 'status',
          header: t('status'),
          cell: (row) => (
            <span className={cell}>
              <CampaignStatusChip status={row.status} />
              {row.pause_requested_at !== null ? <StatusChip tone="wait">{t('pauseRequested')}</StatusChip> : null}
            </span>
          ),
        },
        {
          key: 'budget',
          header: t('budget'),
          cell: (row) => {
            const { halalas, label } = budget(row);
            return (
              <span className={cell}>
                <Amount halalas={halalas} locale={locale} />
                {halalas === null ? null : <span className="text-label text-muted">{label}</span>}
              </span>
            );
          },
        },
        {
          key: 'days',
          header: t('days'),
          cell: (row) =>
            row.starts_at !== null && row.ends_at !== null ? (
              <Period start={row.starts_at} end={row.ends_at} locale={locale} />
            ) : (
              <span className="text-muted">{t('noDays')}</span>
            ),
        },
        { key: 'changed', header: t('changed'), cell: (row) => <span className="whitespace-nowrap">{formatDate(row.updated_at, locale)}</span> },
      ]}
    />
  );
}
