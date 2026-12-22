import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'text' | 'danger' | 'on-stage';

const base =
  'text-small inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 font-semibold transition-colors duration-100 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 disabled:cursor-not-allowed disabled:opacity-60 aria-busy:cursor-progress';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-blue-600 text-surface hover:bg-blue-700 active:bg-blue-700',
  secondary: 'border border-line bg-surface text-ink hover:border-blue-300 active:bg-blue-100',
  text: 'px-2 text-blue-700 underline-offset-4 hover:underline active:text-ink',
  danger: 'border border-no-fg bg-surface text-no-fg hover:bg-no-bg active:bg-no-bg',
  // The one button allowed on the blue stage: white, so it stays the primary action there.
  'on-stage': 'bg-surface text-blue-700 hover:bg-blue-100 active:bg-blue-100',
};

/** Class string for anything that should look like a button (a link, for example). */
export function buttonClass(variant: ButtonVariant = 'primary', extra = ''): string {
  return `${base} ${variants[variant]} ${extra}`.trim();
}

/**
 * Design system §4.1: at least 44px tall, one primary button per area.
 * States: normal, hover, pressed, focus (the global amber ring), disabled, and loading —
 * a loading button keeps its place and width, says what it is doing, and ignores clicks.
 */
export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  loading = false,
  loadingLabel,
  children,
  onClick,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean; loadingLabel?: string }) {
  return (
    <button
      // While loading it is a plain button with no handler, so it neither submits nor acts.
      type={loading ? 'button' : type}
      className={buttonClass(variant, className)}
      aria-busy={loading || undefined}
      aria-disabled={loading || props['aria-disabled'] || undefined}
      onClick={loading ? undefined : onClick}
      {...props}
    >
      {loading ? (
        <>
          <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-current" />
          {loadingLabel ?? children}
        </>
      ) : (
        children
      )}
    </button>
  );
}
