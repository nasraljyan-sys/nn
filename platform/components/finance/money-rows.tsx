import type { ReactNode } from 'react';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Amount } from '@/components/campaigns/amount';
import { surfaceClass } from '@/components/ui/card';
import { SimulatedChip } from '@/components/ui/chips';

export interface MoneyRow {
  id: string;
  /** What moved, said first: a document's number, a campaign. */
  name: ReactNode;
  /** Between the name and the date, each under its own heading. */
  cells: ReactNode[];
  at: string;
  amount: number;
  simulated: boolean;
}

/**
 * Amounts with their dates, one line each: a table where there is room, two lines a row on
 * phones. Where nothing in it really moved, the mark stands once beside the title, not on
 * every line.
 */
export function MoneyRows({ title, headers, rows, locale }: { title: string; headers: { name: string; cells: string[]; at: string; amount: string }; rows: MoneyRow[]; locale: Locale }) {
  const all = rows.every((row) => row.simulated);
  const amount = (row: MoneyRow) => <Amount halalas={row.amount} simulated={row.simulated && !all} locale={locale} />;
  const th = 'text-micro px-3 pb-2 text-start font-medium whitespace-nowrap text-muted first:ps-4 last:pe-4 last:text-end md:first:ps-5 md:last:pe-5';
  return (
    <section aria-label={title} className={`${surfaceClass} flex flex-col pt-4 pb-1.5`}>
      <h2 className="t-h4 mb-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 px-4 md:px-5">
        {title}
        {all ? <SimulatedChip /> : null}
      </h2>
      <table className="text-small w-full border-collapse max-md:hidden">
        <caption className="sr-only">{title}</caption>
        <thead>
          <tr className="border-b border-line-soft">
            {[headers.name, ...headers.cells, headers.at, headers.amount].map((header) => (
              <th key={header} scope="col" className={th}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-line-soft transition-colors duration-100 last:border-0 hover:bg-paper">
              <th scope="row" className="px-3 py-3 ps-4 text-start font-semibold md:ps-5">
                {row.name}
              </th>
              {row.cells.map((cell, index) => (
                <td key={index} className="px-3 py-3">
                  {cell}
                </td>
              ))}
              <td className="px-3 py-3 whitespace-nowrap text-muted">{formatDate(row.at, locale)}</td>
              <td className="px-3 py-3 pe-4 text-end md:pe-5">{amount(row)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul aria-label={title} className="flex flex-col divide-y divide-line-soft md:hidden">
        {rows.map((row) => (
          <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5 px-4 py-2.5">
            <div className="text-small min-w-0 font-semibold">{row.name}</div>
            <div className="text-small">{amount(row)}</div>
            <div className="text-label flex min-w-0 flex-wrap items-center gap-x-1.5 text-muted">
              {row.cells.map((cell, index) => (
                <span key={index} className="min-w-0 not-last:after:ms-1.5 not-last:after:content-['·']">
                  {cell}
                </span>
              ))}
            </div>
            <div className="text-label text-muted">{formatDate(row.at, locale)}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}
