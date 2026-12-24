'use client';

import { css } from './css';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useApp, useMedia } from './app';
import { Icon } from './icons';
import { cx } from './kit';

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
  return <section id={id} {...(label ? { 'aria-label': label } : { 'aria-labelledby': h })} className={cx('bg-surface py-14 outline-none md:py-20 lg:py-[100px]', className)}>{typeof children === 'function' ? children(h) : children}</section>;
}

export { phoneWide, TextLink, TileButton, TileLink } from '@/components/ui/tile';

/** The white card with one hairline used across the page. */
export const card = 'rounded-card bg-surface ring-1 ring-line';

/** A figure whose digits roll into place the first time it is seen. Screen readers get the plain number. */
export function Rolling({ value, className = '' }: { value: string; className?: string }) {
  const { motion } = useApp();
  // Plain text as served, and for whoever asked for less motion.
  return motion === 'full' ? <Digits value={value} className={className} /> : <span dir="ltr" className={cx('fig inline-flex w-fit leading-[1.1]', className)}>{value}</span>;
}
function Digits({ value, className }: { value: string; className: string }) {
  const [ref, seen] = useSeen<HTMLSpanElement>();
  return (
    <span ref={ref} className={cx('fig inline-flex w-fit', className)}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" dir="ltr" className="inline-flex h-[1.1em] overflow-hidden leading-[1.1]">
        {[...value].map((ch, i) => /\d/.test(ch) ? (
          <span key={i} className="grid h-[11em] self-start transition-transform duration-[1100ms] ease-out-soft" ref={css({ transform: `translateY(${seen ? -Number(ch) * 1.1 : 0}em)`, transitionDelay: `${i * 45}ms` })}>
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
    <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true" className={cx('block w-full text-blue-600', className)} ref={css({ height })}>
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
  const swipes = useMedia('(width < 64rem)', true);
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
        <span className="inline-flex items-center gap-1.5 text-micro text-muted">{t('parts.swipe')}<Icon name="arrow" size={14} /></span>
      </div>
    </div>
  );
}

/** A sum in figures, written left to right in both languages: "212,000 ÷ 1,000 × 5.00". */
export function Sum({ children, className = '' }: { children: string; className?: string }) {
  return <span dir="ltr" className={cx('fig whitespace-nowrap font-bold', className)}>{children}</span>;
}
