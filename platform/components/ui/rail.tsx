'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './icon';

/**
 * Cards in one row that scrolls sideways inside its own box: by touch, by wheel, by keyboard,
 * and by two buttons where there is a pointer. The children are `li`s that set their own
 * width. The buttons follow the reading direction and stop at the ends.
 */
export function Rail({ label, previousLabel, nextLabel, title, action, children }: { label: string; previousLabel: string; nextLabel: string; title?: ReactNode; action?: ReactNode; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: true });

  useEffect(() => {
    const box = list.current;
    if (!box) return;
    const measure = () => {
      const at = Math.abs(box.scrollLeft);
      const start = at < 4;
      const end = at + box.clientWidth > box.scrollWidth - 4;
      setEnds((seen) => (seen.start === start && seen.end === end ? seen : { start, end }));
    };
    measure();
    box.addEventListener('scroll', measure, { passive: true });
    const size = new ResizeObserver(measure);
    size.observe(box);
    return () => {
      box.removeEventListener('scroll', measure);
      size.disconnect();
    };
  }, []);

  const move = (step: 1 | -1) => {
    const box = list.current;
    if (!box) return;
    const rtl = getComputedStyle(box).direction === 'rtl';
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollBy({ left: step * (rtl ? -1 : 1) * box.clientWidth * 0.8, behavior: calm ? 'auto' : 'smooth' });
  };
  const arrow = 'inline-flex size-11 items-center justify-center rounded-control transition-colors duration-150 hover:bg-line-soft disabled:opacity-35';

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        {title}
        <div className="flex items-center gap-1">
          {action}
          {ends.start && ends.end ? null : (
            <span className="flex max-md:hidden">
              <button type="button" aria-label={previousLabel} disabled={ends.start} onClick={() => move(-1)} className={arrow}>
                <Icon name="arrow" flip className="size-5 rotate-180" />
              </button>
              <button type="button" aria-label={nextLabel} disabled={ends.end} onClick={() => move(1)} className={arrow}>
                <Icon name="arrow" flip />
              </button>
            </span>
          )}
        </div>
      </div>
      {/* The padding leaves room for the focus ring, which the scrolling box would cut. */}
      <ul ref={list} aria-label={label} className="no-scrollbar relative -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 py-1.5 *:shrink-0 *:snap-start md:-mx-1.5 md:scroll-px-1.5 md:px-1.5">
        {children}
      </ul>
    </div>
  );
}
