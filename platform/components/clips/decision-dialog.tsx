'use client';

import { useActionState, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import type { FormState } from '@/lib/errors';
import { Alert } from '@/components/ui/alert';
import { buttonClass, type ButtonVariant } from '@/components/ui/button';
import { dialogActionsClass, dialogBodyClass, dialogClass } from '@/components/ui/dialog';
import { SelectField, TextAreaField } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { useAnswer, useFirstError } from '@/components/campaigns/use-answer';
import { KeyHint } from './key-hint';

/**
 * A decision on a clip with its reason, chosen from the list, and an explanation in words
 * (BR-3.5): a change request, a rejection, the client's opinion that it should be rejected.
 * Without `reasons` only the explanation is asked for; without `withNote` too it is a question.
 *
 * It waits for the server as `ReasonDialog` does: refused, it stays open, says why and keeps
 * what was chosen and typed; done, it closes. It cannot be left while the answer is on its way.
 */
export function DecisionDialog({
  trigger,
  tone = 'default',
  triggerVariant = tone === 'default' ? 'secondary' : tone,
  triggerClass = '',
  shortcut,
  title,
  body,
  reasons,
  reasonLabel,
  reasonPlaceholder,
  noteLabel,
  noteHint,
  noteRequired = true,
  withNote = true,
  confirm,
  pending,
  cancel,
  action,
  hidden,
}: {
  trigger: string;
  triggerVariant?: ButtonVariant;
  triggerClass?: string;
  /** `ok` accepts, `danger` refuses: the button that opens it and the one that does it say so. */
  tone?: 'default' | 'danger' | 'ok';
  /** The letter that presses the button that opens it, on a page that listens for letters (`ReviewKeys`). */
  shortcut?: string;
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
  /** Off for a decision that needs no words: it only asks whether the person is sure. */
  withNote?: boolean;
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
  const { formError, fieldError } = useAnswer(state === putAway ? null : state, [...(reasons.length > 0 ? ['reason_code'] : []), ...(withNote ? ['review_note'] : [])]);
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
      <button type="button" aria-haspopup="dialog" aria-keyshortcuts={shortcut} className={buttonClass(triggerVariant, triggerClass)} onClick={() => dialog.current?.showModal()}>
        {trigger}
        {shortcut ? <KeyHint letter={shortcut} /> : null}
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
          {withNote ? <TextAreaField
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
          /> : null}
          <div className={dialogActionsClass}>
            <button type="button" aria-disabled={sending} className={buttonClass('secondary')} onClick={() => (sending ? undefined : dialog.current?.close())}>
              {cancel}
            </button>
            <SubmitButton variant={tone === 'default' ? 'primary' : tone} pendingLabel={pending}>
              {confirm}
            </SubmitButton>
          </div>
        </form>
      </dialog>
    </>
  );
}
