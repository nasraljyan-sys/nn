'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { useDealForm } from '@/components/admin-campaign-deal/use-deal-form';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { addPayoutMethodAction } from '@/lib/finance/actions';
import { FormAnswer } from './form-answer';

/** The clipper's payout method. Only the simulated one exists (D7): no bank detail is asked for. */
export function MethodForm({ name, replaces }: { name: string; replaces: boolean }) {
  const t = useTranslations('clipperWithdrawals.method');
  const [state, action] = useActionState(addPayoutMethodAction, null);
  const { formError, form, answer, field, keyOf } = useDealForm(state, { holder_name: name }, ['holder_name']);
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <FormAnswer at={answer} error={formError} done={state?.ok ? t('added') : null} />
      <form ref={form} action={action} noValidate className="flex min-w-0 flex-col gap-4">
        <Field key={keyOf('holder_name')} {...field('holder_name')} label={t('holder')} hint={t('holderHint')} maxLength={120} autoComplete="name" required className="md:max-w-sm" />
        <div>
          <SubmitButton variant={replaces ? 'secondary' : 'primary'} pendingLabel={t('adding')}>
            {t(replaces ? 'replace' : 'add')}
          </SubmitButton>
        </div>
      </form>
    </div>
  );
}
