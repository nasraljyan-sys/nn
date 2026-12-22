'use client';

import type { ReactNode } from 'react';
import { buttonClass, type ButtonVariant } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast, type ToastTone } from '@/components/ui/toast';

/** A button that shows a toast — for the component gallery. */
export function ToastButton({ tone, message, children }: { tone: ToastTone; message: string; children: ReactNode }) {
  const toast = useToast();
  return (
    <button type="button" className={buttonClass('secondary')} onClick={() => toast(tone, message)}>
      {children}
    </button>
  );
}

/**
 * A confirm dialog that changes nothing: confirming only says so. Used by the gallery and
 * the admin model, which show how a decision is asked for without carrying one out.
 */
export function DemoConfirm({
  trigger,
  triggerVariant,
  title,
  confirm,
  cancel,
  tone,
  doneMessage,
  children,
}: {
  trigger: string;
  triggerVariant?: ButtonVariant;
  title: string;
  confirm: string;
  cancel: string;
  tone?: 'normal' | 'danger';
  doneMessage: string;
  children?: ReactNode;
}) {
  const toast = useToast();
  return (
    <ConfirmDialog
      trigger={trigger}
      triggerVariant={triggerVariant}
      title={title}
      confirm={confirm}
      pending={confirm}
      cancel={cancel}
      tone={tone}
      onConfirm={() => toast('info', doneMessage)}
    >
      {children}
    </ConfirmDialog>
  );
}
