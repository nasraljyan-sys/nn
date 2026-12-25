import type { ReactNode } from 'react';

/** The outline every white surface has. */
export const surfaceClass = 'min-w-0 rounded-card bg-surface ring-1 ring-line';

/**
 * A white surface with a hairline around it (design system §2.3). The title is an `h2` unless
 * the card sits under another heading, in which case pass `level={3}`.
 */
export function Card({
  title,
  lead,
  action,
  level = 2,
  className = '',
  children,
}: {
  title?: string;
  lead?: string;
  /** One link or button that belongs to the whole card, shown opposite the title. */
  action?: ReactNode;
  level?: 2 | 3;
  className?: string;
  children?: ReactNode;
}) {
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <section className={`${surfaceClass} flex flex-col gap-4 p-4 md:p-5 ${className}`}>
      {title ? (
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            <Heading className={level === 2 ? 't-h4' : 'text-body font-bold'}>{title}</Heading>
            {lead ? <p className="text-label max-w-[75ch] text-muted">{lead}</p> : null}
          </div>
          {/* A button is taller than the title's line, and a mark is shorter: both stand on the middle of that line. */}
          {action ? <div className="-my-1.5 flex min-h-9 flex-wrap items-center gap-2">{action}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** One figure with its label: the label above, the number in Zain, an optional note below. */
export function StatCard({
  label,
  value,
  unit,
  note,
  chip,
  className = '',
}: {
  label: string;
  value: string;
  unit?: string;
  note?: ReactNode;
  chip?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`${surfaceClass} flex flex-col gap-1 p-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-label font-medium text-muted">{label}</span>
        {chip}
      </div>
      <p className="flex flex-wrap items-baseline gap-x-1.5">
        <span className="num t-stat">{value}</span>
        {unit ? <span className="text-label text-muted">{unit}</span> : null}
      </p>
      {note ? <p className="text-micro text-muted">{note}</p> : null}
    </div>
  );
}
