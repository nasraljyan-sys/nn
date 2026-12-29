import { useEffect, useId, useState, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { campaign, type MediaKey, type Pair } from '@/data/demo';
import { Icon } from '@/ui/icons';
import { cx } from '@/ui/kit';

/** The campaign this page is about, and the day the demo world stands still on. */
export const DUHA = campaign('duha');
export const TODAY = '2026-12-24';
/** The clipper whose dashboard this preview shows. */
export const ME = '@rayan.demo';
export type View = 'advertiser' | 'clipper';

export const daysLeft = Math.round((Date.parse(DUHA.endsAt) - Date.parse(TODAY)) / 864e5);
/** What a clipper may see of the budget: this percentage, never an amount. */
export const leftPct = Math.round(100 - ((DUHA.spent + DUHA.reserved) / DUHA.budget) * 100);

/** True while the page is narrower than a layout step, in rem (48 for phones, 64 for tablets). */
export function useBelow(rem: number): boolean {
  const query = `(width < ${rem}rem)`;
  const [on, setOn] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const mq = matchMedia(query);
    const f = () => setOn(mq.matches);
    f();
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, [query]);
  return on;
}

/** Arabic counted noun: 1, 2, 3 to 10, 11 to 99, then round hundreds. */
export function arCount(n: number, one: string, two: string, few: string, many: string, other: string): string {
  if (n === 1) return one;
  if (n === 2) return two;
  const r = n % 100;
  return `${n.toLocaleString('en-US')} ${r >= 3 && r <= 10 ? few : r >= 11 ? many : other}`;
}
export const clipsAr = (n: number) => arCount(n, 'مقطع واحد', 'مقطعان', 'مقاطع', 'مقطعاً', 'مقطع');
export const daysAr = (n: number) => arCount(n, 'يوم واحد', 'يومان', 'أيام', 'يوماً', 'يوم');
export const secondsAr = (n: number) => arCount(n, 'ثانية واحدة', 'ثانيتان', 'ثوانٍ', 'ثانية', 'ثانية');

/** Where each vertical clip was cut from the 16:9 picture: the centre of its frame, from the left. */
export const FRAME_AT: Partial<Record<MediaKey, number>> = {
  p01: 0.28, p04: 0.28, p07: 0.28, p09: 0.28, p11: 0.28,
  p02: 0.735, p05: 0.735, p08: 0.735, p10: 0.735,
  p03: 0.5, p06: 0.5, p12: 0.69,
};

/** One term and its value. Used inside a <dl>. */
export function Fact({ label, children, note, className = '', dark = false, cutText = false }: { label: ReactNode; children: ReactNode; note?: ReactNode; className?: string; dark?: boolean; /** Moves with the stage when another cut is chosen. */ cutText?: boolean }) {
  return (
    <div className={cx('min-w-0', className)} data-cut-text={cutText || undefined}>
      <dt className={cx('text-micro', dark ? 'text-blue-300' : 'text-muted')}>{label}</dt>
      <dd className="mt-0.5">{children}</dd>
      {note && <dd className={cx('mt-0.5 text-micro', dark ? 'text-blue-300' : 'text-muted')}>{note}</dd>}
    </div>
  );
}

/** Secondary detail behind one line. */
export function Expand({ title, meta, children, className = '' }: { title: ReactNode; meta?: ReactNode; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={cx('border-t border-line', className)}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)} className="flex min-h-13 w-full items-center gap-3 py-2 text-start font-semibold transition-colors hover:text-blue-700">
          <span className="min-w-0 flex-1">{title}</span>
          {meta && <span className="shrink-0 text-micro font-medium text-muted">{meta}</span>}
          <Icon name="down" size={18} className={cx('text-muted transition-transform duration-200', open && 'rotate-180')} />
        </button>
      </h3>
      <div id={id} hidden={!open} className={cx(open && 'animate-fade', 'pb-4 text-[15px] text-muted')}>{children}</div>
    </div>
  );
}

/** What has to be in a clip and what to watch for. The second list is written as «لا …» already, so its heading does not negate it again. */
export function Rules({ kind, items, end }: { kind: 'must' | 'never'; items: Pair[]; end?: (i: number) => ReactNode }) {
  const { t, p } = useApp();
  const must = kind === 'must';
  return (
    <section className="min-w-0">
      <h3 className={cx('flex items-center gap-2 border-b-2 pb-2 text-small font-semibold', must ? 'border-ok-fg text-ok-fg' : 'border-muted/50 text-ink')}>
        <Icon name={must ? 'check' : 'alert'} size={18} strokeWidth={2.2} />{must ? t('يلزم', 'Required') : t('انتبه', 'Take care')}
      </h3>
      <ul>
        {items.map((x, i) => (
          <li key={x.en} className="flex min-h-13 items-center gap-3 border-b border-line py-2.5 font-medium">
            <span className="min-w-0 flex-1">{p(x).split(/(#\S+)/).map((s, j) => (s.startsWith('#') ? <bdi key={j} dir="rtl" className="whitespace-nowrap">{s}</bdi> : s.replace(/\u200e/g, '')))}</span>{end?.(i)}
          </li>
        ))}
      </ul>
    </section>
  );
}
