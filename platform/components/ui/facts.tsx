import type { ReactNode } from 'react';

export interface Fact {
  label: ReactNode;
  value: ReactNode;
  note?: ReactNode;
}

/**
 * Figures in a row, parted by hairlines: the strip under a screen's title, or the foot of its
 * first surface. Two beside each other on phones. Every value brings its own unit and mark
 * (`Amount`, `num`), and a figure that needs its source brings that as its `note`.
 */
export function Facts({ items, tone = 'surface', columns }: { items: Fact[]; tone?: 'surface' | 'ink'; /** Fixes how many stand side by side from 768px; otherwise as many as there are. */ columns?: 2 | 3 | 4 | 5 }) {
  const ink = tone === 'ink';
  const wide = { 1: 'md:grid-cols-1', 2: 'md:grid-cols-2', 3: 'md:grid-cols-3', 4: 'md:grid-cols-4', 5: 'md:grid-cols-5' }[columns ?? (Math.min(5, Math.max(1, items.length)) as 1 | 2 | 3 | 4 | 5)];
  return (
    <dl className={`grid min-w-0 grid-cols-2 gap-x-5 gap-y-4 ${wide}`}>
      {items.map((item, index) => (
        <div key={index} className={`flex min-w-0 flex-col gap-0.5 md:border-s md:ps-5 md:first:border-s-0 md:first:ps-0 ${ink ? 'md:border-surface/14' : 'md:border-line-soft'}`}>
          <dt className={`text-label ${ink ? 'text-blue-on' : 'text-muted'}`}>{item.label}</dt>
          <dd className="text-[18px] leading-snug font-bold [overflow-wrap:anywhere]">{item.value}</dd>
          {item.note ? <dd className={`text-micro ${ink ? 'text-blue-on' : 'text-muted'}`}>{item.note}</dd> : null}
        </div>
      ))}
    </dl>
  );
}
