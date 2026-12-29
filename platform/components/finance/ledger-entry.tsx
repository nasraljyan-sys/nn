import { getTranslations } from 'next-intl/server';
import type { Txn } from '@/lib/finance/narrow';
import { notedKinds } from '@/lib/finance/vocabulary';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatAmount } from '@/lib/money';
import { textLinkClass } from '@/components/auth/auth-shell';
import { Amount } from '@/components/campaigns/amount';
import { FreeText, LocalText } from '@/components/campaigns/long-text';
import { clock, shortDay } from '@/components/notices/moments';
import { SimulatedChip } from '@/components/ui/chips';
import { Icon } from '@/components/ui/icon';

/** The columns of the entries on wide screens; on phones a row is two lines. */
export const entryGrid = 'md:grid-cols-[80px_minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(92px,max-content)_20px] md:gap-x-3.5';

const sides = ['debit', 'credit'] as const;

/** One movement of money. Closed, a row says what moved, from where, to where and how much; open, its two sides line by line. */
export async function LedgerEntry({ txn, simulated, locale }: { txn: Txn; /** What the whole page is already marked with. */ simulated: boolean; locale: Locale }) {
  const t = await getTranslations('adminLedger');
  // A campaign's own accounts are named by its code, which stands beside the names already.
  const owners = [...new Map(txn.entries.filter((entry) => entry.owner_ar !== null && entry.owner_ar !== txn.campaign_code).map((entry) => [entry.owner_ar, entry])).values()];
  const memo = txn.memo && notedKinds.includes(txn.kind) ? txn.memo : null;
  const accountsOf = (side: (typeof sides)[number]) => [...new Set(txn.entries.filter((entry) => entry.direction === side).map((entry) => entry.account))];
  return (
    <li className="min-w-0 border-b border-line-soft last:border-0">
      <details className="group">
        <summary className={`text-small grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_minmax(96px,max-content)_20px] items-center gap-x-3 gap-y-0.5 px-4 py-3 transition-colors duration-100 group-open:bg-blue-100/50 hover:bg-paper md:px-5 [&::-webkit-details-marker]:hidden ${entryGrid}`}>
          <time dateTime={txn.created_at} className="text-label leading-snug text-muted max-md:order-4 max-md:col-span-3">
            <span className="text-ink md:block">{shortDay(txn.created_at, locale)}</span> <span className="num">{clock(txn.created_at)}</span>
          </time>
          <span className="flex min-w-0 flex-col">
            <span className="leading-snug font-semibold">{t(`kinds.${txn.kind}`)}</span>
            <span className="text-label flex min-w-0 flex-wrap gap-x-1.5 leading-snug text-muted">
              {owners.map((owner, index) => (
                <span key={index} className="min-w-0 [overflow-wrap:anywhere]">
                  <LocalText ar={owner.owner_ar!} en={owner.owner_en} locale={locale} />
                </span>
              ))}
              {txn.campaign_code ? (
                <bdi dir="ltr" className="num">
                  {txn.campaign_code}
                </bdi>
              ) : null}
            </span>
          </span>
          {sides.map((side) => (
            <span key={side} className="text-label flex min-w-0 flex-col leading-snug max-md:hidden">
              <span className="sr-only">{t(side)}</span>
              {accountsOf(side).map((account) => (
                <span key={account}>{t(`accounts.${account}`)}</span>
              ))}
            </span>
          ))}
          {/* Left to right in both languages, so that the decimals stand under each other. */}
          <span dir="ltr" className="flex flex-col items-end gap-1">
            <span className="num text-[17px] leading-snug font-extrabold">
              {formatAmount(txn.amount)}
            </span>
            {txn.is_simulated && !simulated ? <SimulatedChip /> : null}
          </span>
          <Icon name="chevron" className="size-5 justify-self-end text-muted transition-transform duration-150 group-open:rotate-180" />
        </summary>
        <div className="flex min-w-0 flex-col gap-3 bg-blue-100/50 px-4 pt-1 pb-4 md:px-5">
          <div className="grid min-w-0 overflow-hidden rounded-control bg-surface ring-1 ring-line sm:grid-cols-2">
            {sides.map((side) => {
              const lines = txn.entries.filter((entry) => entry.direction === side);
              return (
                <div key={side} className="flex min-w-0 flex-col p-3.5 not-first:border-t not-first:border-line-soft sm:not-first:border-s sm:not-first:border-t-0">
                  <p className="text-micro font-semibold text-muted">{t(side)}</p>
                  <ul className="text-small flex min-w-0 flex-1 flex-col gap-1.5 py-1.5">
                    {lines.map((entry, index) => (
                      <li key={index} className="flex min-w-0 items-baseline justify-between gap-x-4">
                        <span className="min-w-0 [overflow-wrap:anywhere]">
                          {t(`accounts.${entry.account}`)}
                          {entry.owner_ar ? (
                            <span className="text-label block text-muted">
                              <LocalText ar={entry.owner_ar} en={entry.owner_en} locale={locale} />
                            </span>
                          ) : null}
                        </span>
                        <Amount halalas={entry.amount} locale={locale} />
                      </li>
                    ))}
                  </ul>
                  <p className="text-small flex items-baseline justify-between gap-x-4 border-t border-line-soft pt-1.5">
                    <span className="text-muted">{t('sum')}</span>
                    <Amount halalas={lines.reduce((sum, entry) => sum + entry.amount, 0)} locale={locale} />
                  </p>
                </div>
              );
            })}
          </div>
          {memo ? (
            <div className="text-small">
              <FreeText text={memo} />
            </div>
          ) : null}
          <p className="text-label flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
            <bdi>{txn.actor_name ?? t('system')}</bdi>
            <time dateTime={txn.created_at}>{formatDateTime(txn.created_at, locale)}</time>
            {txn.is_simulated ? <SimulatedChip /> : null}
            {txn.campaign_id && txn.campaign_code ? (
              <Link href={`/admin/campaigns/${txn.campaign_id}`} className={`${textLinkClass} inline-flex min-h-6 items-center gap-1 max-md:min-h-11`}>
                {t.rich('campaign', { code: () => <bdi dir="ltr" className="num">{txn.campaign_code}</bdi> })}
              </Link>
            ) : null}
          </p>
        </div>
      </details>
    </li>
  );
}
