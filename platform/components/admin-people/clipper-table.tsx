import { getTranslations } from 'next-intl/server';
import { reinstateClipperAction, suspendClipperAction } from '@/lib/campaigns/people-actions';
import type { ClipperRow } from '@/lib/campaigns/types';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { CommandButton } from '@/components/campaigns/command-button';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { ClipperStatusChip } from '@/components/campaigns/status-chips';
import { DataTable, type Column } from '@/components/ui/data-table';

/** The network's clippers. Suspending and reinstating are the campaign manager's (BR-8.4). */
export async function ClipperTable({ rows, canSuspend, locale }: { rows: ClipperRow[]; canSuspend: boolean; locale: Locale }) {
  const t = await getTranslations('adminClippers.clippers');
  const ts = await getTranslations('adminClippers.suspend');
  const none = <span className="text-muted">{t('notGiven')}</span>;
  const columns: Column<ClipperRow>[] = [
    {
      key: 'clipper',
      header: t('clipper'),
      cell: (row) => (
        <Link
          href={`/admin/clippers/${row.user_id}`}
          aria-label={t('open', { person: row.display_name })}
          className="text-body inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:text-blue-700 hover:underline desk:min-h-8"
        >
          <bdi className="[overflow-wrap:anywhere]">{row.display_name}</bdi>
        </Link>
      ),
    },
    {
      key: 'status',
      header: t('status'),
      cell: (row) => (
        <div className="flex min-w-0 flex-col items-end gap-1 desk:items-start">
          <ClipperStatusChip status={row.status} />
          {row.status === 'suspended' && row.suspension_reason?.trim() ? (
            <p className="text-label max-w-[40ch] whitespace-pre-line [overflow-wrap:anywhere] text-muted">
              {t('reason')} <bdi>{row.suspension_reason}</bdi>
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: 'place',
      header: t('place'),
      cell: (row) =>
        row.country?.trim() || row.city?.trim() ? (
          <span className="[overflow-wrap:anywhere]">
            <bdi>{[row.country, row.city].filter((part) => part?.trim()).join(' · ')}</bdi>
          </span>
        ) : (
          none
        ),
    },
    {
      key: 'approved',
      header: t('approvedAt'),
      cell: (row) => (row.approved_at !== null ? <span className="whitespace-nowrap">{formatDate(row.approved_at, locale)}</span> : <span className="text-muted">{t(row.status === 'applied' ? 'notApproved' : 'noDate')}</span>),
    },
  ];
  if (canSuspend) {
    columns.push({
      key: 'actions',
      header: t('actions'),
      cell: (row) => {
        if (row.status === 'approved') {
          return (
            // The words of a text button start where the column does, not its padding.
            <div className="-my-2 -me-4 desk:-ms-4 desk:me-0">
              <ReasonDialog
                trigger={ts('suspend')}
                tone="danger"
                triggerVariant="text"
                title={ts('title')}
                body={<p>{ts.rich('body', { person: row.display_name, name: (chunks) => <bdi className="font-semibold text-ink">{chunks}</bdi> })}</p>}
                reasonLabel={ts('reason')}
                reasonHint={ts('hint')}
                confirm={ts('yes')}
                pending={ts('pending')}
                cancel={ts('no')}
                action={suspendClipperAction}
                hidden={{ clipper_id: row.user_id }}
              />
            </div>
          );
        }
        if (row.status === 'suspended') {
          return (
            <div className="-my-2 -me-4 desk:-ms-4 desk:me-0">
              <CommandButton
                action={reinstateClipperAction}
                hidden={{ clipper_id: row.user_id }}
                label={ts('reinstate')}
                pending={ts('reinstating')}
                variant="text"
                confirm={{ question: ts('reinstateAsk'), yes: ts('reinstate'), no: ts('reinstateNo') }}
              />
            </div>
          );
        }
        return <span aria-hidden="true">—</span>;
      },
    });
  }
  return <DataTable caption={t('caption')} rows={rows} rowKey={(row) => row.user_id} tableFrom="desk" columns={columns} />;
}
