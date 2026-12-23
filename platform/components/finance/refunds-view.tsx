import { randomUUID } from 'node:crypto';
import { getTranslations } from 'next-intl/server';
import { cancelRefundAction, completeRefundAction } from '@/lib/finance/actions';
import type { QueuedRefund, RefundableClient } from '@/lib/finance/narrow';
import { refundTone } from '@/lib/finance/vocabulary';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Amount } from '@/components/campaigns/amount';
import { CommandButton } from '@/components/campaigns/command-button';
import { DefinitionList, type Definition } from '@/components/campaigns/definition-list';
import { Fold } from '@/components/campaigns/fold';
import { FreeText, LocalText } from '@/components/campaigns/long-text';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusChip } from '@/components/ui/status-chip';
import { ReferenceForm } from './reference-form';
import { RefundForm } from './refund-form';

async function RefundItem({ item, locale }: { item: QueuedRefund; locale: Locale }) {
  const t = await getTranslations('adminWithdrawals.refunds');
  const tp = await getTranslations('campaignParts');
  const by = (name: string | null, at: string) => t('by', { name: name ?? '—', when: formatDateTime(at, locale) });
  const facts: Definition[] = [
    { label: t('amount'), value: <Amount halalas={item.amount} simulated={item.is_simulated} locale={locale} />, note: t(`kind.${item.kind}`) },
    { label: t('prepared'), value: by(item.prepared_by_name, item.created_at) },
    { label: t('reason'), value: <FreeText text={item.reason} />, wide: true },
  ];
  if (item.completed_at !== null) facts.push({ label: t('completed'), value: by(item.completed_by_name, item.completed_at), note: item.reference !== null ? <bdi>{item.reference}</bdi> : undefined });
  if (item.cancel_note !== null) facts.push({ label: t('cancelledWhy'), value: <FreeText text={item.cancel_note} />, wide: true });
  const second = item.dual_control && item.prepared_by_me;
  return (
    <li className="flex min-w-0 flex-col gap-4 py-5 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-body font-bold">
          <LocalText ar={item.client_ar} en={item.client_en} locale={locale} />
        </h3>
        <StatusChip tone={refundTone[item.status]}>{t(`status.${item.status}`)}</StatusChip>
      </div>
      <DefinitionList columns={2} items={facts} />
      {item.status === 'requested' ? (
        <>
          {second ? (
            <p className="text-small text-muted">{t('second')}</p>
          ) : item.kind === 'refund' ? (
            <ReferenceForm
              action={completeRefundAction}
              hidden={{ refund_id: item.refund_id }}
              texts={{ label: t('reference'), hint: t(item.is_simulated ? 'referenceSimulated' : 'referenceHint'), submit: t('complete'), pending: t('completing') }}
            />
          ) : (
            <CommandButton action={completeRefundAction} hidden={{ refund_id: item.refund_id }} label={t('carry')} pending={t('completing')} />
          )}
          <div>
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
        </>
      ) : null}
    </li>
  );
}

/** What settled campaigns left for their clients, and each time some of it went back (BR-6.12). */
export async function RefundsView({ clients, items, locale }: { clients: RefundableClient[]; items: QueuedRefund[]; locale: Locale }) {
  const t = await getTranslations('adminWithdrawals.refunds');
  return (
    <>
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
                  <p className="text-small text-muted">{t('hasOpen')}</p>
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
      ) : clients.length === 0 ? (
        <EmptyState icon="receipt" title={t('empty')} body={t('emptyBody')} />
      ) : null}
    </>
  );
}
