import type { InputHTMLAttributes, ReactNode } from 'react';

export const inputClass =
  'text-body min-h-11 w-full rounded-control border border-line bg-surface px-4 py-2 text-ink placeholder:text-muted aria-invalid:border-no-fg read-only:bg-line-soft';

/**
 * A labelled input. The label is always above the field; the error sits under it,
 * is linked to it, and says how to fix the problem (design system §4.1, §6).
 */
export function Field({
  label,
  name,
  hint,
  error,
  className = '',
  ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'name'> & {
  label: string;
  name: string;
  hint?: ReactNode;
  error?: string;
}) {
  const id = input.id ?? `field-${name}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-small font-semibold">
        {label}
      </label>
      <input
        {...input}
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={[errorId, hintId].filter(Boolean).join(' ') || undefined}
        className={inputClass}
      />
      {error ? (
        <p id={errorId} className="text-small font-semibold text-no-fg">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="text-label text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** A checkbox with its label, with a touch target of at least 44px. */
export function Check({
  label,
  hint,
  ...input
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="text-small flex min-h-11 cursor-pointer items-start gap-3 py-2">
      <input type="checkbox" {...input} className="mt-1 size-5 shrink-0 accent-blue-600" />
      <span className="flex flex-col">
        <span className="font-semibold">{label}</span>
        {hint ? <span className="text-label text-muted">{hint}</span> : null}
      </span>
    </label>
  );
}
