'use client';

import { useActionState, type ReactNode } from 'react';
import type { FormState } from '@/lib/errors';
import { Alert } from '@/components/ui/alert';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import { useFormMessages } from './use-form-messages';

export interface FieldSpec {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'password';
  autoComplete?: string;
  hint?: string;
  defaultValue?: string;
  readOnly?: boolean;
  /** One-time codes: numeric keyboard, left-to-right. */
  code?: boolean;
  /** Letters and digits typed exactly as given: left-to-right, and the keyboard corrects nothing. */
  plain?: boolean;
}

/**
 * The one form used by every account screen: fields, a single primary button, the error
 * under the field it belongs to, and what was typed kept after an error.
 */
export function AuthForm({
  action,
  fields,
  hidden,
  submit,
  pending,
  successMessage,
  children,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  fields: FieldSpec[];
  hidden?: Record<string, string>;
  submit: string;
  pending: string;
  successMessage?: string;
  children?: ReactNode;
}) {
  const [state, formAction] = useActionState(action, null);
  const { formError, fieldError, valueOf } = useFormMessages(state);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      {formError ? <Alert tone="no">{formError}</Alert> : null}
      {state?.ok && successMessage ? <Alert tone="ok">{successMessage}</Alert> : null}
      {Object.entries(hidden ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {fields.map((field) => (
        <Field
          key={`${field.name}:${valueOf(field.name, field.defaultValue)}`}
          name={field.name}
          label={field.label}
          type={field.type ?? 'text'}
          autoComplete={field.autoComplete}
          hint={field.hint}
          readOnly={field.readOnly}
          defaultValue={valueOf(field.name, field.defaultValue)}
          error={fieldError(field.name)}
          required
          {...(field.type === 'email' || field.type === 'password' || field.code || field.plain ? { dir: 'ltr' as const } : {})}
          {...(field.code ? { inputMode: 'numeric' as const, maxLength: 6, pattern: '[0-9]*' } : {})}
          {...(field.plain ? { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false } : {})}
        />
      ))}
      {children}
      <SubmitButton pendingLabel={pending} className="w-full">
        {submit}
      </SubmitButton>
    </form>
  );
}
