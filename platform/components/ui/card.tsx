import type { ReactNode } from 'react';

/**
 * A white surface with the single card shadow (design system §2.3). The title is an `h2`
 * unless the card sits under another heading, in which case pass `level={3}`.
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
    <section className={`flex min-w-0 flex-col gap-4 rounded-card bg-surface p-[clamp(16px,3vw,24px)] shadow-card ${className}`}>
      {title ? (
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="flex min-w-0 flex-col gap-1">
            <Heading className={level === 2 ? 't-h3' : 'text-body font-bold'}>{title}</Heading>
            {lead ? <p className="text-small text-muted">{lead}</p> : null}
          </div>
          {action}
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
    <div className={`flex min-w-0 flex-col gap-1.5 rounded-card bg-surface p-5 shadow-card ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-label font-semibold text-muted">{label}</span>
        {chip}
      </div>
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="num t-stat">{value}</span>
        {unit ? <span className="text-small text-muted">{unit}</span> : null}
      </p>
      {note ? <p className="text-label text-muted">{note}</p> : null}
    </div>
  );
}
