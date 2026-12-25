'use client';

import { useActionState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { useDealForm } from '@/components/admin-campaign-deal/use-deal-form';
import { AmountField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { requestWithdrawalAction } from '@/lib/finance/actions';
import { FormAnswer } from './form-answer';
import { useEntryKey } from './use-entry-key';

/**
 * Asking for a withdrawal. The limits and the balance are the database's to judge; the hint
 * only says them. `ready` are amounts that fill the field, and `children` stand above the button.
 */
export function WithdrawForm({
  methodId,
  requests,
  freshKey,
  hint,
  ready = [],
  children,
}: {
  methodId: string;
  requests: number;
  freshKey: string;
  hint: string;
  ready?: { value: string; label: string; figure?: boolean }[];
  children?: ReactNode;
}) {
  const t = useTranslations('clipperWithdrawals.request');
  const tc = useTranslations('common');
  const [state, action] = useActionState(requestWithdrawalAction, null);
  const { formError, form, answer, field, keyOf } = useDealForm(state, null, ['amount']);
  const key = useEntryKey(requests, freshKey);
  const fill = (value: string) => {
    const input = form.current?.elements.namedItem('amount');
    if (!(input instanceof HTMLInputElement)) return;
    input.value = value;
    input.focus();
  };
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <FormAnswer at={answer} error={formError} done={state?.ok ? t('sent') : null} />
      <form key={requests} ref={form} action={action} noValidate className="flex min-w-0 flex-col gap-4">
        <input type="hidden" name="method_id" value={methodId} />
        <input type="hidden" name="idempotency_key" value={key} />
        <AmountField key={keyOf('amount')} {...field('amount')} label={t('amount')} hint={hint} currency={tc('currency')} placeholder="0.00" required />
        {ready.length > 0 ? (
          <div role="group" aria-label={t('ready')} className="flex flex-wrap gap-2">
            {ready.map(({ value, label, figure }) => (
              <button key={label} type="button" onClick={() => fill(value)} className="text-small min-h-11 rounded-control bg-line-soft px-3.5 font-semibold whitespace-nowrap hover:bg-line md:min-h-9 md:px-3">
                {figure ? <span className="num">{label}</span> : label}
              </button>
            ))}
          </div>
        ) : null}
        {children}
        <SubmitButton pendingLabel={t('sending')} className="w-full">
          {t('send')}
        </SubmitButton>
      </form>
    </div>
  );
}
