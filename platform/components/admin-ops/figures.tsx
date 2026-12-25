import type { ReactNode } from 'react';

export interface Figure {
  label: string;
  value: ReactNode;
  /** Colours the figure: something waits for longer than it should. */
  tone?: 'wait' | 'no';
  /** Left out on phones, where three figures fit beside each other. */
  wideOnly?: boolean;
}

/** The figures of a working screen in one line between two hairlines: the figure, and under it what it counts. */
export function Figures({ label, items }: { label: string; items: Figure[] }) {
  return (
    <dl aria-label={label} className="flex min-w-0 border-y border-line">
      {items.map((item) => (
        <div key={item.label} className={`min-w-0 flex-1 flex-col-reverse justify-end gap-1 border-s border-line px-3 py-2.5 first:border-s-0 first:ps-0 last:pe-0 md:px-5 ${item.wideOnly ? 'hidden md:flex' : 'flex'}`}>
          <dt className="text-micro text-muted">{item.label}</dt>
          <dd className={`font-display text-[21px] leading-tight font-extrabold md:text-[25px] ${item.tone === 'no' ? 'text-no-fg' : item.tone === 'wait' ? 'text-wait-fg' : ''}`}>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
