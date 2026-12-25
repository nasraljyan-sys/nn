import { randomUUID } from 'node:crypto';
import { getTranslations } from 'next-intl/server';
import type { MyWithdrawals } from '@/lib/finance/narrow';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatAmount } from '@/lib/money';
import { WithdrawForm } from '@/components/finance/withdraw-form';
import { buttonClass } from '@/components/ui/button';
import { StatusChip } from '@/components/ui/status-chip';
import { OpenRequest } from './open-request';
import { openRequestOf, whyNotWithdraw } from './withdraw-state';

const ROUND = [10_000, 25_000, 50_000, 100_000, 250_000, 500_000];

/**
 * Asking for a withdrawal, wherever it stands: the form, or the request that is on its way,
 * or why none can be sent now. The database judges again when it is sent.
 */
export async function WithdrawPanel({ mine, withMethod = false, locale }: { mine: MyWithdrawals; /** Says where the money goes, on a page that does not show the payout method itself. */ withMethod?: boolean; locale: Locale }) {
  const t = await getTranslations('clipperWithdrawals');
  const { method, minimum, available } = mine;
  const open = openRequestOf(mine);
  const why = whyNotWithdraw(mine, new Date());
  if (open) {
    const request = <OpenRequest request={open} locale={locale} />;
    if (why === 'open') return request;
    // Somebody on hold still follows the request they sent, and may still take it back.
    return (
      <div className="flex min-w-0 flex-col gap-4">
        {request}
        <p className="text-small max-w-[60ch] border-t border-line-soft pt-3.5">{t('why.hold')}</p>
      </div>
    );
  }
  const toMethod = 'text-small inline-flex min-h-11 items-center font-semibold text-blue-700 underline-offset-4 hover:underline';
  if (why !== null || method === null) {
    return (
      <div className="flex min-w-0 flex-col items-start gap-3">
        <p className="text-body max-w-[60ch]">
          {why === 'below'
            ? t('why.below', { minimum: formatAmount(minimum) })
            : why === 'waiting' && method !== null
              ? t('why.waiting', { when: formatDateTime(method.usable_from, locale) })
              : why !== null && why !== 'waiting'
                ? t(`why.${why}`)
                : null}
        </p>
        {withMethod && (why === 'noMethod' || why === 'unverified' || why === 'waiting') ? (
          <Link href="/clipper/withdrawals#method" className={why === 'noMethod' ? buttonClass() : toMethod}>
            {t(why === 'noMethod' ? 'method.add' : 'method.open')}
          </Link>
        ) : null}
      </div>
    );
  }
  const ready = [minimum, ...ROUND.filter((halalas) => halalas > minimum)].filter((halalas) => halalas > 0 && halalas < available).slice(0, 3);
  return (
    <WithdrawForm
      methodId={method.id}
      requests={mine.items.length}
      freshKey={randomUUID()}
      hint={t('request.hint', { minimum: formatAmount(minimum), available: formatAmount(available) })}
      ready={[...ready.map((halalas) => ({ value: formatAmount(halalas), label: formatAmount(halalas), figure: true })), { value: formatAmount(available), label: t('request.all') }]}
    >
      {withMethod ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-y border-line-soft py-3">
          <p className="text-small flex min-w-0 flex-col">
            <span className="text-label text-muted">{t('method.title')}</span>
            <span className="[overflow-wrap:anywhere]">
              {t(`method.kind.${method.kind}`)} · <bdi className="font-semibold">{method.holder_name}</bdi>
            </span>
          </p>
          <StatusChip tone="ok">{t('method.verified')}</StatusChip>
        </div>
      ) : null}
    </WithdrawForm>
  );
}
