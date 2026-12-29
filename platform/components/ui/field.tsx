import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { Icon } from './icon';

// 16px on phones: below that, iOS zooms the page when a field takes the focus.
export const inputClass =
  'min-h-11 w-full rounded-control bg-surface px-3.5 py-2 text-[16px] leading-normal text-ink ring-1 ring-line ring-inset placeholder:text-muted hover:ring-muted/45 aria-invalid:ring-no-fg disabled:cursor-not-allowed disabled:bg-line-soft disabled:text-muted md:text-[15px]';

interface Common {
  label: string;
  name: string;
  hint?: ReactNode;
  error?: string;
  /** Shown after the label for fields that may be left empty. */
  optionalLabel?: string;
}

/**
 * The frame every field shares: the label above, the error under the control (linked to it,
 * and saying how to fix the problem), then the hint (design system §4.1, §6).
 */
function Frame({
  id,
  label,
  hint,
  error,
  optionalLabel,
  className = '',
  children,
}: Omit<Common, 'name'> & { id: string; className?: string; children: ReactNode }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-small font-semibold">
        {label}
        {/* The space matters: without it Arabic joins the label's last letter to the next word. */}
        {optionalLabel ? (
          <>
            {' '}
            <span className="text-label ms-1 font-normal text-muted">{optionalLabel}</span>
          </>
        ) : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-label font-semibold text-no-fg">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={`${id}-hint`} className="text-label text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function describedBy(id: string, error?: string, hint?: ReactNode): string | undefined {
  return [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(' ') || undefined;
}

/** Text, email, password, number, URL and date fields — the `type` decides. */
export function Field({
  label,
  name,
  hint,
  error,
  optionalLabel,
  className = '',
  ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'name'> & Common) {
  const id = input.id ?? `field-${name}`;
  // Addresses, links, numbers and dates read left to right in both languages, and stand under
  // their label in Arabic. A text written in English keeps its own side.
  const ltr = ['email', 'password', 'url', 'number', 'tel', 'date'].includes(input.type ?? 'text') || (input.dir === 'ltr' && input.lang !== 'en');
  return (
    <Frame id={id} label={label} hint={hint} error={error} optionalLabel={optionalLabel} className={className}>
      <input
        {...(ltr ? { dir: 'ltr' as const } : {})}
        {...input}
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`${inputClass} read-only:bg-line-soft ${ltr ? 'rtl:text-end' : ''}`}
      />
    </Frame>
  );
}

/** An amount of money: digits and a decimal point, with the currency shown beside the box. */
export function AmountField({
  label,
  name,
  hint,
  error,
  optionalLabel,
  currency,
  className = '',
  ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'name' | 'type'> & Common & { currency: string }) {
  const id = input.id ?? `field-${name}`;
  return (
    <Frame id={id} label={label} hint={hint} error={error} optionalLabel={optionalLabel} className={className}>
      <div className="flex items-stretch gap-2">
        <input
          inputMode="decimal"
          autoComplete="off"
          {...input}
          dir="ltr"
          type="text"
          id={id}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={`num ${inputClass} rtl:text-end`}
        />
        <span className="text-small flex min-w-14 items-center justify-center rounded-control bg-line-soft px-3 font-semibold text-muted">
          {currency}
        </span>
      </div>
    </Frame>
  );
}

export function SelectField({
  label,
  name,
  hint,
  error,
  optionalLabel,
  placeholder,
  options,
  className = '',
  ...select
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, 'name'> &
  Common & { placeholder?: string; options: Array<{ value: string; label: string }> }) {
  const id = select.id ?? `field-${name}`;
  return (
    <Frame id={id} label={label} hint={hint} error={error} optionalLabel={optionalLabel} className={className}>
      <span className="relative block">
        <select
          {...select}
          id={id}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          className={`${inputClass} appearance-none pe-10`}
        >
          {placeholder ? <option value="">{placeholder}</option> : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Icon name="chevron" className="pointer-events-none absolute inset-y-0 end-3 my-auto size-[18px] text-muted" />
      </span>
    </Frame>
  );
}

export function TextAreaField({
  label,
  name,
  hint,
  error,
  optionalLabel,
  className = '',
  rows = 4,
  ...area
}: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'name'> & Common) {
  const id = area.id ?? `field-${name}`;
  return (
    <Frame id={id} label={label} hint={hint} error={error} optionalLabel={optionalLabel} className={className}>
      <textarea
        {...area}
        rows={rows}
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={`${inputClass} resize-y`}
      />
    </Frame>
  );
}

/**
 * Choosing a file. The browser's own control is kept — it is the one people and assistive
 * tools already know — inside a dashed frame that says what is accepted.
 */
export function FileField({
  label,
  name,
  hint,
  error,
  optionalLabel,
  className = '',
  ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'name' | 'type'> & Common) {
  const id = input.id ?? `field-${name}`;
  return (
    <Frame id={id} label={label} hint={hint} error={error} optionalLabel={optionalLabel} className={className}>
      <input
        {...input}
        type="file"
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className="text-small min-h-11 w-full cursor-pointer rounded-control border border-dashed border-blue-300 bg-surface p-2.5 text-muted file:me-3 file:min-h-9 file:cursor-pointer file:rounded-chip file:border-0 file:bg-blue-100 file:px-3 file:font-semibold file:text-blue-700 hover:border-blue-600 aria-invalid:border-no-fg disabled:cursor-not-allowed disabled:bg-line-soft"
      />
    </Frame>
  );
}

/** A checkbox with its label, with a touch target of at least 44px. */
export function Check({
  label,
  hint,
  error,
  ...input
}: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; hint?: string; error?: string }) {
  const errorId = error && input.name ? `check-${input.name}-error` : undefined;
  return (
    <div className="flex flex-col">
      <label className="text-small flex min-h-11 cursor-pointer items-start gap-3 py-2">
        <input
          type="checkbox"
          {...input}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          className="mt-1 size-5 shrink-0 accent-blue-600"
        />
        <span className="flex flex-col">
          <span className="font-semibold">{label}</span>
          {hint ? <span className="text-label text-muted">{hint}</span> : null}
        </span>
      </label>
      {error ? (
        <p id={errorId} className="text-small font-semibold text-no-fg">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Several checkboxes or radios that answer one question. */
export function ChoiceGroup({
  legend,
  hint,
  error,
  name,
  children,
}: {
  legend: string;
  hint?: string;
  error?: string;
  name: string;
  children: ReactNode;
}) {
  const id = `group-${name}`;
  return (
    <fieldset aria-describedby={describedBy(id, error, hint)} className="flex flex-col gap-1.5">
      <legend className="text-small font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-x-6">{children}</div>
      {error ? (
        <p id={`${id}-error`} className="text-label font-semibold text-no-fg">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={`${id}-hint`} className="text-label text-muted">
          {hint}
        </p>
      ) : null}
    </fieldset>
  );
}
