import type { ReactNode } from 'react';

export interface FactRow {
  label: string;
  value: ReactNode;
}

/** Labels and their values on the two ends of a line, a hairline between the lines: for a narrow column. */
export function FactRows({ items, className = '' }: { items: FactRow[]; className?: string }) {
  return (
    <dl className={`text-small flex min-w-0 flex-col divide-y divide-line-soft ${className}`}>
      {items.map((item) => (
        <div key={item.label} className="flex min-w-0 items-baseline justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
          <dt className="shrink-0 text-muted">{item.label}</dt>
          <dd className="min-w-0 text-end font-medium [overflow-wrap:anywhere]">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
