'use client';

import { useActionState } from 'react';
import { useDealForm } from '@/components/admin-campaign-deal/use-deal-form';
import { Field } from '@/components/ui/field';
import { SubmitButton } from '@/components/ui/submit-button';
import type { FormState } from '@/lib/errors';
import { FormAnswer } from './form-answer';

/** Marking money as sent, with the reference it was sent under: a withdrawal or a client's refund. */
export function ReferenceForm({
  action,
  hidden,
  texts,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  hidden: Record<string, string>;
  texts: { label: string; hint: string; submit: string; pending: string };
}) {
  const [state, formAction] = useActionState(action, null);
  const { formError, form, answer, field, keyOf } = useDealForm(state, null, ['reference']);
  return (
    <form ref={form} action={formAction} noValidate className="flex min-w-0 flex-col gap-3">
      <FormAnswer at={answer} error={formError} done={null} />
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Field key={keyOf('reference')} {...field('reference')} label={texts.label} hint={texts.hint} maxLength={120} autoComplete="off" required className="md:max-w-sm" />
      <div>
        <SubmitButton pendingLabel={texts.pending}>{texts.submit}</SubmitButton>
      </div>
    </form>
  );
}
