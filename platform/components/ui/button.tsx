import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'text' | 'danger' | 'ok' | 'ink' | 'on-stage';

const base =
  'text-body inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 text-center leading-snug font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.98] aria-disabled:cursor-not-allowed aria-disabled:opacity-55 aria-disabled:active:scale-100 disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 aria-busy:cursor-progress';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-blue-600 text-surface hover:bg-blue-700 active:bg-blue-700',
  secondary: 'bg-surface text-ink ring-1 ring-line ring-inset hover:bg-line-soft',
  text: 'px-2.5 text-blue-700 hover:bg-blue-100',
  danger: 'bg-surface text-no-fg ring-1 ring-no-fg/35 ring-inset hover:bg-no-bg',
  // Accepting: the one green button, where accepting stands beside refusing.
  ok: 'bg-ok-fg text-surface hover:brightness-110',
  ink: 'bg-ink text-surface hover:bg-ink/88',
  // On a dark surface: white, so it stays the primary action there.
  'on-stage': 'bg-surface text-blue-700 hover:bg-blue-100',
};

/** Class string for anything that should look like a button (a link, for example). */
export function buttonClass(variant: ButtonVariant = 'primary', extra = ''): string {
  return `${base} ${variants[variant]} ${extra}`.trim();
}

/**
 * At least 44px tall, one primary button per area.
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
