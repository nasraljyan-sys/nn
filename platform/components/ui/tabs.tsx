'use client';

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

/**
 * Tabs, and the two-option toggle (design system §4.1). `variant="toggle"` is only for
 * exactly two choices; with more, use tabs.
 *
 * Keyboard: one stop in the tab order; the arrow keys move between tabs (following the
 * reading direction), Home and End jump to the first and last.
 */
export function Tabs({
  label,
  items,
  variant = 'tabs',
  initial,
}: {
  /** Names the group for screen readers. */
  label: string;
  items: TabItem[];
  variant?: 'tabs' | 'toggle';
  initial?: string;
}) {
  const base = useId();
  const [active, setActive] = useState(initial ?? items[0]?.id);
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = items.findIndex((item) => item.id === active);
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[event.key];
    let next = index;
    if (step) next = (index + step + items.length) % items.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = items.length - 1;
    else return;
    event.preventDefault();
    const item = items[next];
    if (!item) return;
    setActive(item.id);
    buttons.current[next]?.focus();
  }

  const list =
    variant === 'toggle'
      ? 'inline-flex gap-1 rounded-control bg-line-soft p-1'
      : 'flex flex-wrap gap-x-1 border-b border-line';
  const tab =
    variant === 'toggle'
      ? 'text-small min-h-11 rounded-chip px-4 font-semibold text-muted transition-colors duration-100 hover:text-ink aria-selected:bg-surface aria-selected:text-blue-700 aria-selected:shadow-card'
      : 'text-small -mb-px min-h-11 border-b-2 border-transparent px-3 font-semibold text-muted transition-colors duration-100 hover:text-ink aria-selected:border-blue-600 aria-selected:text-blue-700';

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div>
        <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className={list}>
          {items.map((item, index) => (
            <button
              key={item.id}
              ref={(node) => {
                buttons.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${item.id}`}
              aria-selected={item.id === active}
              aria-controls={`${base}-panel-${item.id}`}
              tabIndex={item.id === active ? 0 : -1}
              onClick={() => setActive(item.id)}
              className={tab}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${base}-panel-${item.id}`}
          aria-labelledby={`${base}-tab-${item.id}`}
          hidden={item.id !== active}
          tabIndex={0}
          className="rounded-control"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
