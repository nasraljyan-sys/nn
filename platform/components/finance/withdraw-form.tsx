'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { useDealForm } from '@/components/admin-campaign-deal/use-deal-form';
import { AmountField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { requestWithdrawalAction } from '@/lib/finance/actions';
import { FormAnswer } from './form-answer';
import { useEntryKey } from './use-entry-key';

/** Asking for a withdrawal. The limits and the balance are the database's to judge; the hint only says them. */
export function WithdrawForm({ methodId, requests, freshKey, hint }: { methodId: string; requests: number; freshKey: string; hint: string }) {
  const t = useTranslations('clipperWithdrawals.request');
  const tc = useTranslations('common');
  const [state, action] = useActionState(requestWithdrawalAction, null);
  const { formError, form, answer, field, keyOf } = useDealForm(state, null, ['amount']);
  const key = useEntryKey(requests, freshKey);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <FormAnswer at={answer} error={formError} done={state?.ok ? t('sent') : null} />
      <form key={requests} ref={form} action={action} noValidate className="flex min-w-0 flex-col gap-4">
        <input type="hidden" name="method_id" value={methodId} />
        <input type="hidden" name="idempotency_key" value={key} />
        <AmountField key={keyOf('amount')} {...field('amount')} label={t('amount')} hint={hint} currency={tc('currency')} required className="md:max-w-sm" />
        <div>
          <SubmitButton pendingLabel={t('sending')}>{t('send')}</SubmitButton>
        </div>
      </form>
    </div>
  );
}
