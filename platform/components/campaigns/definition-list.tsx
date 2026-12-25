import type { ReactNode } from 'react';

export interface Definition {
  label: string;
  /** Figures bring their own `num`; text typed by a person comes as `FreeText` or `LongText`. */
  value: ReactNode;
  note?: ReactNode;
  /** Takes the whole width of a two-column list: for sentences rather than figures. */
  wide?: boolean;
}

/**
 * Labels with their values: terms, a request, the details of a person. One column on phones.
 * `rows` sets each label opposite its value, for narrow columns beside the main one.
 */
export function DefinitionList({ items, columns = 1, rows = false }: { items: Definition[]; columns?: 1 | 2; rows?: boolean }) {
  if (rows) {
    return (
      <dl className="flex min-w-0 flex-col divide-y divide-line-soft">
        {items.map((item) => (
          <div key={item.label} className={`min-w-0 gap-x-5 py-2 first:pt-0 last:pb-0 ${item.wide ? 'flex flex-col' : 'grid grid-cols-[minmax(0,1fr)_auto] items-baseline'}`}>
            <dt className="text-label text-muted">{item.label}</dt>
            <dd className={`text-small min-w-0 font-semibold [overflow-wrap:anywhere] ${item.wide ? '' : 'max-w-52 text-end'}`}>{item.value}</dd>
            {item.note ? <dd className="text-micro col-span-2 text-muted">{item.note}</dd> : null}
          </div>
        ))}
      </dl>
    );
  }
  return (
    <dl className={`grid min-w-0 gap-x-8 gap-y-4 ${columns === 2 ? 'md:grid-cols-2' : ''}`}>
      {items.map((item) => (
        <div key={item.label} className={`flex min-w-0 flex-col gap-0.5 ${item.wide && columns === 2 ? 'md:col-span-2' : ''}`}>
          <dt className="text-label text-muted">{item.label}</dt>
          <dd className="text-body min-w-0 font-medium [overflow-wrap:anywhere]">{item.value}</dd>
          {item.note ? <dd className="text-micro text-muted">{item.note}</dd> : null}
        </div>
      ))}
    </dl>
  );
}
