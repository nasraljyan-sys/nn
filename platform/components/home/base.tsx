'use client';

import { css } from './css';
import { isValidElement, useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Eyebrow } from '@/components/ui/eyebrow';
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
  return <section id={id} {...(label ? { 'aria-label': label } : { 'aria-labelledby': h })} className={cx('later bg-surface py-14 outline-none md:py-20 lg:py-[100px]', className)}>{typeof children === 'function' ? children(h) : children}</section>;
}

export { phoneWide, TextLink, TileButton, TileLink } from '@/components/ui/tile';

/** The white card with one hairline used across the page. */
export const card = 'rounded-card bg-surface ring-1 ring-line';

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


const RAIL = {
  lg: { query: '(width < 64rem)', list: 'lg:mx-0 lg:mt-0 lg:grid lg:snap-none lg:overflow-visible lg:px-0 lg:py-0', item: 'lg:w-auto', dots: 'lg:hidden' },
  sm: { query: '(width < 36rem)', list: 'sm:mx-0 sm:mt-0 sm:grid sm:snap-none sm:overflow-visible sm:px-0 sm:py-0', item: 'sm:w-auto', dots: 'sm:hidden' },
};
/**
 * A row of cards that becomes a swipe rail below `until`: native scroll with snap, position dots, and the word «اسحب».
 * `grid` holds the layout classes of wider screens, `item` the width of one card in the rail.
 */
export function Rail({ items, grid, item = 'w-[82%] sm:w-[46%]', until = 'lg', label, list, className = '' }: { items: ReactNode[]; grid: string; item?: string; until?: keyof typeof RAIL; label: string; /** For whoever moves the cards (use-flip.ts). */ list?: RefObject<HTMLUListElement | null>; className?: string }) {
  const { t, dir } = useApp();
  const own = useRef<HTMLUListElement>(null);
  const ref = list ?? own;
  const [at, setAt] = useState(0);
  // It only scrolls below that width, and only then may the keyboard stop on it.
  const look = RAIL[until];
  const swipes = useMedia(look.query, true);
  const onScroll = () => {
    const el = ref.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const start = dir === 'rtl' ? box.right : box.left;
    let best = 0, near = Infinity;
    [...el.children].forEach((c, i) => { const r = c.getBoundingClientRect(); const d = Math.abs((dir === 'rtl' ? r.right : r.left) - start); if (d < near) { near = d; best = i; } });
    if (el.scrollWidth - el.clientWidth - Math.abs(el.scrollLeft) < 4) best = items.length - 1;
    setAt(best);
  };
  return (
    <div className={className}>
      <ul ref={ref} onScroll={onScroll} aria-label={label} tabIndex={swipes ? 0 : undefined} className={cx('no-scrollbar -mx-4 -mt-1 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pt-1 pb-1', look.list, grid)}>
        {items.map((x, i) => <li key={isValidElement(x) ? x.key : i} className={cx('min-w-0 shrink-0 snap-start', look.item, item)}>{x}</li>)}
      </ul>
      <div aria-hidden="true" className={cx('mt-5 flex items-center justify-center gap-4', look.dots)}>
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
