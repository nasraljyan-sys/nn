'use client';

import { useActionState, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { sendAudienceAction } from '@/lib/audience/actions';
import type { UploadRules } from '@/lib/campaigns/types';
import type { FormState } from '@/lib/errors';
import { formatFileSize } from '@/lib/format';
import { ProofField } from '@/components/admin-views/proof-field';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

const MB = 1024 * 1024;

/** Sending the recording of the account's analytics. Once sent, the page draws the proof as it then stands. */
export function AudienceForm({ clipId, rules }: { clipId: string; rules: UploadRules }) {
  const t = useTranslations('audience.form');
  const tc = useTranslations('common');
  const locale = useLocale();
  // A file that was refused leaves with its box.
  const [round, setRound] = useState(0);
  const [state, action] = useActionState(async (previous: FormState, form: FormData) => {
    const answer = await sendAudienceAction(previous, form);
    if (answer && !answer.ok && ['UPLOAD_NOT_FOUND', 'FILE_TYPE_NOT_ALLOWED', 'FILE_TOO_LARGE'].includes(answer.code)) setRound((count) => count + 1);
    return answer;
  }, null);
  const { formError, fieldError, valueOf } = useAnswer(state, ['proof', 'note']);
  const form = useFirstError(state);
  return (
    <form ref={form} action={action} noValidate className="flex min-w-0 flex-col gap-4">
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      <input type="hidden" name="clip_id" value={clipId} />
      <ProofField
        key={`proof:${round}`}
        clipId={clipId}
        rules={rules}
        error={fieldError('proof')}
        label={t('file')}
        hint={t('hint', { image: formatFileSize(rules.limits_mb.image * MB, locale), video: formatFileSize(rules.limits_mb.video * MB, locale) })}
      />
      <TextAreaField key={`note:${valueOf('note')}`} name="note" label={t('note')} optionalLabel={tc('optional')} maxLength={500} rows={2} defaultValue={valueOf('note')} error={fieldError('note')} />
      <p className="text-small max-w-[60ch] text-muted">{t('who')}</p>
      <div>
        <SubmitButton pendingLabel={t('sending')}>{t('submit')}</SubmitButton>
      </div>
    </form>
  );
}
