import type { ReactNode } from 'react';

export interface Definition {
  label: string;
  /** Figures bring their own `num`; text typed by a person comes as `FreeText` or `LongText`. */
  value: ReactNode;
  note?: ReactNode;
  /** Takes the whole width of a two-column list: for sentences rather than figures. */
  wide?: boolean;
}

/** Labels with their values: terms, a request, the details of a person. One column on phones. */
export function DefinitionList({ items, columns = 1 }: { items: Definition[]; columns?: 1 | 2 }) {
  return (
    <dl className={`grid min-w-0 gap-x-8 gap-y-4 ${columns === 2 ? 'md:grid-cols-2' : ''}`}>
      {items.map((item) => (
        <div key={item.label} className={`flex min-w-0 flex-col gap-0.5 ${item.wide && columns === 2 ? 'md:col-span-2' : ''}`}>
          <dt className="text-label font-semibold text-muted">{item.label}</dt>
          <dd className="text-body min-w-0 [overflow-wrap:anywhere]">{item.value}</dd>
          {item.note ? <dd className="text-label text-muted">{item.note}</dd> : null}
        </div>
      ))}
    </dl>
  );
}
