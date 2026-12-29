import { getTranslations } from 'next-intl/server';
import type { QueuedWithdrawal } from '@/lib/finance/narrow';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { Amount } from '@/components/campaigns/amount';
import { surfaceClass } from '@/components/ui/card';
import { QueueGroup, QueueHead } from './queue-parts';
import { WithdrawalItem, withdrawalGrid } from './withdrawal-item';

const last = { open: 'next', paid: 'reference', closed: 'reason' } as const;

/** Requests in one surface. Those to work on stand under the step they wait for: approving first, then paying. */
export async function WithdrawalQueue({ show, rows, whole, locale }: { show: 'open' | 'paid' | 'closed'; rows: QueuedWithdrawal[]; /** False when the list goes on: a sum of part of it would mislead. */ whole: boolean; locale: Locale }) {
  const t = await getTranslations('adminWithdrawals');
  const groups = show === 'open' ? (['requested', 'approved'] as const).map((stage) => ({ stage, items: rows.filter((row) => row.status === stage) })).filter(({ items }) => items.length > 0) : [{ stage: null, items: rows }];
  return (
    <div className={`${surfaceClass} overflow-hidden`}>
      <QueueHead className={withdrawalGrid} names={(['clipper', 'amount', 'method', 'asked', show === 'closed' ? 'state' : 'steps', last[show]] as const).map((name) => t(`columns.${name}`))} />
      {groups.map(({ stage, items }) => (
        <div key={stage ?? show} className="min-w-0 not-last:border-b not-last:border-line">
          {stage ? (
            <QueueGroup
              title={t(`stages.${stage}`)}
              count={whole ? formatCount(items.length) : undefined}
              sum={whole ? <Amount halalas={items.reduce((sum, item) => sum + item.amount, 0)} locale={locale} /> : undefined}
            />
          ) : null}
          <ul aria-label={stage ? t(`stages.${stage}`) : t(`show.${show}`)} className="flex min-w-0 flex-col">
            {items.map((item) => (
              <WithdrawalItem key={item.withdrawal_id} item={item} locale={locale} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
