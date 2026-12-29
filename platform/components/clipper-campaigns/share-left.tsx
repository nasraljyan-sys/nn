/**
 * What is left of a campaign's budget, on its dark head: a share, and no amount anywhere
 * (BR-8.3). The browser's own `progress`, so it needs no script and no `style` attribute.
 */
export function ShareLeft({ label, percent, valueText, emptyText }: { label: string; /** 0 to 100, or null when it is not known. */ percent: number | null; /** The figure as it is shown and read out: "62%". */ valueText: string; emptyText: string }) {
  const value = percent === null || !Number.isFinite(percent) ? null : Math.min(100, Math.max(0, percent));
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {value === null ? null : (
        <progress
          max={100}
          value={value}
          aria-label={label}
          aria-valuetext={valueText}
          className="block h-1 w-full appearance-none overflow-hidden rounded-full border-0 bg-surface/25 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-surface [&::-webkit-progress-bar]:bg-surface/25 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-surface"
        />
      )}
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <span className="text-label text-blue-on">{label}</span>
        <span className={value === null ? 'text-label text-blue-on' : 'num text-small font-extrabold'}>{value === null ? emptyText : valueText}</span>
      </div>
    </div>
  );
}
