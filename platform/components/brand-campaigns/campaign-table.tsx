import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { CampaignListItem } from '@/lib/campaigns/types';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { PlatformMarks } from '@/components/campaigns/platform-marks';
import { CampaignStatusChip } from '@/components/campaigns/status-chips';
import { DemoChip } from '@/components/ui/chips';
import { DataTable } from '@/components/ui/data-table';
import { StatusChip } from '@/components/ui/status-chip';

/** One client's campaigns, for its own people. */
export async function CampaignTable({ rows, empty, locale }: { rows: CampaignListItem[]; empty: ReactNode; locale: Locale }) {
  const t = await getTranslations('brandCampaigns.list');
  const cell = 'flex min-w-0 flex-col items-end gap-1 desk:items-start';
  /** The budget as it stands: what was asked for, until the agency sets its own figure, fixed at approval. */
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
          header: t('columns.campaign'),
          cell: (row) => (
            <span className="flex min-w-0 flex-col items-start gap-1">
              <Link href={`/brand/campaigns/${row.id}`} className="inline-flex min-h-11 items-center font-semibold text-blue-700 underline-offset-4 [overflow-wrap:anywhere] hover:underline desk:min-h-0 desk:py-1">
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
          key: 'status',
          header: t('columns.status'),
          cell: (row) => (
            <span className={cell}>
              <CampaignStatusChip status={row.status} />
              {row.pause_requested_at !== null ? <StatusChip tone="wait">{t('pauseRequested')}</StatusChip> : null}
            </span>
          ),
        },
        { key: 'platforms', header: t('columns.platforms'), cell: (row) => <PlatformMarks platforms={row.platforms} /> },
        {
          key: 'budget',
          header: t('columns.budget'),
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
          header: t('columns.days'),
          cell: (row) =>
            row.starts_at !== null && row.ends_at !== null ? (
              // The line may break between the two days, never inside one.
              t.rich('period', {
                start: formatDate(row.starts_at, locale),
                end: formatDate(row.ends_at, locale),
                day: (chunks) => <span className="whitespace-nowrap">{chunks}</span>,
              })
            ) : (
              <span className="text-muted">{t('noDays')}</span>
            ),
        },
        { key: 'changed', header: t('columns.changed'), cell: (row) => <span className="whitespace-nowrap">{formatDate(row.updated_at, locale)}</span> },
      ]}
    />
  );
}
