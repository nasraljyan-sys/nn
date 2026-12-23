import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { ClientRow } from '@/lib/campaigns/types';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { LocalText } from '@/components/campaigns/long-text';
import { ClientStatusChip } from '@/components/campaigns/status-chips';
import { DemoChip } from '@/components/ui/chips';
import { DataTable } from '@/components/ui/data-table';

/** The link a row of the people and campaign lists opens with. */
export const rowLink = 'inline-flex min-h-11 items-center font-semibold text-blue-700 underline-offset-4 [overflow-wrap:anywhere] hover:underline desk:min-h-0 desk:py-1';

/** The organisations that advertise through the agency. */
export async function ClientTable({ rows, empty, locale }: { rows: ClientRow[]; empty: ReactNode; locale: Locale }) {
  const t = await getTranslations('adminClients.list');
  /** What the client did not give is said in a word, so that the cell does not look broken. */
  const given = (value: string | null, className: string) =>
    value ? (
      <span className={className}>
        <bdi dir="ltr">{value}</bdi>
      </span>
    ) : (
      <span className="text-muted">{t('notGiven')}</span>
    );
  return (
    <DataTable
      caption={t('caption')}
      rows={rows}
      rowKey={(row) => row.id}
      tableFrom="desk"
      empty={empty}
      columns={[
        {
          key: 'client',
          header: t('client'),
          cell: (row) => {
            const other = locale === 'ar' ? row.name_en : row.name_en?.trim() ? row.name_ar : null;
            return (
              <span className="flex min-w-0 flex-col items-start gap-1">
                <Link href={`/admin/clients/${row.id}`} className={rowLink}>
                  <LocalText ar={row.name_ar} en={row.name_en} locale={locale} />
                </Link>
                {other?.trim() ? (
                  <span className="text-label font-normal text-muted [overflow-wrap:anywhere]">
                    <bdi lang={locale === 'ar' ? 'en' : 'ar'}>{other}</bdi>
                  </span>
                ) : null}
                {row.is_demo ? <DemoChip /> : null}
              </span>
            );
          },
        },
        { key: 'status', header: t('status'), cell: (row) => <ClientStatusChip status={row.status} /> },
        { key: 'commercial_reg', header: t('commercialReg'), cell: (row) => given(row.commercial_reg, 'num whitespace-nowrap') },
        { key: 'billing_email', header: t('billingEmail'), cell: (row) => given(row.billing_email, '[overflow-wrap:anywhere]') },
        { key: 'created', header: t('created'), cell: (row) => <span className="whitespace-nowrap">{formatDate(row.created_at, locale)}</span> },
      ]}
    />
  );
}
