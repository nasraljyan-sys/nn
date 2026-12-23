'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { resubmitClipAction } from '@/lib/clips/actions';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

/** Sending a clip back after it was fixed on the platform. Once done the page draws the clip as it then is. */
export function ResubmitForm({ clipId }: { clipId: string }) {
  const t = useTranslations('clipperClips.page.fix');
  const tc = useTranslations('common');
  const [state, action] = useActionState(resubmitClipAction, null);
  const { formError, fieldError, valueOf } = useAnswer(state, ['resubmit_note']);
  const form = useFirstError(state);
  const note = valueOf('resubmit_note');
  return (
    <form ref={form} action={action} noValidate className="flex flex-col gap-4">
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      <input type="hidden" name="clip_id" value={clipId} />
      <TextAreaField key={note} name="resubmit_note" label={t('note')} hint={t('noteHint')} optionalLabel={tc('optional')} maxLength={1000} rows={3} defaultValue={note} error={fieldError('resubmit_note')} />
      <div>
        <SubmitButton pendingLabel={t('pending')}>{t('submit')}</SubmitButton>
      </div>
    </form>
  );
}
