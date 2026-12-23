'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { raiseFlagAction } from '@/lib/rewards/actions';
import { flagSeverities, flagSignals } from '@/lib/rewards/vocabulary';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { SelectField, TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

/** Raising a flag: a question, not a verdict. It stops the release of this clip's reward until somebody decides it. */
export function RaiseForm({ clipId }: { clipId: string }) {
  const t = useTranslations('adminFlags.raise');
  const tr = useTranslations('rewards');
  const [state, action] = useActionState(raiseFlagAction, null);
  const { formError, fieldError, valueOf } = useAnswer(state, ['signal', 'severity', 'reason']);
  const form = useFirstError(state);
  const kept = (name: string) => ({ key: `${name}:${valueOf(name)}`, name, defaultValue: valueOf(name), error: fieldError(name), required: true });
  const signal = kept('signal');
  const severity = kept('severity');
  const reason = kept('reason');
  return (
    <form ref={form} action={action} noValidate className="flex min-w-0 flex-col gap-4">
      {state?.ok ? <Alert tone="ok">{t('done')}</Alert> : null}
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      <input type="hidden" name="clip_id" value={clipId} />
      <div className="grid gap-4 md:grid-cols-2">
        <SelectField {...signal} key={signal.key} label={t('signal')} placeholder={t('choose')} options={flagSignals.map((value) => ({ value, label: tr(`signal.${value}`) }))} />
        <SelectField {...severity} key={severity.key} label={t('severity')} placeholder={t('choose')} options={flagSeverities.map((value) => ({ value, label: tr(`severity.${value}`) }))} />
      </div>
      <TextAreaField {...reason} key={reason.key} label={t('reason')} hint={t('reasonHint')} maxLength={1000} rows={3} />
      <div>
        <SubmitButton variant="secondary" pendingLabel={t('sending')}>
          {t('submit')}
        </SubmitButton>
      </div>
    </form>
  );
}
