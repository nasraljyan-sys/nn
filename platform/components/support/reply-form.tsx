'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { replyTicketAction } from '@/lib/support/actions';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { Alert } from '@/components/ui/alert';
import { TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';

/**
 * The next message of a conversation, at the foot of its surface: on phones and tablets it stays
 * above the bar at the bottom while the messages scroll behind it. The agency may also leave a
 * note that only the team reads.
 */
export function ReplyForm({ ticketId, side, noteOnly = false }: { ticketId: string; side: 'writer' | 'agency'; /** A closed ticket takes notes only. */ noteOnly?: boolean }) {
  const t = useTranslations('support.reply');
  const [state, action] = useActionState(replyTicketAction, null);
  const { formError, fieldError, valueOf } = useAnswer(state, ['words']);
  const form = useFirstError(state);
  const words = valueOf('words');
  const internal = valueOf('internal') === 'on';
  const choosesNote = side === 'agency' && !noteOnly;
  return (
    <form
      ref={form}
      action={action}
      noValidate
      className="group sticky bottom-[calc(60px+env(safe-area-inset-bottom))] z-20 flex min-w-0 flex-col gap-2.5 rounded-b-card border-t border-line bg-surface p-3 md:px-5 md:py-4 lg:static"
    >
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      <input type="hidden" name="ticket_id" value={ticketId} />
      <TextAreaField key={words} name="words" label={t(noteOnly ? 'note' : side)} defaultValue={words} error={fieldError('words')} maxLength={4000} rows={2} className="lg:[&_textarea]:min-h-24" required />
      {noteOnly ? <input type="hidden" name="internal" value="true" /> : null}
      <div className="flex min-w-0 items-center justify-between gap-3">
        {choosesNote ? (
          <label key={String(internal)} className="text-small flex min-h-11 min-w-0 cursor-pointer items-center gap-2.5">
            <input type="checkbox" name="internal" defaultChecked={internal} aria-describedby="reply-internal-hint" className="size-5 shrink-0 accent-blue-600" />
            <span className="font-semibold">{t('internal')}</span>
          </label>
        ) : (
          <span />
        )}
        <SubmitButton pendingLabel={t('sending')} className="shrink-0">
          {t(noteOnly ? 'saveNote' : 'send')}
        </SubmitButton>
      </div>
      {/* On small screens the room goes to the messages: the sentence comes when the box is ticked. */}
      {choosesNote ? (
        <p id="reply-internal-hint" className="text-label -mt-2 text-muted max-lg:hidden max-lg:group-has-[[name=internal]:checked]:block">
          {t('internalHint')}
        </p>
      ) : null}
    </form>
  );
}
