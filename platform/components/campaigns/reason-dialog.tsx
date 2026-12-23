'use client';

import { useActionState, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { FormState } from '@/lib/errors';
import { Alert } from '@/components/ui/alert';
import { buttonClass, type ButtonVariant } from '@/components/ui/button';
import { TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { MissingList } from './missing-list';
import { useAnswer, useFirstError } from './use-answer';

/**
 * An act that needs its reason in words: returning, pausing, cancelling, removing, putting on
 * hold. `body` states the effect; the confirm button repeats the verb.
 *
 * Unlike `ConfirmDialog` it waits for the server's answer. Refused, it stays open, says why
 * and keeps what was typed; done, it closes, and the browser returns focus to the button
 * that opened it. It cannot be left while the answer is on its way, so none goes unseen.
 */
export function ReasonDialog({
  trigger,
  tone = 'default',
  triggerVariant = tone === 'danger' ? 'danger' : 'secondary',
  title,
  body,
  reasonLabel,
  reasonHint,
  confirm,
  pending,
  cancel,
  action,
  hidden,
  children,
}: {
  trigger: string;
  triggerVariant?: ButtonVariant;
  title: string;
  body?: ReactNode;
  reasonLabel: string;
  /** Who will read the reason, when somebody else does. */
  reasonHint?: string;
  confirm: string;
  pending: string;
  cancel: string;
  tone?: 'default' | 'danger';
  /** Reads the field `reason` and the hidden fields. */
  action: (state: FormState, form: FormData) => Promise<FormState>;
  hidden: Record<string, string>;
  /** Fields that belong to the act and always hold a valid value, above the reason. */
  children?: ReactNode;
}) {
  const [state, formAction, sending] = useActionState(action, null);
  // A refusal belongs to the attempt it answered: closing the dialog puts it away.
  const [putAway, setPutAway] = useState<FormState>(null);
  const { formError, fieldError, detailWords } = useAnswer(state === putAway ? null : state, ['reason']);
  // What was typed stays even then, for whoever opens it again.
  const typed = state && !state.ok ? (state.values?.reason ?? '') : '';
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
          {formError ? (
            <Alert tone="no">
              {formError}
              <MissingList words={detailWords} />
            </Alert>
          ) : null}
          {Object.entries(hidden).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          {children}
          <TextAreaField
            key={typed}
            id={`${id}-reason`}
            name="reason"
            label={reasonLabel}
            hint={reasonHint}
            required
            maxLength={1000}
            defaultValue={typed}
            error={fieldError('reason')}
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
