import type { ReactNode } from 'react';
import { Icon } from '@/components/ui/icon';

/** What a row of the settings says while it is closed: its name and use, its value, who changed it last. */
const grid = 'grid-cols-[minmax(0,1fr)_auto] desk:grid-cols-[minmax(0,1fr)_170px_128px_72px] desk:gap-x-5';

/** One line of a list that opens onto its own form. The browser's `details`, so it needs no script. */
export function OpenRow({
  name,
  what,
  mark,
  value,
  last,
  edit,
  children,
}: {
  name: ReactNode;
  what?: ReactNode;
  /** A warning under the sentence, where changing this reaches further than it looks. */
  mark?: ReactNode;
  value?: ReactNode;
  last?: ReactNode;
  /** What opening the row is for. */
  edit: string;
  children: ReactNode;
}) {
  // Nothing beside the name (the row that adds one): the sign to open it stays on the name's line.
  const alone = value === undefined && last === undefined;
  return (
    <details className="group min-w-0 border-t border-line-soft">
      <summary className={`grid cursor-pointer list-none items-center gap-x-4 gap-y-1.5 px-4 py-3 transition-colors duration-100 group-open:bg-blue-100/50 hover:bg-paper md:px-5 [&::-webkit-details-marker]:hidden ${grid}`}>
        <span className={`flex min-w-0 flex-col gap-0.5 ${alone ? 'desk:col-span-3' : 'max-desk:col-span-2'}`}>
          <span className="text-small leading-snug font-semibold">{name}</span>
          {what ? <span className="text-label leading-snug text-muted">{what}</span> : null}
          {mark}
        </span>
        {alone ? null : (
          <>
            <span className="text-small min-w-0 leading-snug font-semibold [overflow-wrap:anywhere]">{value}</span>
            <span className="text-label min-w-0 leading-snug text-muted max-desk:order-1 max-desk:col-span-2 max-desk:empty:hidden">{last}</span>
          </>
        )}
        <span className="text-small inline-flex min-h-6 items-center justify-end gap-1 font-semibold text-blue-700">
          {edit}
          <Icon name="chevron" className="size-4 transition-transform duration-150 group-open:rotate-180" />
        </span>
      </summary>
      <div className="bg-blue-100/50 px-4 pt-1 pb-4 md:px-5">{children}</div>
    </details>
  );
}
