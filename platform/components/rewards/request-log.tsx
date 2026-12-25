import { getTranslations } from 'next-intl/server';
import type { MyWithdrawal } from '@/lib/finance/narrow';
import { withdrawalTone } from '@/lib/finance/vocabulary';
import { formatDate, formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Amount } from '@/components/campaigns/amount';
import { FreeText } from '@/components/campaigns/long-text';
import { StatusChip } from '@/components/ui/status-chip';

const columns = 'md:grid-cols-[minmax(0,1.1fr)_112px_minmax(0,1fr)_minmax(0,1.3fr)] md:gap-x-4';

/** Requests that are over, one to a line: how much, what became of it, when it was asked and when it was paid. `brief` stands in a narrow column. */
export async function RequestLog({ items, label, brief = false, locale }: { items: MyWithdrawal[]; label: string; brief?: boolean; locale: Locale }) {
  const t = await getTranslations('clipperWithdrawals');
  const day = brief ? formatDate : formatDateTime;
  return (
    <div className="min-w-0">
      {brief ? null : (
        <div aria-hidden="true" className={`text-label grid border-b border-line px-5 py-2.5 text-muted max-md:hidden ${columns}`}>
          <span>{t('item.amount')}</span>
          <span>{t('item.state')}</span>
          <span>{t('item.asked')}</span>
          <span>{t('item.paid')}</span>
        </div>
      )}
      <ul aria-label={label} className={`flex min-w-0 flex-col divide-y divide-line-soft ${brief ? '' : 'px-4 md:px-5'}`}>
        {items.map((item) => (
          <li key={item.id} className={`flex min-w-0 flex-col gap-1.5 ${brief ? 'py-3 first:pt-0 last:pb-0' : 'py-3.5'}`}>
            <div className={`grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 ${brief ? '' : columns}`}>
              <div className="flex min-w-0 flex-col">
                <span className="text-[17px] font-bold">
                  <Amount halalas={item.amount} simulated={item.is_simulated && !brief} locale={locale} />
                </span>
                {brief ? null : (
                  <span className="text-label text-muted">
                    {t('item.to')} <bdi className="[overflow-wrap:anywhere]">{item.holder_name}</bdi>
                  </span>
                )}
              </div>
              <div>
                <StatusChip tone={withdrawalTone[item.status]}>{t(`status.${item.status}`)}</StatusChip>
              </div>
              <p className={`text-label text-muted max-md:col-span-2 ${brief ? 'col-span-2' : ''}`}>
                <span className={brief ? '' : 'md:hidden'}>{t('item.asked')} </span>
                {day(item.created_at, locale)}
              </p>
              {item.paid_at !== null ? (
                <p className={`text-label text-muted max-md:col-span-2 ${brief ? 'col-span-2' : ''}`}>
                  <span className={brief ? '' : 'md:hidden'}>{t('item.paid')} </span>
                  {day(item.paid_at, locale)}
                  {item.reference !== null ? (
                    <>
                      {brief ? ' · ' : <br />}
                      <bdi className="[overflow-wrap:anywhere]">{t('item.reference', { reference: item.reference })}</bdi>
                    </>
                  ) : null}
                </p>
              ) : brief ? null : (
                <span className="text-muted max-md:hidden">
                  <span aria-hidden="true">—</span>
                </span>
              )}
            </div>
            {item.status === 'rejected' && item.note !== null ? (
              <div className="text-small">
                <span className="text-label font-semibold text-muted">{t('item.why')}</span>
                <FreeText text={item.note} />
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
