import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'text' | 'danger';

const base =
  'text-small inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-5 font-semibold transition-colors duration-100 aria-disabled:cursor-not-allowed aria-disabled:opacity-60';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-blue-600 text-surface hover:bg-blue-700 active:bg-blue-700',
  secondary: 'border border-line bg-surface text-ink hover:border-blue-300',
  text: 'px-2 text-blue-700 underline-offset-4 hover:underline',
  danger: 'border border-no-fg bg-surface text-no-fg hover:bg-no-bg',
};

/** Class string for anything that should look like a button (a link, for example). */
export function buttonClass(variant: ButtonVariant = 'primary', extra = ''): string {
  return `${base} ${variants[variant]} ${extra}`.trim();
}

/** Design system §4.1: at least 44px tall, one primary button per area. */
export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}
