import { getTranslations } from 'next-intl/server';
import type { ClientRow } from '@/lib/campaigns/types';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { LocalText } from '@/components/campaigns/long-text';
import { ClientStatusChip } from '@/components/campaigns/status-chips';
import { DemoChip } from '@/components/ui/chips';

const head = 'text-micro px-3 py-2.5 text-start font-medium whitespace-nowrap text-muted first:ps-5 last:pe-5';
const cell = 'px-3 py-3 text-start align-middle font-normal first:ps-5 last:pe-5';

/** The organisations that advertise through the agency. A table from the middle width; on phones each client is a block. */
export async function ClientTable({ rows, locale }: { rows: ClientRow[]; locale: Locale }) {
  const t = await getTranslations('adminClients.list');
  const tf = await getTranslations('adminClients.form');
  const name = (row: ClientRow) => {
    const other = locale === 'ar' ? row.name_en : row.name_en?.trim() ? row.name_ar : null;
    return (
      <span className="flex min-w-0 flex-col items-start">
        <Link href={`/admin/clients/${row.id}`} className="text-body inline-flex min-h-11 items-center font-semibold underline-offset-4 [overflow-wrap:anywhere] hover:text-blue-700 hover:underline md:min-h-0 md:py-0.5">
          <LocalText ar={row.name_ar} en={row.name_en} locale={locale} />
        </Link>
        {other?.trim() || row.is_demo ? (
          <span className="text-label flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-muted">
            {other?.trim() ? (
              <bdi lang={locale === 'ar' ? 'en' : 'ar'} className="[overflow-wrap:anywhere]">
                {other}
              </bdi>
            ) : null}
            {row.is_demo ? <DemoChip /> : null}
          </span>
        ) : null}
      </span>
    );
  };
  /** What the client did not give is said in a word, so that the cell does not look broken. */
  const billing = (row: ClientRow) => (
    <dl className="text-label flex min-w-0 flex-col gap-0.5">
      {(['commercial_reg', 'billing_email'] as const).map((key) => (
        <div key={key} className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          <dt className="text-muted">{tf(key)}</dt>
          <dd className="min-w-0 [overflow-wrap:anywhere]">{row[key] ? <bdi dir="ltr" className={key === 'commercial_reg' ? 'num whitespace-nowrap' : ''}>{row[key]}</bdi> : <span className="text-muted">{t('notGiven')}</span>}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <>
      <table className="text-small hidden w-full border-collapse md:table">
        <caption className="sr-only">{t('caption')}</caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className={head}>{t('client')}</th>
            <th scope="col" className={head}>{t('status')}</th>
            <th scope="col" className={head}>{t('billing')}</th>
            <th scope="col" className={head}>{t('created')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-line-soft transition-colors duration-100 last:border-0 hover:bg-paper">
              <th scope="row" className={cell}>{name(row)}</th>
              <td className={cell}>
                <ClientStatusChip status={row.status} />
              </td>
              <td className={cell}>{billing(row)}</td>
              <td className={`${cell} text-label whitespace-nowrap text-muted`}>{formatDate(row.created_at, locale)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul aria-label={t('caption')} className="flex flex-col divide-y divide-line-soft md:hidden">
        {rows.map((row) => (
          <li key={row.id} className="flex min-w-0 flex-col gap-2 px-4 pt-1.5 pb-3.5">
            <div className="flex min-w-0 items-start justify-between gap-3">
              {name(row)}
              <span className="shrink-0 pt-2.5">
                <ClientStatusChip status={row.status} />
              </span>
            </div>
            {billing(row)}
            <p className="text-label text-muted">
              {t('created')} {formatDate(row.created_at, locale)}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
