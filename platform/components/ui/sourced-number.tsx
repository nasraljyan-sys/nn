import { StatusChip } from './status-chip';

/**
 * A view count never appears alone: beside it, where it came from — read from the platform
 * or entered by hand with proof — and when it was last read (design system §4.2, D8).
 */
export function SourcedNumber({
  value,
  unit,
  source,
  sourceLabel,
  readAt,
  size = 'md',
}: {
  /** Already formatted. */
  value: string;
  unit?: string;
  source: 'platform' | 'manual';
  sourceLabel: string;
  /** "2 hours ago", "yesterday" — already worded. */
  readAt: string;
  size?: 'md' | 'lg';
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className={`num ${size === 'lg' ? 't-stat' : 'text-body font-bold'}`}>{value}</span>
        {unit ? <span className="text-small text-muted">{unit}</span> : null}
      </p>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <StatusChip tone={source === 'platform' ? 'info' : 'mute'}>{sourceLabel}</StatusChip>
        <span className="text-label text-muted">{readAt}</span>
      </p>
    </div>
  );
}
