import type { ReactNode } from 'react';

export interface Fact {
  label: ReactNode;
  value: ReactNode;
  note?: ReactNode;
}

/**
 * Figures in a row, parted by hairlines: the strip under a screen's title, or the foot of its
 * first surface. How many stand side by side follows from the room the strip itself has, not from
 * the screen: two on phones, more as it widens, a row under a row where they do not all fit, so
 * that an amount is never cut. Every value brings its own unit and mark (`Amount`, `num`), and a
 * figure that needs its source brings that as its `note`.
 */
export function Facts({ items, tone = 'surface', columns }: { items: Fact[]; tone?: 'surface' | 'ink'; /** The most that may stand side by side; otherwise as many as there are. */ columns?: 2 | 3 | 4 | 5 }) {
  const ink = tone === 'ink';
  const most = columns ?? (Math.min(5, Math.max(1, items.length)) as 1 | 2 | 3 | 4 | 5);
  const wide = { 1: '@md:grid-cols-1', 2: '', 3: '@lg:grid-cols-3', 4: '@2xl:grid-cols-4', 5: '@lg:grid-cols-3 @4xl:grid-cols-5' }[most];
  return (
    // Each figure has its line at the start side; the box is drawn back by the same width and cuts
    // the lines that would stand before the first of a row.
    <div className="@container min-w-0 overflow-hidden">
      <dl className={`-ms-px grid min-w-0 grid-cols-2 gap-x-5 gap-y-4 @lg:-ms-[21px] ${wide}`}>
        {items.map((item, index) => (
          <div key={index} className={`flex min-w-0 flex-col gap-0.5 ps-px @lg:border-s @lg:ps-5 ${ink ? '@lg:border-surface/14' : '@lg:border-line-soft'}`}>
            <dt className={`text-label ${ink ? 'text-blue-on' : 'text-muted'}`}>{item.label}</dt>
            <dd className="text-[18px] leading-snug font-bold [overflow-wrap:anywhere]">{item.value}</dd>
            {item.note ? <dd className={`text-micro ${ink ? 'text-blue-on' : 'text-muted'}`}>{item.note}</dd> : null}
          </div>
        ))}
      </dl>
    </div>
  );
}
