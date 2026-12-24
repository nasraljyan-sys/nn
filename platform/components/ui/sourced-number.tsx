import { Icon } from './icon';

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
        <span className={`num ${size === 'lg' ? 't-stat' : 'text-[17px] leading-tight font-extrabold'}`}>{value}</span>
        {unit ? <span className="text-label text-muted">{unit}</span> : null}
      </p>
      <p className="text-micro flex items-start gap-1.5 text-muted">
        <Icon name={source === 'platform' ? 'link' : 'pencil'} className="mt-0.5 size-3.5" />
        <span>
          <span className="font-semibold">{sourceLabel}</span>
          {' · '}
          {readAt}
        </span>
      </p>
    </div>
  );
}
