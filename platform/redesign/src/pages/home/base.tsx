import { useCallback, useEffect, useId, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { useApp } from '@/app/state';
import { Icon } from '@/ui/icons';
import { cx } from '@/ui/kit';

/* What every homepage section is made of: badge, centred heading, tile button, hairline card, phone rail. */

/** Runs once, when the element first comes near the middle of the screen. */
export function useSeen<T extends HTMLElement>(margin = '0px 0px -18% 0px') {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) setSeen(true); }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [seen, margin]);
  return [ref, seen] as const;
}

/** Our slash in an ink tile, then the section's name. */
export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2 rounded-control bg-surface py-1 ps-1 pe-3 text-[13px] font-medium text-ink ring-1 ring-line ring-inset', className)}>
      <span className="grid h-6 w-8 place-items-center rounded-chip bg-ink"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M5.6 11.4 10.4 4.6" className="stroke-surface" strokeWidth="2" strokeLinecap="round" /></svg></span>
      {children}
    </span>
  );
}

export function Head({ id, badge, title, sub, action, align = 'center', className = '' }: { id?: string; badge: string; title: ReactNode; sub?: ReactNode; action?: ReactNode; align?: 'center' | 'start'; className?: string }) {
  const mid = align === 'center';
  return (
    <header data-reveal className={cx('grid gap-4', mid ? 'mx-auto max-w-[760px] justify-items-center text-center' : 'justify-items-start', className)}>
      <Eyebrow>{badge}</Eyebrow>
      <h2 id={id} className="h-sec max-w-[17em]">{title}</h2>
      {sub && <p className={cx('lead', mid ? 'max-w-[58ch]' : 'max-w-[52ch]')}>{sub}</p>}
      {action && <div className="mt-3">{action}</div>}
    </header>
  );
}

/** A homepage section: white ground, generous air, named by its own heading. `children` gets the heading's id. */
export function Section({ id, children, className = '', label }: { id?: string; children: ReactNode | ((heading: string) => ReactNode); className?: string; label?: string }) {
  const h = useId();
  return <section id={id} {...(label ? { 'aria-label': label } : { 'aria-labelledby': h })} className={cx('bg-surface py-14 md:py-20 lg:py-[100px]', className)}>{typeof children === 'function' ? children(h) : children}</section>;
}

type TileVariant = 'primary' | 'outline' | 'dark';
const tile: Record<TileVariant, [string, string]> = {
  primary: ['bg-blue-600 text-surface hover:bg-blue-700', 'bg-surface/22'],
  outline: ['bg-surface text-ink ring-1 ring-inset ring-line hover:ring-blue-300', 'bg-blue-600 text-surface'],
  dark: ['bg-surface/12 text-surface ring-1 ring-inset ring-surface/25 hover:bg-surface/20', 'bg-surface text-blue-700'],
};
/** Button body: an inset tile holding the arrow, then the words. The tile stretches on hover. */
export const tileClass = (v: TileVariant = 'primary', s: 'md' | 'lg' = 'lg', wide = false) =>
  cx('group/tile items-center rounded-[13px] p-1 text-start font-semibold transition-[background-color,box-shadow,transform] duration-200 active:scale-[0.98]', wide ? 'flex w-full' : 'inline-flex', s === 'lg' ? 'min-h-13 text-[16px]' : 'min-h-11 text-[15px]', tile[v][0]);
export function TileBody({ v = 'primary', s = 'lg', wide = false, children }: { v?: TileVariant; s?: 'md' | 'lg'; wide?: boolean; children: ReactNode }) {
  const w = s === 'lg' ? 'w-13' : 'w-9';
  return (
    <>
      <span className={cx('grid shrink-0 place-items-center self-stretch rounded-[9px] transition-[width] duration-300 ease-out-soft', w, s === 'lg' ? 'group-hover/tile:w-16' : 'group-hover/tile:w-11', tile[v][1])}><Icon name="arrow" size={18} /></span>
      <span className={cx('min-w-0 leading-snug', wide ? 'flex-1 px-3 text-center' : s === 'lg' ? 'ps-4 pe-5' : 'ps-3 pe-3.5')}>{children}</span>
      {wide && <span aria-hidden="true" className={cx('shrink-0', w)} />}
    </>
  );
}
/** On phones the button takes the full column and its words sit in the middle. */
export const phoneWide = 'max-sm:w-[calc(100vw-32px)] max-sm:[&>span:last-child]:flex-1 max-sm:[&>span:last-child]:ps-3 max-sm:[&>span:last-child]:pe-16 max-sm:[&>span:last-child]:text-center';
export function TileLink({ v = 'primary', s = 'lg', wide = false, className = '', children, ...rest }: { v?: TileVariant; s?: 'md' | 'lg'; wide?: boolean } & ComponentProps<'a'>) {
  return <a className={cx(tileClass(v, s, wide), className)} {...rest}><TileBody v={v} s={s} wide={wide}>{children}</TileBody></a>;
}
export function TileButton({ v = 'primary', s = 'lg', wide = false, className = '', children, ...rest }: { v?: TileVariant; s?: 'md' | 'lg'; wide?: boolean } & ComponentProps<'button'>) {
  return <button type="button" className={cx(tileClass(v, s, wide), className)} {...rest}><TileBody v={v} s={s} wide={wide}>{children}</TileBody></button>;
}
/** A text link inside or under a paragraph. */
export function TextLink({ className = '', ...rest }: ComponentProps<'a'>) {
  return <a className={cx('font-semibold text-blue-700 underline decoration-blue-300 decoration-1 underline-offset-4 hover:decoration-blue-700', className)} {...rest} />;
}

/** The white card with one hairline used across the page. */
export const card = 'rounded-card bg-surface ring-1 ring-line';

/** A figure whose digits roll into place the first time it is seen. Screen readers get the plain number. */
export function Rolling({ value, className = '' }: { value: string; className?: string }) {
  const { motion } = useApp();
  const [ref, seen] = useSeen<HTMLSpanElement>();
  const still = motion !== 'full';
  return (
    <span ref={ref} className={cx('fig inline-flex w-fit', className)}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" dir="ltr" className="inline-flex h-[1.1em] overflow-hidden leading-[1.1]">
        {[...value].map((ch, i) => /\d/.test(ch) ? (
          <span key={i} className="grid h-[11em] self-start transition-transform duration-[1100ms] ease-out-soft" style={{ transform: `translateY(${still || seen ? -Number(ch) * 1.1 : 0}em)`, transitionDelay: still ? '0ms' : `${i * 45}ms`, transitionDuration: still ? '0ms' : undefined } as CSSProperties}>
            {Array.from({ length: 10 }, (_, d) => <span key={d} className="h-[1.1em]">{d}</span>)}
          </span>
        ) : <span key={i}>{ch}</span>)}
      </span>
    </span>
  );
}

/** One point splitting into `n` evenly spaced ones, drawn with dashes that run outward. Sits between the two rows it joins. */
export function Branch({ n, className = '', height = 48 }: { n: number; className?: string; height?: number }) {
  const at = (i: number) => ((i + 0.5) / n) * 100;
  return (
    <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true" className={cx('block w-full text-blue-600', className)} style={{ height }}>
      {Array.from({ length: n }, (_, i) => <path key={i} d={`M50 0 C50 ${height * 0.62} ${at(i)} ${height * 0.38} ${at(i)} ${height}`} fill="none" stroke="currentColor" strokeWidth="1.6" vectorEffect="non-scaling-stroke" className="dash-flow" />)}
    </svg>
  );
}

/**
 * A row of cards that becomes a swipe rail below `lg`: native scroll with snap, position dots, and the word «اسحب».
 * `grid` holds the desktop layout classes, `item` the phone width of one card.
 */
export function Rail({ items, grid, item = 'w-[82%] sm:w-[46%]', label, className = '' }: { items: ReactNode[]; grid: string; item?: string; label: string; className?: string }) {
  const { t, dir } = useApp();
  const ref = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  // It only scrolls below `lg`, and only then may the keyboard stop on it.
  const [swipes, setSwipes] = useState(() => matchMedia('(width < 64rem)').matches);
  useEffect(() => { const m = matchMedia('(width < 64rem)'); const on = () => setSwipes(m.matches); m.addEventListener('change', on); return () => m.removeEventListener('change', on); }, []);
  const onScroll = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const start = dir === 'rtl' ? box.right : box.left;
    let best = 0, near = Infinity;
    [...el.children].forEach((c, i) => { const r = c.getBoundingClientRect(); const d = Math.abs((dir === 'rtl' ? r.right : r.left) - start); if (d < near) { near = d; best = i; } });
    if (el.scrollWidth - el.clientWidth - Math.abs(el.scrollLeft) < 4) best = items.length - 1;
    setAt(best);
  }, [dir, items.length]);
  return (
    <div className={className}>
      <ul ref={ref} onScroll={onScroll} aria-label={label} tabIndex={swipes ? 0 : undefined} className={cx('no-scrollbar -mx-4 -mt-1 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pt-1 pb-1 lg:mx-0 lg:mt-0 lg:grid lg:snap-none lg:overflow-visible lg:px-0 lg:py-0', grid)}>
        {items.map((x, i) => <li key={i} className={cx('min-w-0 shrink-0 snap-start lg:w-auto', item)}>{x}</li>)}
      </ul>
      <div aria-hidden="true" className="mt-5 flex items-center justify-center gap-4 lg:hidden">
        <span className="flex items-center gap-1.5">{items.map((_, i) => <span key={i} className={cx('h-1.5 rounded-full transition-[width,background-color] duration-200', i === at ? 'w-5 bg-blue-600' : 'w-1.5 bg-line')} />)}</span>
        <span className="inline-flex items-center gap-1.5 text-micro text-muted">{t('اسحب', 'Swipe')}<Icon name="arrow" size={14} /></span>
      </div>
    </div>
  );
}

/** A sum in figures, written left to right in both languages: "212,000 ÷ 1,000 × 5.00". */
export function Sum({ children, className = '' }: { children: string; className?: string }) {
  return <span dir="ltr" className={cx('fig whitespace-nowrap font-bold', className)}>{children}</span>;
}
