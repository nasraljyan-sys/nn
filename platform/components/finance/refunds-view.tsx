import { randomUUID } from 'node:crypto';
import { getTranslations } from 'next-intl/server';
import { cancelRefundAction, completeRefundAction } from '@/lib/finance/actions';
import type { QueuedRefund, RefundableClient } from '@/lib/finance/narrow';
import { refundTone } from '@/lib/finance/vocabulary';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Amount } from '@/components/campaigns/amount';
import { CommandButton } from '@/components/campaigns/command-button';
import { Fold } from '@/components/campaigns/fold';
import { FreeText, LocalText } from '@/components/campaigns/long-text';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip } from '@/components/ui/status-chip';
import { Mark, TwoSteps, type Step } from './queue-parts';
import { ReferenceForm } from './reference-form';
import { RefundForm } from './refund-form';

async function RefundItem({ item, locale }: { item: QueuedRefund; locale: Locale }) {
  const t = await getTranslations('adminWithdrawals.refunds');
  const tp = await getTranslations('campaignParts');
  const second = item.dual_control && item.prepared_by_me;
  const steps: Step[] = [{ label: t('prepared'), by: item.prepared_by_name, when: formatDateTime(item.created_at, locale) }];
  if (item.status !== 'cancelled') {
    steps.push(
      item.completed_at === null
        ? { label: t('notCompleted'), by: null }
        : { label: t('completed'), by: item.completed_by_name ?? '—', when: formatDateTime(item.completed_at, locale) },
    );
  }
  return (
    <li className="grid min-w-0 gap-x-6 gap-y-3 py-4 first:pt-0 last:pb-0 md:grid-cols-2">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-1 md:col-span-2">
        <div className="min-w-0">
          <h3 className="text-body leading-snug font-bold">
            <LocalText ar={item.client_ar} en={item.client_en} locale={locale} />
          </h3>
          <p className="text-label text-muted">{t(`kind.${item.kind}`)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <StatusChip tone={refundTone[item.status]}>{t(`status.${item.status}`)}</StatusChip>
          <p className="text-[18px] leading-snug">
            <span className="sr-only">{t('amount')} </span>
            <Amount halalas={item.amount} simulated={item.is_simulated} locale={locale} />
          </p>
        </div>
      </div>
      <TwoSteps steps={steps} named />
      <div className="text-small flex min-w-0 flex-col gap-2">
        <div>
          <p className="text-label text-muted">{t('reason')}</p>
          <FreeText text={item.reason} />
        </div>
        {item.cancel_note !== null ? (
          <div>
            <p className="text-label text-muted">{t('cancelledWhy')}</p>
            <FreeText text={item.cancel_note} />
          </div>
        ) : null}
        {item.reference !== null ? (
          <p className="[overflow-wrap:anywhere]">
            <span className="text-label block text-muted">{t('reference')}</span>
            <bdi className="font-medium">{item.reference}</bdi>
          </p>
        ) : null}
      </div>
      {item.status === 'requested' ? (
        <div className={`flex min-w-0 gap-3 md:col-span-2 ${second ? 'flex-col' : 'flex-wrap items-start'}`}>
          {second ? (
            <Mark tone="quiet" icon="users">
              {t('second')}
            </Mark>
          ) : item.kind === 'refund' ? (
            <ReferenceForm
              action={completeRefundAction}
              hidden={{ refund_id: item.refund_id }}
              texts={{ label: t('reference'), hint: t(item.is_simulated ? 'referenceSimulated' : 'referenceHint'), submit: t('complete'), pending: t('completing') }}
            />
          ) : (
            <CommandButton action={completeRefundAction} hidden={{ refund_id: item.refund_id }} label={t('carry')} pending={t('completing')} />
          )}
          {/* Beside the box of the reference, under the height of its label. */}
          <div className={!second && item.kind === 'refund' ? 'md:pt-[28px]' : ''}>
            <ReasonDialog
              trigger={t('cancel')}
              title={t('cancelTitle')}
              reasonLabel={t('cancelReason')}
              confirm={t('cancel')}
              pending={t('cancelling')}
              cancel={tp('goBack')}
              action={cancelRefundAction}
              hidden={{ refund_id: item.refund_id }}
            />
          </div>
        </div>
      ) : null}
    </li>
  );
}

/** What settled campaigns left for their clients, and beside it each time some of it went back (BR-6.12). */
export async function RefundsView({ clients, items, locale }: { clients: RefundableClient[]; items: QueuedRefund[]; locale: Locale }) {
  const t = await getTranslations('adminWithdrawals.refunds');
  if (clients.length === 0 && items.length === 0) return <EmptyState icon="receipt" title={t('empty')} body={t('emptyBody')} />;
  return (
    <div className={`grid min-w-0 items-start gap-4 md:gap-5 ${clients.length > 0 ? 'desk:grid-cols-[400px_minmax(0,1fr)]' : ''}`}>
      {clients.length > 0 ? (
        <Card title={t('clients')} lead={t('clientsLead')}>
          <ul className="flex min-w-0 flex-col divide-y divide-line-soft">
            {clients.map((client) => (
              <li key={client.org_id} className="flex min-w-0 flex-col gap-3 py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-body font-bold">
                    <LocalText ar={client.client_ar} en={client.client_en} locale={locale} />
                  </h3>
                  <Amount halalas={client.refundable} simulated={client.is_simulated} locale={locale} />
                </div>
                {client.open_refund ? (
                  <Mark tone="quiet" icon="clock">
                    {t('hasOpen')}
                  </Mark>
                ) : (
                  <Fold summary={t('prepareOpen')}>
                    <RefundForm orgId={client.org_id} amount={(client.refundable / 100).toFixed(2)} freshKey={randomUUID()} />
                  </Fold>
                )}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      {items.length > 0 ? (
        <Card title={t('log')}>
          <ul className="flex min-w-0 flex-col divide-y divide-line-soft">
            {items.map((item) => (
              <RefundItem key={item.refund_id} item={item} locale={locale} />
            ))}
          </ul>
        </Card>
      ) : (
        <Card title={t('log')}>
          <p className="text-small text-muted">{t('logEmpty')}</p>
        </Card>
      )}
    </div>
  );
}
