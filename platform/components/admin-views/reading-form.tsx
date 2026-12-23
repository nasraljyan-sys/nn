'use client';

import { useActionState, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { UploadRules } from '@/lib/campaigns/types';
import type { FormState } from '@/lib/errors';
import { recordReadingAction } from '@/lib/rewards/actions';
import { DayField } from '@/components/campaigns/day-field';
import { WholeNumberField } from '@/components/campaigns/number-fields';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { ProofField } from './proof-field';

/** Entering what a clip's page shows: the number, when it was read, and the proof. It counts for nothing until another person approves it. */
export function ReadingForm({ clipId, rules, today, firstDay }: { clipId: string; rules: UploadRules; today: string; firstDay: string }) {
  const t = useTranslations('adminViews.form');
  // Each recorded reading starts an empty form, and a proof that was refused leaves with it.
  const [round, setRound] = useState(0);
  const [state, action] = useActionState(async (previous: FormState, form: FormData) => {
    const answer = await recordReadingAction(previous, form);
    if (answer?.ok || (answer && ['UPLOAD_NOT_FOUND', 'FILE_TYPE_NOT_ALLOWED', 'FILE_TOO_LARGE'].includes(answer.code))) setRound((count) => count + 1);
    return answer;
  }, null);
  const { formError, fieldError, valueOf } = useAnswer(state, ['views', 'captured_day', 'captured_time', 'proof']);
  const form = useFirstError(state);
  return (
    <form ref={form} action={action} noValidate className="flex min-w-0 flex-col gap-4">
      {state?.ok ? <Alert tone="ok">{t('done')}</Alert> : null}
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      <input type="hidden" name="clip_id" value={clipId} />
      <WholeNumberField key={`views:${round}:${valueOf('views')}`} name="views" label={t('views')} hint={t('viewsHint')} required defaultValue={valueOf('views')} error={fieldError('views')} />
      <div className="grid gap-4 md:grid-cols-2">
        <DayField key={`day:${valueOf('captured_day')}`} name="captured_day" label={t('day')} min={firstDay} required defaultValue={valueOf('captured_day', today)} error={fieldError('captured_day')} />
        <Field key={`time:${round}:${valueOf('captured_time')}`} name="captured_time" label={t('time')} hint={t('timeHint')} type="time" dir="ltr" required defaultValue={valueOf('captured_time')} error={fieldError('captured_time')} />
      </div>
      <ProofField key={`proof:${round}`} clipId={clipId} rules={rules} error={fieldError('proof')} />
      <div>
        <SubmitButton pendingLabel={t('sending')}>{t('submit')}</SubmitButton>
      </div>
    </form>
  );
}
