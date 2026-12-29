'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { useDealForm } from '@/components/admin-campaign-deal/use-deal-form';
import { AmountField, SelectField, TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { requestRefundAction } from '@/lib/finance/actions';
import { refundKinds } from '@/lib/finance/vocabulary';
import { FormAnswer } from './form-answer';
import { useEntryKey } from './use-entry-key';

/** Preparing what goes back to a client after a settlement: out to them, or on to their next campaign. */
export function RefundForm({ orgId, amount, freshKey }: { orgId: string; /** What can go back, as typed. */ amount: string; freshKey: string }) {
  const t = useTranslations('adminWithdrawals.refunds');
  const tc = useTranslations('common');
  const [state, action] = useActionState(requestRefundAction, null);
  const { formError, form, answer, field, keyOf } = useDealForm(state, { amount }, ['kind', 'amount', 'reason']);
  const key = useEntryKey(amount, freshKey);
  return (
    <form ref={form} action={action} noValidate className="flex min-w-0 flex-col gap-4">
      <FormAnswer at={answer} error={formError} done={null} />
      <input type="hidden" name="org_id" value={orgId} />
      <input type="hidden" name="idempotency_key" value={key} />
      <div className="grid gap-4 md:max-desk:grid-cols-2">
        <SelectField key={keyOf('kind')} {...field('kind')} label={t('kindLabel')} placeholder={t('choose')} required options={refundKinds.map((kind) => ({ value: kind, label: t(`kind.${kind}`) }))} />
        <AmountField key={keyOf('amount')} {...field('amount')} label={t('amount')} currency={tc('currency')} required />
      </div>
      <TextAreaField key={keyOf('reason')} {...field('reason')} label={t('reason')} hint={t('reasonHint')} rows={2} maxLength={1000} required />
      <div>
        <SubmitButton pendingLabel={t('preparing')}>{t('prepare')}</SubmitButton>
      </div>
    </form>
  );
}
