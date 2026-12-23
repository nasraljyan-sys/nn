'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { replyTicketAction } from '@/lib/support/actions';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { Check, TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

/** The next message of a conversation. The agency may also leave a note that only the team reads. */
export function ReplyForm({ ticketId, side, noteOnly = false }: { ticketId: string; side: 'writer' | 'agency'; /** A closed ticket takes notes only. */ noteOnly?: boolean }) {
  const t = useTranslations('support.reply');
  const [state, action] = useActionState(replyTicketAction, null);
  const { formError, fieldError, valueOf } = useAnswer(state, ['words']);
  const form = useFirstError(state);
  const words = valueOf('words');
  const internal = valueOf('internal') === 'on';
  return (
    <form ref={form} action={action} noValidate className="flex min-w-0 flex-col gap-4">
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      <input type="hidden" name="ticket_id" value={ticketId} />
      <TextAreaField key={words} name="words" label={t(noteOnly ? 'note' : side)} defaultValue={words} error={fieldError('words')} maxLength={4000} rows={4} required />
      {noteOnly ? <input type="hidden" name="internal" value="true" /> : null}
      {side === 'agency' && !noteOnly ? <Check key={String(internal)} name="internal" label={t('internal')} hint={t('internalHint')} defaultChecked={internal} /> : null}
      <div>
        <SubmitButton pendingLabel={t('sending')}>{t(noteOnly ? 'saveNote' : 'send')}</SubmitButton>
      </div>
    </form>
  );
}
