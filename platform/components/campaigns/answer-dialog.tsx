'use client';

import { useActionState, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { FormState } from '@/lib/errors';
import { Alert } from '@/components/ui/alert';
import { buttonClass, type ButtonVariant } from '@/components/ui/button';
import { dialogActionsClass, dialogBodyClass, dialogClass } from '@/components/ui/dialog';
import { SubmitButton } from '@/components/ui/submit-button';
import { MissingList } from './missing-list';
import { useAnswer, useFirstError } from './use-answer';

/** What every dialog of this kind is given: its button, its words and its command. */
export interface AnswerDialogWords {
  trigger: string;
  triggerVariant?: ButtonVariant;
  title: string;
  body?: ReactNode;
  confirm: string;
  pending: string;
  cancel: string;
  tone?: 'default' | 'danger';
  action: (state: FormState, form: FormData) => Promise<FormState>;
  hidden: Record<string, string>;
}

/** What its fields need: names for them, what was typed in a refused attempt, and what is wrong with it. */
export interface AnswerFields {
  id: string;
  typed: (name: string) => string;
  fieldError: (name: string) => string | undefined;
}

/**
 * A question whose answer needs words, sent to the server from where it was asked.
 *
 * Unlike `ConfirmDialog` it waits for the server's answer. Refused, it stays open, says why
 * and keeps what was typed; done, it closes, and the browser returns focus to the button
 * that opened it. It cannot be left while the answer is on its way, so none goes unseen.
 */
export function AnswerDialog({
  trigger,
  tone = 'default',
  triggerVariant = tone === 'danger' ? 'danger' : 'secondary',
  title,
  body,
  confirm,
  pending,
  cancel,
  action,
  hidden,
  fields,
  children,
}: AnswerDialogWords & {
  /** The names of the fields it shows. */
  fields: readonly string[];
  children: (answer: AnswerFields) => ReactNode;
}) {
  const [state, formAction, sending] = useActionState(action, null);
  // A refusal belongs to the attempt it answered: closing the dialog puts it away.
  const [putAway, setPutAway] = useState<FormState>(null);
  const { formError, fieldError, detailWords } = useAnswer(state === putAway ? null : state, fields);
  // What was typed stays even then, for whoever opens it again.
  const typed = (name: string) => (state && !state.ok ? (state.values?.[name] ?? '') : '');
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
        className={dialogClass}
      >
        <form ref={form} action={formAction} noValidate className={dialogBodyClass}>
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
          {children({ id, typed, fieldError })}
          <div className={dialogActionsClass}>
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
