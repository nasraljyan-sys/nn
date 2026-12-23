'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { openAppealAction } from '@/lib/results/actions';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

/** The clipper's words against a decision. Once sent, the page draws the appeal as it then stands. */
export function AppealForm({ clipId }: { clipId: string }) {
  const t = useTranslations('appeals.mine');
  const [state, action] = useActionState(openAppealAction, null);
  const { formError, fieldError, valueOf } = useAnswer(state, ['body']);
  const form = useFirstError(state);
  const body = valueOf('body');
  return (
    <form ref={form} action={action} noValidate className="flex flex-col gap-4">
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      <input type="hidden" name="clip_id" value={clipId} />
      <TextAreaField key={body} name="body" label={t('body')} hint={t('bodyHint')} required maxLength={2000} rows={5} defaultValue={body} error={fieldError('body')} />
      <div>
        <SubmitButton pendingLabel={t('sending')}>{t('submit')}</SubmitButton>
      </div>
    </form>
  );
}
