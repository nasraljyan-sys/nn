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
      {/* The button stands beside the box, under the height of the box's own label. */}
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-2 md:max-w-sm">
        <Field key={keyOf('reference')} {...field('reference')} label={texts.label} hint={texts.hint} maxLength={120} autoComplete="off" required className="min-w-0" />
        <div className="pt-[28px]">
          <SubmitButton pendingLabel={texts.pending}>{texts.submit}</SubmitButton>
        </div>
      </div>
    </form>
  );
}
