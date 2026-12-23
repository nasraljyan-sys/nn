/**
 * How the browser's own `progress` is drawn here. It needs no script, no `style` attribute
 * (the security policy forbids them) and fills from the side reading starts at.
 */
export const progressClass =
  'block h-3 w-full appearance-none overflow-hidden rounded-full border-0 bg-line-soft [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-blue-600 [&::-webkit-progress-bar]:bg-line-soft [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-blue-600';
const onStageClass =
  'block h-3 w-full appearance-none overflow-hidden rounded-full border-0 bg-blue-700 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-surface [&::-webkit-progress-bar]:bg-blue-700 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-surface';

/**
 * One share of a whole, such as what is left of a campaign's budget. It is what a clipper
 * may know of it (BR-8.3): a share, and no amount anywhere.
 */
export function PercentBar({
  label,
  percent,
  valueText,
  emptyText,
  tone = 'on-surface',
}: {
  label: string;
  /** 0 to 100, or null when it is not known. */
  percent: number | null;
  /** The figure in words, shown and read out: "62% left". */
  valueText: string;
  emptyText: string;
  tone?: 'on-surface' | 'on-stage';
}) {
  const onStage = tone === 'on-stage';
  const quiet = onStage ? 'text-blue-on' : 'text-muted';
  const value = percent === null || !Number.isFinite(percent) ? null : Math.min(100, Math.max(0, percent));
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <span className={`text-label font-semibold ${quiet}`}>{label}</span>
        <span className={`text-small ${value === null ? quiet : 'font-bold'}`}>{value === null ? emptyText : valueText}</span>
      </div>
      {value === null ? null : (
        <progress max={100} value={value} aria-label={label} aria-valuetext={valueText} className={onStage ? onStageClass : progressClass} />
      )}
    </div>
  );
}
