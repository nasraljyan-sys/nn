'use client';

import { useActionState, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import type { FormState } from '@/lib/errors';
import { Alert } from '@/components/ui/alert';
import { buttonClass, type ButtonVariant } from '@/components/ui/button';
import { SelectField, TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';

/**
 * A decision on a clip with its reason, chosen from the list, and an explanation in words
 * (BR-3.5): a change request, a rejection, the client's opinion that it should be rejected.
 * Without `reasons` only the explanation is asked for.
 *
 * It waits for the server as `ReasonDialog` does: refused, it stays open, says why and keeps
 * what was chosen and typed; done, it closes. It cannot be left while the answer is on its way.
 */
export function DecisionDialog({
  trigger,
  tone = 'default',
  triggerVariant = tone === 'danger' ? 'danger' : 'secondary',
  title,
  body,
  reasons,
  reasonLabel,
  reasonPlaceholder,
  noteLabel,
  noteHint,
  noteRequired = true,
  confirm,
  pending,
  cancel,
  action,
  hidden,
}: {
  trigger: string;
  triggerVariant?: ButtonVariant;
  tone?: 'default' | 'danger';
  title: string;
  body?: ReactNode;
  /** The codes that fit the decision (`reasonsFor`), labelled in the reader's language. */
  reasons: { code: string; label: string }[];
  reasonLabel: string;
  reasonPlaceholder: string;
  noteLabel: string;
  /** Who will read the explanation. */
  noteHint?: string;
  noteRequired?: boolean;
  confirm: string;
  pending: string;
  cancel: string;
  /** Reads `reason_code`, `review_note` and the hidden fields. */
  action: (state: FormState, form: FormData) => Promise<FormState>;
  hidden: Record<string, string>;
}) {
  const tc = useTranslations('common');
  const [state, formAction, sending] = useActionState(action, null);
  // A refusal belongs to the attempt it answered: closing the dialog puts it away.
  const [putAway, setPutAway] = useState<FormState>(null);
  const { formError, fieldError } = useAnswer(state === putAway ? null : state, reasons.length > 0 ? ['reason_code', 'review_note'] : ['review_note']);
  // What was chosen and typed stays even then, for whoever opens it again.
  const kept = (name: string): string => (state && !state.ok ? (state.values?.[name] ?? '') : '');
  const form = useFirstError(state);
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    if (state?.ok) dialog.current?.close();
    // The browser lets a second Escape through whatever the page says.
    else if (state && !dialog.current?.open) dialog.current?.showModal();
  }, [state]);

  return (
    <>
      <button type="button" aria-haspopup="dialog" className={buttonClass(triggerVariant)} onClick={() => dialog.current?.showModal()}>
        {trigger}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        onCancel={(event) => {
          if (sending) event.preventDefault();
        }}
        onClose={() => {
          if (!sending) setPutAway(state);
        }}
        className="m-auto w-[min(92vw,480px)] rounded-card bg-surface p-0 text-start text-ink shadow-card backdrop:bg-scrim open:animate-enter"
      >
        <form ref={form} action={formAction} noValidate className="flex flex-col gap-4 p-6">
          <h2 id={`${id}-title`} className="t-h3">
            {title}
          </h2>
          {body ? <div className="text-body flex flex-col gap-3 text-muted">{body}</div> : null}
          {formError ? <Alert tone="no">{formError}</Alert> : null}
          {Object.entries(hidden).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          {reasons.length > 0 ? (
            <SelectField
              key={`reason:${kept('reason_code')}`}
              id={`${id}-reason`}
              name="reason_code"
              label={reasonLabel}
              placeholder={reasonPlaceholder}
              options={reasons.map(({ code, label }) => ({ value: code, label }))}
              required
              defaultValue={kept('reason_code')}
              error={fieldError('reason_code')}
            />
          ) : null}
          <TextAreaField
            key={`note:${kept('review_note')}`}
            id={`${id}-note`}
            name="review_note"
            label={noteLabel}
            hint={noteHint}
            optionalLabel={noteRequired ? undefined : tc('optional')}
            required={noteRequired}
            maxLength={1000}
            defaultValue={kept('review_note')}
            error={fieldError('review_note')}
          />
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" aria-disabled={sending} className={buttonClass('secondary')} onClick={() => (sending ? undefined : dialog.current?.close())}>
              {cancel}
            </button>
            <SubmitButton variant={tone === 'danger' ? 'danger' : 'primary'} pendingLabel={pending}>
              {confirm}
            </SubmitButton>
          </div>
        </form>
      </dialog>
    </>
  );
}
