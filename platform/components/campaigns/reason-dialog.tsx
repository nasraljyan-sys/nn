'use client';

import type { ReactNode } from 'react';
import { TextAreaField } from '@/components/ui/field';
import { AnswerDialog, type AnswerDialogWords } from './answer-dialog';

/**
 * An act that needs its reason in words: returning, pausing, cancelling, removing, putting on
 * hold. `body` states the effect; the confirm button repeats the verb. The action reads the
 * field `reason` and the hidden fields.
 */
export function ReasonDialog({
  reasonLabel,
  reasonHint,
  children,
  ...dialog
}: AnswerDialogWords & {
  reasonLabel: string;
  /** Who will read the reason, when somebody else does. */
  reasonHint?: string;
  /** Fields that belong to the act and always hold a valid value, above the reason. */
  children?: ReactNode;
}) {
  return (
    <AnswerDialog {...dialog} fields={['reason']}>
      {({ id, typed, fieldError }) => (
        <>
          {children}
          <TextAreaField
            key={typed('reason')}
            id={`${id}-reason`}
            name="reason"
            label={reasonLabel}
            hint={reasonHint}
            required
            maxLength={1000}
            defaultValue={typed('reason')}
            error={fieldError('reason')}
          />
        </>
      )}
    </AnswerDialog>
  );
}
