import type { ReactNode } from 'react';

/** One part of a surface that holds several, a hairline between them: its name, a mark or a link opposite, and what it holds. */
export function Part({ title, lead, action, id, className = '', children }: { title?: ReactNode; lead?: ReactNode; action?: ReactNode; id?: string; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={`flex min-w-0 scroll-mt-24 flex-col gap-3 px-4 py-4 md:px-5 ${className}`}>
      {title ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <div className="flex min-w-0 flex-col">
            <h2 className="text-body font-bold">{title}</h2>
            {lead ? <p className="text-label max-w-[75ch] text-muted">{lead}</p> : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}
