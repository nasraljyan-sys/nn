import type { ReactNode } from 'react';

/** One thing that can be done from a card: what it is, what it does, and its control beside it. */
export function Step({ title, lead, children }: { title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 border-t border-line-soft pt-4 first:border-0 first:pt-0">
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="text-body font-bold">{title}</h3>
        {lead ? <div className="text-small max-w-[65ch] text-muted">{lead}</div> : null}
      </div>
      {children}
    </div>
  );
}
