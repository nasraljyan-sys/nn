'use client';

import { useActionState, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Fold } from '@/components/campaigns/fold';
import { Alert } from '@/components/ui/alert';
import { AmountField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { recordFundingAction } from '@/lib/campaigns/actions';
import { useDealForm } from './use-deal-form';

/**
 * Finance writes down that the client's payment arrived — in simulation, the only method
 * there is (D7). The key makes the same payment sent twice count once: it is kept for as long
 * as the payment is not in the list, whatever the server answered, and a payment that
 * arrived in the list starts a new one.
 */
export function FundingForm({
  campaignId,
  idempotencyKey,
  recordCount,
  amountHint,
  another,
}: {
  campaignId: string;
  /** A new one at every rendering of the page; only the one a payment started with is used. */
  idempotencyKey: string;
  recordCount: number;
  amountHint: string;
  /** Enough was received already: the form is there but closed, so the amount is not entered twice by mistake. */
  another: boolean;
}) {
  const t = useTranslations('adminCampaignDeal.funding');
  const tc = useTranslations('common');
  const [state, formAction] = useActionState(recordFundingAction, null);
  const { formError, form, answer, field, keyOf, refused } = useDealForm(state, null, ['amount']);
  const [payment, setPayment] = useState({ recordCount, key: idempotencyKey });
  if (payment.recordCount !== recordCount) setPayment({ recordCount, key: idempotencyKey });

  const body = (
    <form key={recordCount} ref={form} action={formAction} noValidate className="flex min-w-0 flex-col gap-4">
      <input type="hidden" name="campaign_id" value={campaignId} />
      <input type="hidden" name="idempotency_key" value={payment.key} />
      <AmountField key={keyOf('amount')} {...field('amount')} label={t('amount')} hint={amountHint} currency={tc('currency')} required className="md:max-w-sm" />
      <div>
        <SubmitButton variant={another ? 'secondary' : 'primary'} pendingLabel={t('recording')}>
          {t('record')}
        </SubmitButton>
      </div>
    </form>
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {formError || state?.ok ? (
        <div ref={answer} tabIndex={-1} className="scroll-mt-24">
          <Alert tone={formError ? 'no' : 'ok'}>{formError ?? t('recorded')}</Alert>
        </div>
      ) : null}
      {another ? <Fold summary={t('recordAnother')} open={refused}>{body}</Fold> : body}
    </div>
  );
}
