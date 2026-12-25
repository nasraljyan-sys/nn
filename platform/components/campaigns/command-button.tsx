'use client';

import { useActionState, useEffect, useRef, useState, type ReactNode } from 'react';
import type { FormState } from '@/lib/errors';
import { Alert } from '@/components/ui/alert';
import { Button, type ButtonVariant } from '@/components/ui/button';
import { SubmitButton } from '@/components/ui/submit-button';
import { MissingList } from './missing-list';
import { useAnswer } from './use-answer';

/**
 * A button that runs one command: `ActionButton`, for the commands whose refusal lists what
 * is missing (sending for review, approving, settling). The list is the server's, whatever
 * the page thought before.
 */
export function CommandButton<T = undefined>({
  action,
  hidden,
  label,
  pending,
  variant = 'primary',
  wide = false,
  confirm,
  done,
}: {
  action: (state: Awaited<FormState<T>>, form: FormData) => Promise<FormState<T>>;
  hidden: Record<string, string>;
  label: string;
  pending: string;
  variant?: ButtonVariant;
  /** Fills the width it is given, beside another of the same kind. */
  wide?: boolean;
  /** Asks first; the `yes` button names the act. */
  confirm?: { question: string; yes: string; no: string };
  /** What to say once it is done, for a client component that needs the answer. */
  done?: (answer: Extract<FormState<T>, { ok: true }>) => ReactNode;
}) {
  const [state, formAction] = useActionState<FormState<T>, FormData>(action, null as Awaited<FormState<T>>);
  const [asking, setAsking] = useState(false);
  const { formError, detailWords } = useAnswer(state as Parameters<typeof useAnswer>[0]);
  const question = useRef<HTMLParagraphElement>(null);
  const opener = useRef<HTMLDivElement>(null);
  const asked = useRef(false);

  // The pressed button gives way to the question, and back: focus follows, or a person using
  // the keyboard would be left nowhere.
  useEffect(() => {
    if (asking) {
      asked.current = true;
      question.current?.focus();
    } else if (asked.current) {
      asked.current = false;
      opener.current?.querySelector('button')?.focus();
    }
  }, [asking]);

  const answer = (
    <>
      {formError ? (
        <Alert tone="no">
          {formError}
          <MissingList words={detailWords} />
        </Alert>
      ) : null}
      {state?.ok && done ? <Alert tone="ok">{done(state as Extract<FormState<T>, { ok: true }>)}</Alert> : null}
    </>
  );

  if (confirm && !asking) {
    return (
      <div ref={opener} className="flex flex-col gap-2">
        {answer}
        <div>
          <Button variant={variant} className={wide ? 'w-full' : ''} onClick={() => setAsking(true)}>
            {label}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-2">
      {answer}
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {confirm ? (
        <p ref={question} tabIndex={-1} className="text-small max-w-[60ch] font-semibold">
          {confirm.question}
        </p>
      ) : null}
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
