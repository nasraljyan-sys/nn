'use client';

import { useId, useRef, type ReactNode } from 'react';
import { buttonClass, type ButtonVariant } from './button';
import { dialogActionsClass, dialogBodyClass, dialogClass } from './dialog';
import { SubmitButton } from './submit-button';

/**
 * Asks before an action that matters (design system §4.1). The dialog names the action
 * and its figures in `title` and `children`; its confirm button repeats the verb — never
 * a bare "OK". `tone="danger"` is for actions that cannot be undone.
 *
 * It is the browser's own modal dialog: focus moves in and is kept in, Escape closes it,
 * and focus returns to the button that opened it. Confirming submits `action` with the
 * fields in `fields` (and any inputs placed in `children`).
 */
export function ConfirmDialog({
  trigger,
  triggerVariant = 'secondary',
  title,
  children,
  confirm,
  pending,
  cancel,
  tone = 'normal',
  action,
  fields,
  onConfirm,
}: {
  trigger: ReactNode;
  triggerVariant?: ButtonVariant;
  title: string;
  children?: ReactNode;
  confirm: string;
  pending: string;
  cancel: string;
  tone?: 'normal' | 'danger';
  action?: (form: FormData) => void | Promise<void>;
  /** Hidden values sent with the confirmation. */
  fields?: Record<string, string>;
  /** For dialogs that change nothing on the server (the component gallery). */
  onConfirm?: (form: FormData) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const close = () => dialog.current?.close();

  return (
    <>
      <button type="button" aria-haspopup="dialog" className={buttonClass(triggerVariant)} onClick={() => dialog.current?.showModal()}>
        {trigger}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className={dialogClass}
      >
        <form
          action={
            action
              ? async (form) => {
                  await action(form);
                  close();
                }
              : undefined
          }
          onSubmit={
            action
              ? undefined
              : (event) => {
                  event.preventDefault();
                  onConfirm?.(new FormData(event.currentTarget));
                  close();
                }
          }
          className={dialogBodyClass}
        >
          <h2 id={titleId} className="t-h3">
            {title}
          </h2>
          {children ? <div className="text-body flex flex-col gap-4 text-muted">{children}</div> : null}
          {Object.entries(fields ?? {}).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <div className={dialogActionsClass}>
            <button type="button" className={buttonClass('secondary')} onClick={close}>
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
