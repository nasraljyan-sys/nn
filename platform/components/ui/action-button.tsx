'use client';

import { useActionState, useState } from 'react';
import { useFormMessages } from '@/components/auth/use-form-messages';
import type { FormState } from '@/lib/errors';
import { Alert } from './alert';
import { Button, type ButtonVariant } from './button';
import { SubmitButton } from './submit-button';

/**
 * A single-button action (revoke, remove, switch off). With `confirm`, the first press
 * only asks; the second button names the action and does it (design system §4.1).
 */
export function ActionButton({
  action,
  hidden,
  label,
  pending,
  variant = 'secondary',
  confirm,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  hidden?: Record<string, string>;
  label: string;
  pending: string;
  variant?: ButtonVariant;
  confirm?: { question: string; yes: string; no: string };
}) {
  const [state, formAction] = useActionState(action, null);
  const [asking, setAsking] = useState(false);
  const { formError } = useFormMessages(state);

  if (confirm && !asking) {
    return (
      <div className="flex flex-col gap-2">
        {formError ? <Alert tone="no">{formError}</Alert> : null}
        <div>
          <Button variant={variant} onClick={() => setAsking(true)}>
            {label}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-2">
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      {Object.entries(hidden ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {confirm ? <p className="text-small font-semibold">{confirm.question}</p> : null}
      <div className="flex flex-wrap gap-2">
        <SubmitButton variant={variant} pendingLabel={pending}>
          {confirm ? confirm.yes : label}
        </SubmitButton>
        {confirm ? (
          <Button variant="text" onClick={() => setAsking(false)}>
            {confirm.no}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
