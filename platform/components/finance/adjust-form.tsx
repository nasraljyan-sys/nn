'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { useDealForm } from '@/components/admin-campaign-deal/use-deal-form';
import { AmountField, SelectField, TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { adjustLedgerAction } from '@/lib/finance/actions';
import { FormAnswer } from './form-answer';
import { useEntryKey } from './use-entry-key';

/** The owner's own entry in the ledger. Nothing is ever edited: a mistake is answered by an opposite entry. */
export function AdjustForm({ accounts, transactions, freshKey }: { accounts: { value: string; label: string }[]; transactions: number; freshKey: string }) {
  const t = useTranslations('adminLedger.adjust');
  const tc = useTranslations('common');
  const [state, action] = useActionState(adjustLedgerAction, null);
  const { formError, form, answer, field, keyOf } = useDealForm(state, null, ['account', 'direction', 'amount', 'reason']);
  const key = useEntryKey(transactions, freshKey);
  return (
    <form key={transactions} ref={form} action={action} noValidate className="flex min-w-0 flex-col gap-4">
      <FormAnswer at={answer} error={formError} done={state?.ok ? t('done') : null} />
      <input type="hidden" name="idempotency_key" value={key} />
      <SelectField key={keyOf('account')} {...field('account')} label={t('account')} placeholder={t('choose')} options={accounts} required />
      <div className="grid gap-4 md:max-desk:grid-cols-2">
        <SelectField
          key={keyOf('direction')}
          {...field('direction')}
          label={t('direction')}
          placeholder={t('choose')}
          required
          options={(['add', 'take'] as const).map((value) => ({ value, label: t(value) }))}
        />
        <AmountField key={keyOf('amount')} {...field('amount')} label={t('amount')} currency={tc('currency')} required />
      </div>
      <TextAreaField key={keyOf('reason')} {...field('reason')} label={t('reason')} hint={t('reasonHint')} rows={2} maxLength={1000} required />
      <div>
        <SubmitButton pendingLabel={t('saving')}>{t('save')}</SubmitButton>
      </div>
    </form>
  );
}
