import type { ReactNode } from 'react';

export interface Column<Row> {
  key: string;
  header: string;
  /** `view` says which of the two renderings is asking, for cells that need unique ids. */
  cell: (row: Row, view: 'table' | 'card') => ReactNode;
  /** Figures are aligned to the end of the cell so their digits line up. */
  numeric?: boolean;
}

/**
 * A table on wide screens; on narrower ones each row becomes a block of its own, so nothing
 * ever scrolls sideways (design system §4.1). Only one of the two is rendered to assistive tools at a
 * time — the other is `display: none`.
 */
export function DataTable<Row>({
  caption,
  columns,
  rows,
  rowKey,
  empty,
  tableFrom = 'md',
}: {
  caption: string;
  columns: Array<Column<Row>>;
  rows: Row[];
  rowKey: (row: Row) => string;
  /** What to show instead of an empty table. */
  empty?: ReactNode;
  /** The width from which it is a table. Wide tables stay cards until the desktop width. */
  tableFrom?: 'md' | 'desk';
}) {
  if (rows.length === 0 && empty) return <>{empty}</>;
  const [first, ...rest] = columns;
  const [tableShown, cardsShown] = tableFrom === 'desk' ? ['hidden desk:table', 'desk:hidden'] : ['hidden md:table', 'md:hidden'];
  return (
    <>
      <table className={`text-small w-full border-collapse ${tableShown}`}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`text-micro px-3 py-2.5 font-medium whitespace-nowrap text-muted first:ps-0 last:pe-0 ${column.numeric ? 'text-end' : 'text-start'}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-line-soft transition-colors duration-100 last:border-0 hover:bg-paper">
              {columns.map((column, index) => {
                const Cell = index === 0 ? 'th' : 'td';
                return (
                  <Cell
                    key={column.key}
                    {...(index === 0 ? { scope: 'row' as const } : {})}
                    className={`px-3 py-3.5 align-middle font-normal first:ps-0 last:pe-0 ${column.numeric ? 'text-end' : 'text-start'}`}
                  >
                    {column.cell(row, 'table')}
                  </Cell>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <ul aria-label={caption} className={`flex flex-col divide-y divide-line-soft ${cardsShown}`}>
        {rows.map((row) => (
          <li key={rowKey(row)} className="flex flex-col gap-2.5 py-4 first:pt-0 last:pb-0">
            {first ? <div className="text-body font-semibold">{first.cell(row, 'card')}</div> : null}
            <dl className="text-small grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-1.5">
              {rest.map((column) => (
                <div key={column.key} className="contents">
                  <dt className="text-label text-muted">{column.header}</dt>
                  <dd className="min-w-0 justify-self-end text-end">{column.cell(row, 'card')}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
