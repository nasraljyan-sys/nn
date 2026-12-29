import { getTranslations } from 'next-intl/server';
import { cancelWithdrawalAction } from '@/lib/finance/actions';
import type { MyWithdrawal } from '@/lib/finance/narrow';
import { withdrawalTone } from '@/lib/finance/vocabulary';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Amount } from '@/components/campaigns/amount';
import { CommandButton } from '@/components/campaigns/command-button';
import { StatusChip } from '@/components/ui/status-chip';

const steps = ['requested', 'approved', 'paid'] as const;

/** The request that is on its way: how much, which of the three steps it is at, and the way back while there is one. */
export async function OpenRequest({ request, locale }: { request: MyWithdrawal; locale: Locale }) {
  const t = await getTranslations('clipperWithdrawals');
  const tc = await getTranslations('campaignParts');
  const at = steps.indexOf(request.status === 'approved' ? 'approved' : 'requested');
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-col gap-1">
          <p>
            <Amount halalas={request.amount} simulated={request.is_simulated} size="stat" locale={locale} />
          </p>
          <p className="text-label text-muted">
            {t('item.asked')} {formatDateTime(request.created_at, locale)}
            <br />
            {t('item.to')} <bdi className="[overflow-wrap:anywhere]">{request.holder_name}</bdi>
          </p>
        </div>
        <StatusChip tone={withdrawalTone[request.status]}>{t(`status.${request.status}`)}</StatusChip>
      </div>
      <ol className="grid grid-cols-3 gap-2">
        {steps.map((step, index) => (
          <li key={step} aria-current={index === at ? 'step' : undefined} className="flex flex-col gap-1.5">
            <span aria-hidden="true" className={`h-1 rounded-full ${index <= at ? 'bg-blue-600' : 'bg-line'}`} />
            <span className={`text-label ${index === at ? 'font-semibold' : 'text-muted'}`}>{t(`steps.${step}`)}</span>
          </li>
        ))}
      </ol>
      <p className="text-small text-muted">{t(`open.${request.status === 'approved' ? 'approved' : 'requested'}`)}</p>
      {request.status === 'requested' ? (
        <CommandButton
          action={cancelWithdrawalAction}
          hidden={{ withdrawal_id: request.id }}
          label={t('cancel.label')}
          pending={t('cancel.pending')}
          variant="secondary"
          confirm={{ question: t('cancel.question'), yes: t('cancel.label'), no: tc('goBack') }}
        />
      ) : null}
    </div>
  );
}
