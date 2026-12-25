'use client';

import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { wideDialogClass, dialogClass } from '@/components/ui/dialog';
import { useApp } from './app';
import { css } from './css';
import { formatStamp, PLATFORM, type CampaignStatus, type ClipStatus, type Platform } from './data';
import { Icon, PlatformIcon, type IconName } from './icons';
import { formatAmount, formatCount } from './rules';

/* The small parts the homepage repeats. The dashboards have their own, wired to real records; these take the demo data above. */

export const cx = (...v: (string | false | null | undefined)[]) => v.filter(Boolean).join(' ');

export function IconButton({ icon, label, className = '', size = 20, ...rest }: { icon: IconName; label: string; size?: number } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'>) {
  return (
    <button type="button" aria-label={label} title={label} className={cx('inline-flex size-11 items-center justify-center rounded-control transition-colors duration-150 hover:bg-line-soft', className)} {...rest}>
      <Icon name={icon} size={size} />
    </button>
  );
}

/** An amount in SAR from whole halalas. `sim` adds the mark that simulated money carries. */
export function Money({ v, className = '', sim = false }: { v: number; className?: string; sim?: boolean }) {
  const { t } = useApp();
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5">
      <span className="inline-flex items-baseline gap-x-1.5 whitespace-nowrap">
        <span className={cx('fig', className)}>{formatAmount(v)}</span>
        <span className="text-[0.78em] font-medium">{t('parts.sar')}</span>
      </span>
      {sim && <Tag>{t('parts.simulated')}</Tag>}
    </span>
  );
}
export function Count({ v, className = '' }: { v: number; className?: string }) {
  return <span className={cx('fig', className)}>{formatCount(v)}</span>;
}

export function Tag({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={cx('text-micro inline-flex items-center rounded-chip px-1.5 py-0.5 leading-none font-semibold whitespace-nowrap ring-1 ring-current/30 ring-inset', className)}>{children}</span>;
}
export function DemoTag({ className = '' }: { className?: string }) {
  const { t } = useApp();
  return <Tag className={className}>{t('parts.demoData')}</Tag>;
}

export type Tone = 'ok' | 'wait' | 'no' | 'info' | 'mute';
const tones: Record<Tone, string> = {
  ok: 'bg-ok-bg text-ok-fg',
  wait: 'bg-wait-bg text-wait-fg',
  no: 'bg-no-bg text-no-fg',
  info: 'bg-info-bg text-info-fg',
  mute: 'bg-mute-bg text-mute-fg',
};
export function Badge({ tone, children, className = '' }: { tone: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cx('text-micro inline-flex h-6 items-center gap-1.5 rounded-chip px-2 font-semibold whitespace-nowrap', tones[tone], className)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {children}
    </span>
  );
}
export function ClipStatusBadge({ s, className }: { s: ClipStatus; className?: string }) {
  const { t } = useApp();
  const look: Record<ClipStatus, [Tone, string]> = {
    approved: ['ok', t('parts.accepted')],
    review: ['wait', t('parts.underReview')],
    changes: ['info', t('parts.needsEdit')],
    rejected: ['no', t('parts.rejected')],
  };
  return <Badge tone={look[s][0]} className={className}>{look[s][1]}</Badge>;
}
export function CampaignStatusBadge({ s, className }: { s: CampaignStatus; className?: string }) {
  const { t } = useApp();
  return s === 'settled' ? <Badge tone="mute" className={className}>{t('parts.settled')}</Badge> : <Badge tone="ok" className={className}>{t('parts.active')}</Badge>;
}

export function PlatformTag({ name, className = '', withName = true }: { name: Platform; className?: string; withName?: boolean }) {
  const { t } = useApp();
  return (
    <span className={cx('inline-flex items-center gap-1.5', className)}>
      <PlatformIcon name={name} size={14} />
      <span className={withName ? undefined : 'sr-only'}>{t(PLATFORM[name])}</span>
    </span>
  );
}

/** Where a view count came from and when it was read (BR-4.6). Always shown beside the count it belongs to. */
export function SourceTag({ source, at, className = '' }: { source: 'platform' | 'manual'; at?: string; className?: string }) {
  const { t, lang } = useApp();
  return (
    <span className={cx('text-micro inline-flex items-center gap-1 text-muted', className)}>
      <Icon name={source === 'platform' ? 'link' : 'pencil'} size={13} />
      <span>
        {source === 'platform' ? t('parts.readPlatform') : t('parts.enteredHandProof')}
        {at && (
          <>
            {t('parts.text')}
            <span className="whitespace-nowrap">{formatStamp(at, lang)}</span>
          </>
        )}
      </span>
    </span>
  );
}

/** The three parts of a budget: spent, held for review, left. */
export function BudgetBar({ spent, reserved, budget, onBlue = false, className = '' }: { spent: number; reserved: number; budget: number; onBlue?: boolean; className?: string }) {
  const { t } = useApp();
  const a = budget ? (spent / budget) * 100 : 0;
  const b = budget ? (reserved / budget) * 100 : 0;
  return (
    <div
      role="img"
      aria-label={t('parts.spentHeldReviewRemaining', { a: Math.round(a), b: Math.round(b), b2: Math.round(100 - a - b) })}
      className={cx('flex h-2.5 gap-0.5 overflow-hidden rounded-full', onBlue ? 'bg-surface/22' : 'bg-line', className)}
    >
      <span className={cx('h-full rounded-s-full', onBlue ? 'bg-surface' : 'bg-blue-600')} ref={css({ width: `${Math.max(a, spent ? 1.5 : 0)}%` })} />
      <span className="h-full bg-blue-300" ref={css({ width: `${Math.max(b, reserved ? 1.5 : 0)}%` })} />
    </div>
  );
}

/** Two or three choices side by side, one of them pressed. */
export function Segmented<V extends string>({ value, onChange, options, label, className = '', onDark = false }: { value: V; onChange: (v: V) => void; options: { v: V; label: ReactNode }[]; label: string; className?: string; onDark?: boolean }) {
  return (
    <div role="group" aria-label={label} className={cx('inline-flex rounded-control p-1', onDark ? 'bg-surface/12' : 'bg-line-soft', className)}>
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          aria-pressed={o.v === value}
          onClick={() => onChange(o.v)}
          className={cx(
            'text-small inline-flex min-h-9 items-center justify-center gap-2 rounded-[7px] px-3.5 font-semibold transition-[background-color,color,box-shadow] duration-150',
            o.v === value ? 'bg-surface text-ink shadow-card' : onDark ? 'text-blue-on hover:text-surface' : 'text-muted hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * The browser's own modal dialog, opened by the state of the part that owns it: a sheet at the
 * bottom of a phone, a window on wider screens. Its content exists only while it is open. The
 * rest of the page hears `laqta-modal`, so clips and smooth scrolling pause behind it. Open it in a
 * `startTransition`: the press is answered first, whatever the content takes to draw.
 */
export function Dialog({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const { t } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    dialog.showModal();
    dispatchEvent(new CustomEvent('laqta-modal', { detail: true }));
    return () => {
      dialog.close();
      dispatchEvent(new CustomEvent('laqta-modal', { detail: false }));
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      data-lenis-prevent
      onClose={(event) => event.target === ref.current && onClose()}
      onClick={(event) => event.target === ref.current && onClose()}
      className={wide ? wideDialogClass : dialogClass}
    >
      {open && (
        <div>
          <header className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-line-soft bg-surface py-1.5 ps-5 pe-2">
            <h2 id={id} className="t-h3">{title}</h2>
            <IconButton icon="close" label={t('parts.close')} onClick={onClose} />
          </header>
          <div className="p-5">{children}</div>
        </div>
      )}
    </dialog>
  );
}
