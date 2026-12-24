import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '@/app/state';
import { formatStamp, PLATFORM, type CampaignStatus, type ClipStatus, type Platform } from '@/data/demo';
import { formatAmount, formatCount } from '@/data/rules';
import { Icon, PlatformIcon, type IconName } from './icons';

export const cx = (...v: (string | false | null | undefined)[]) => v.filter(Boolean).join(' ');

/* ── Buttons ─────────────────────────────────────────────────────────────── */
type Variant = 'primary' | 'secondary' | 'ghost' | 'white' | 'outlineWhite' | 'ok' | 'danger' | 'ink';
const variant: Record<Variant, string> = {
  primary: 'bg-blue-600 text-surface hover:bg-blue-700',
  secondary: 'bg-surface text-ink ring-1 ring-inset ring-line hover:bg-line-soft',
  ghost: 'text-blue-700 hover:bg-blue-100',
  white: 'bg-surface text-blue-700 hover:bg-blue-100',
  outlineWhite: 'text-surface ring-1 ring-inset ring-surface/55 hover:bg-surface/12',
  ok: 'bg-ok-fg text-surface hover:brightness-110',
  danger: 'bg-surface text-no-fg ring-1 ring-inset ring-no-fg/35 hover:bg-no-bg',
  ink: 'bg-ink text-surface hover:bg-ink/88',
};
const size = { sm: 'h-9 px-3 text-small rounded-[8px]', md: 'h-11 px-4 text-[15px] rounded-control', lg: 'h-13 px-6 text-[17px] rounded-control' };
export const buttonClass = (v: Variant = 'primary', s: keyof typeof size = 'md', extra = '') =>
  cx('inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[background-color,transform,filter] duration-150 active:scale-[0.97] disabled:opacity-45 disabled:active:scale-100', variant[v], size[s], extra);
export function Button({ v = 'primary', s = 'md', icon, iconEnd, className = '', children, ...rest }: { v?: Variant; s?: keyof typeof size; icon?: IconName; iconEnd?: IconName } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={buttonClass(v, s, className)} {...rest}>
      {icon && <Icon name={icon} size={s === 'sm' ? 16 : 18} />}
      {children}
      {iconEnd && <Icon name={iconEnd} size={s === 'sm' ? 16 : 18} />}
    </button>
  );
}
export function IconButton({ icon, label, className = '', size: px = 20, ...rest }: { icon: IconName; label: string; size?: number } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'>) {
  return <button type="button" aria-label={label} title={label} className={cx('inline-flex size-11 items-center justify-center rounded-control transition-colors duration-150 hover:bg-line-soft', className)} {...rest}><Icon name={icon} size={px} /></button>;
}

/* ── Figures ─────────────────────────────────────────────────────────────── */
/** Amount in SAR from whole halalas. `sim` adds the «محاكاة» mark required on simulated money. */
export function Money({ v, className = '', sim = false }: { v: number; className?: string; sim?: boolean }) {
  const { t } = useApp();
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5">
      <span className="inline-flex items-baseline gap-x-1.5 whitespace-nowrap"><span className={cx('fig', className)}>{formatAmount(v)}</span><span className="text-[0.78em] font-medium">{t('ر.س', 'SAR')}</span></span>
      {sim && <Tag>{t('محاكاة', 'Simulated')}</Tag>}
    </span>
  );
}
export function Count({ v, className = '' }: { v: number; className?: string }) {
  return <span className={cx('fig', className)}>{formatCount(v)}</span>;
}
export function Percent({ v, className = '' }: { v: number; className?: string }) {
  return <span className={cx('fig', className)}>{Math.round(v)}%</span>;
}

/* ── Labels ──────────────────────────────────────────────────────────────── */
export function Tag({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center rounded-chip px-1.5 py-0.5 text-[11px] font-semibold leading-none ring-1 ring-inset ring-current/30', className)}>{children}</span>;
}
export function DemoTag({ className = '' }: { className?: string }) {
  const { t } = useApp();
  return <Tag className={className}>{t('بيانات تجريبية', 'Demo data')}</Tag>;
}
export type Tone = 'ok' | 'wait' | 'no' | 'info' | 'mute';
const tone: Record<Tone, string> = { ok: 'bg-ok-bg text-ok-fg', wait: 'bg-wait-bg text-wait-fg', no: 'bg-no-bg text-no-fg', info: 'bg-info-bg text-info-fg', mute: 'bg-mute-bg text-mute-fg' };
export function Badge({ tone: k, children, className = '' }: { tone: Tone; children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-chip px-2 text-micro font-semibold', tone[k], className)}><span className="size-1.5 rounded-full bg-current" aria-hidden="true" />{children}</span>;
}
export function ClipStatusBadge({ s, className }: { s: ClipStatus; className?: string }) {
  const { t } = useApp();
  const m: Record<ClipStatus, [Tone, string]> = { approved: ['ok', t('مقبول', 'Accepted')], review: ['wait', t('قيد المراجعة', 'Under review')], changes: ['info', t('بحاجة لتعديل', 'Needs an edit')], rejected: ['no', t('مرفوض', 'Rejected')] };
  return <Badge tone={m[s][0]} className={className}>{m[s][1]}</Badge>;
}
export function CampaignStatusBadge({ s, className }: { s: CampaignStatus; className?: string }) {
  const { t } = useApp();
  const m: Record<CampaignStatus, [Tone, string]> = { active: ['ok', t('نشطة', 'Active')], paused: ['wait', t('متوقفة مؤقتاً', 'Paused')], review: ['info', t('قيد المراجعة', 'Under review')], draft: ['mute', t('مسودة', 'Draft')], settled: ['mute', t('مسوّاة مالياً', 'Settled')] };
  return <Badge tone={m[s][0]} className={className}>{m[s][1]}</Badge>;
}
export function PlatformTag({ name, className = '', withName = true }: { name: Platform; className?: string; withName?: boolean }) {
  const { p } = useApp();
  return <span className={cx('inline-flex items-center gap-1.5', className)}><PlatformIcon name={name} size={14} />{withName ? <span>{p(PLATFORM[name])}</span> : <span className="sr-only">{p(PLATFORM[name])}</span>}</span>;
}
/** Where a view count came from and when it was read (BR-4.6). Always shown beside the count it belongs to. */
export function SourceTag({ source, at, className = '' }: { source: 'platform' | 'manual'; at?: string; className?: string }) {
  const { t, lang } = useApp();
  return <span className={cx('inline-flex items-center gap-1 text-micro text-muted', className)}><Icon name={source === 'platform' ? 'link' : 'edit'} size={13} className="shrink-0" /><span>{source === 'platform' ? t('قراءة من المنصة', 'Read from the platform') : t('إدخال يدوي بإثبات', 'Entered by hand, with proof')}{at && <>{t('، ', ', ')}<span className="whitespace-nowrap">{formatStamp(at, lang)}</span></>}</span></span>;
}

/* ── Budget bar: spent, held for review, remaining ───────────────────────── */
export function BudgetBar({ spent, reserved, budget, onBlue = false, className = '' }: { spent: number; reserved: number; budget: number; onBlue?: boolean; className?: string }) {
  const { t } = useApp();
  const a = budget ? (spent / budget) * 100 : 0;
  const b = budget ? (reserved / budget) * 100 : 0;
  const label = t(`مصروف ${Math.round(a)}٪، محجوز للمراجعة ${Math.round(b)}٪، متبقٍ ${Math.round(100 - a - b)}٪`, `Spent ${Math.round(a)}%, held for review ${Math.round(b)}%, remaining ${Math.round(100 - a - b)}%`);
  return (
    <div role="img" aria-label={label} className={cx('flex h-2.5 gap-0.5 overflow-hidden rounded-full', onBlue ? 'bg-surface/22' : 'bg-line', className)}>
      <span className={cx('h-full rounded-s-full transition-[width] duration-500 ease-out-soft', onBlue ? 'bg-surface' : 'bg-blue-600')} style={{ width: `${Math.max(a, spent ? 1.5 : 0)}%` }} />
      <span className={cx('h-full transition-[width] duration-500 ease-out-soft', onBlue ? 'bg-blue-300' : 'bg-blue-300')} style={{ width: `${Math.max(b, reserved ? 1.5 : 0)}%` }} />
    </div>
  );
}

/* ── Segmented control and filter chips ──────────────────────────────────── */
export function Segmented<V extends string>({ value, onChange, options, label, className = '', onDark = false }: { value: V; onChange: (v: V) => void; options: { v: V; label: ReactNode }[]; label: string; className?: string; onDark?: boolean }) {
  return (
    <div role="group" aria-label={label} className={cx('inline-flex rounded-control p-1', onDark ? 'bg-surface/12' : 'bg-line-soft', className)}>
      {options.map((o) => (
        <button key={o.v} type="button" aria-pressed={o.v === value} onClick={() => onChange(o.v)}
          className={cx('inline-flex min-h-9 items-center justify-center gap-2 rounded-[7px] px-3.5 text-small font-semibold transition-[background-color,color,box-shadow] duration-150',
            o.v === value ? 'bg-surface text-ink shadow-card' : onDark ? 'text-blue-on hover:text-surface' : 'text-muted hover:text-ink')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
export function FilterChip({ on, onClick, children, onDark = false }: { on: boolean; onClick: () => void; children: ReactNode; onDark?: boolean }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cx('inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-control px-3.5 text-small font-semibold transition-colors duration-150',
        onDark ? (on ? 'bg-surface text-ink' : 'bg-surface/10 text-blue-on hover:bg-surface/18') : on ? 'bg-ink text-surface' : 'bg-surface text-muted ring-1 ring-inset ring-line hover:text-ink')}>
      {children}
    </button>
  );
}

/* ── Fields ──────────────────────────────────────────────────────────────── */
const field = 'w-full rounded-control bg-surface px-3.5 text-[15px] text-ink ring-1 ring-inset ring-line placeholder:text-muted/70 hover:ring-muted/40 aria-invalid:ring-no-fg';
export function Field({ label, hint, error, children }: { label: string; hint?: ReactNode; error?: string; children: (ids: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode }) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-small font-semibold">{label}</label>
      {children({ id, ...(note ? { 'aria-describedby': `${id}-n` } : {}), ...(error ? { 'aria-invalid': true } : {}) })}
      {note && <p id={`${id}-n`} className={cx('text-micro', error ? 'font-semibold text-no-fg' : 'text-muted')}>{note}</p>}
    </div>
  );
}
export function Input({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) { return <input className={cx(field, 'h-11', className)} {...rest} />; }
export function Textarea({ className = '', ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea className={cx(field, 'min-h-24 py-2.5', className)} {...rest} />; }
export function Select({ className = '', children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <span className="relative block"><select className={cx(field, 'h-11 appearance-none pe-10', className)} {...rest}>{children}</select><Icon name="down" size={18} className="pointer-events-none absolute inset-y-0 end-3 my-auto text-muted" /></span>;
}

/* ── Surfaces ────────────────────────────────────────────────────────────── */
export function Panel({ title, action, children, className = '', pad = true, id }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean; id?: string }) {
  return (
    <section id={id} className={cx('min-w-0 rounded-card bg-surface ring-1 ring-line', className)}>
      {title && <header className="flex min-h-13 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 pt-3 pb-1 md:px-5"><h2 className="d-4">{title}</h2>{action}</header>}
      <div className={pad ? 'p-4 md:p-5' : ''}>{children}</div>
    </section>
  );
}
export function Empty({ icon = 'inbox', title, body, action }: { icon?: IconName; title: string; body: string; action?: ReactNode }) {
  return <div className="grid justify-items-center gap-2 px-6 py-12 text-center"><Icon name={icon} size={28} className="text-blue-600" /><p className="d-4 mt-1">{title}</p><p className="max-w-[42ch] text-small text-muted">{body}</p>{action && <div className="mt-2">{action}</div>}</div>;
}
export function Skeleton({ className = '' }: { className?: string }) { return <span aria-hidden="true" className={cx('block rounded-control bg-line-soft', className)} />; }

/* ── Dialog: a centred window on wide screens, a bottom sheet on phones ──── */
export function Dialog({ open, onClose, title, children, wide = false, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; footer?: ReactNode }) {
  const { t } = useApp();
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const box = ref.current;
    const focusables = () => [...(box?.querySelectorAll<HTMLElement>('button,a[href],input,select,textarea,[tabindex]:not([tabindex="-1"])') ?? [])].filter((e) => !e.hasAttribute('disabled') && e.offsetParent !== null);
    (box?.querySelector<HTMLElement>('[data-autofocus]') ?? box)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); close.current(); }
      if (e.key !== 'Tab') return;
      const all = focusables(); const first = all[0], last = all[all.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    dispatchEvent(new CustomEvent('laqta-modal', { detail: true }));
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.documentElement.style.overflow = overflow;
      dispatchEvent(new CustomEvent('laqta-modal', { detail: false }));
      before?.focus?.();
    };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center md:items-center md:p-6" data-lenis-prevent>
      <div className="absolute inset-0 animate-fade bg-scrim" onClick={onClose} aria-hidden="true" />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}
        className={cx('relative flex max-h-[92svh] w-full animate-sheet flex-col overflow-hidden rounded-t-stage bg-surface shadow-float outline-none md:rounded-stage', wide ? 'md:max-w-[940px]' : 'md:max-w-[520px]')}>
        <header className="flex items-center justify-between gap-3 border-b border-line-soft ps-5 pe-2 py-1.5"><h2 id={id} className="d-3">{title}</h2><IconButton icon="x" label={t('إغلاق', 'Close')} onClick={onClose} /></header>
        <div className="min-h-0 flex-1 overflow-y-auto p-5 -outline-offset-2" ref={(el) => { /* long text with nothing to focus still scrolls by keyboard */ if (el) el.tabIndex = el.scrollHeight > el.clientHeight && !el.querySelector('a[href],button,input,select,textarea') ? 0 : -1; }}>{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line-soft p-4">{footer}</footer>}
      </div>
    </div>, document.body);
}

/* ── Toast: one short confirmation, announced ────────────────────────────── */
export function toast(text: string, preview = false) { dispatchEvent(new CustomEvent('laqta-toast', { detail: { text, preview } })); }
export function ToastHost() {
  const [msg, setMsg] = useState<{ text: string; preview: boolean; n: number } | null>(null);
  const { t } = useApp();
  useEffect(() => {
    let timer = 0, shownAt = 0;
    const on = (e: Event) => { clearTimeout(timer); shownAt = Date.now(); setMsg({ ...(e as CustomEvent<{ text: string; preview: boolean }>).detail, n: Date.now() }); timer = window.setTimeout(() => setMsg(null), 4200); };
    // It belongs to the screen it came from: leaving that screen, or opening a dialog, clears it.
    const off = () => { clearTimeout(timer); setMsg(null); };
    const left = () => { if (Date.now() - shownAt > 700) off(); }; // an action may confirm and move on at once
    const onModal = (e: Event) => { if ((e as CustomEvent<boolean>).detail) off(); };
    addEventListener('laqta-toast', on); addEventListener('hashchange', left); addEventListener('laqta-modal', onModal);
    return () => { removeEventListener('laqta-toast', on); removeEventListener('hashchange', left); removeEventListener('laqta-modal', onModal); clearTimeout(timer); };
  }, []);
  return <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(var(--bar)+60px)] z-[95] flex justify-center px-4 lg:top-[calc(var(--bar)+14px)]">{msg && <p key={msg.n} className="on-dark flex max-w-full animate-fade items-center gap-2.5 rounded-control bg-ink px-4 py-2.5 text-small font-semibold text-surface shadow-float"><Icon name="check" size={17} className="text-blue-300" />{msg.text}{msg.preview && <Tag className="text-blue-300">{t('معاينة', 'Preview')}</Tag>}</p>}</div>;
}

/** «معاينة»: tells the reader that an action here changes nothing outside this page. */
export function useDemoAction() {
  const { t } = useApp();
  return (ar: string, en: string) => toast(t(ar, en), true);
}
