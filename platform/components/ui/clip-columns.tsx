import { ScopedRules, scopeOf } from './scoped-rules';

export interface ClipColumn {
  /** What the column stands for, read by screen readers and shown under it when `showLabels`. */
  label: string;
  value: number;
  /** The value as it should be written (already formatted). */
  display: string;
  /** Filled = approved; dashed outline = still under review. */
  state?: 'approved' | 'review';
  /** One column may be picked out; on white it is the only full-blue one. */
  highlight?: boolean;
}

/**
 * «أعمدة المقاطع» — the project's own chart (design system §4.2, §4.3): one column per
 * clip or per day, its height the approved views, the value written above it. One colour
 * and at most one highlight. The axis starts at zero. Screen readers get the same figures
 * as a table; the drawing itself is hidden from them.
 */
export function ClipColumns({
  title,
  unit,
  columns,
  tone = 'on-surface',
  showLabels = false,
  legend,
  tableHeaders,
  reviewLabel,
}: {
  title: string;
  unit: string;
  columns: ClipColumn[];
  tone?: 'on-stage' | 'on-surface';
  showLabels?: boolean;
  /** Shown only when the chart mixes approved and under-review columns. */
  legend?: { approved: string; review: string };
  tableHeaders: { item: string; value: string };
  /** Said after the value of an under-review column in the table. */
  reviewLabel?: string;
}) {
  const max = Math.max(1, ...columns.map((column) => column.value));
  // Heights come from data, and the page's security policy allows no style attributes,
  // so they are written as rules for this chart alone.
  const scope = scopeOf(columns.map((column) => column.value));
  const rules = columns.map(
    (column, index) =>
      `[data-chart="${scope}"] > :nth-child(${index + 1}) > [data-bar]{height:${Math.max(3, (column.value / max) * 82).toFixed(2)}%;animation-delay:${index * 30}ms}`,
  );
  const onStage = tone === 'on-stage';
  const fill = (column: ClipColumn) => {
    if (column.state === 'review') {
      return onStage ? 'border-2 border-dashed border-surface' : 'border-2 border-dashed border-blue-600';
    }
    if (onStage) return 'bg-surface';
    return column.highlight ? 'bg-blue-600' : 'bg-blue-300';
  };

  return (
    <figure className="flex min-w-0 flex-col gap-3">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className={`text-small font-semibold ${onStage ? 'text-surface' : 'text-ink'}`}>{title}</span>
        <span className={`text-label ${onStage ? 'text-blue-on' : 'text-muted'}`}>{unit}</span>
      </figcaption>

      <ScopedRules rules={rules} />
      <div aria-hidden="true" data-chart={scope} className="flex h-44 items-end gap-[clamp(3px,1vw,10px)]">
        {columns.map((column, index) => (
          <div key={index} className="flex h-full max-w-[72px] min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <span className={`num text-label leading-none font-bold ${onStage ? 'text-surface' : 'text-ink'}`}>{column.display}</span>
            <span data-bar className={`w-full origin-bottom animate-rise rounded-t-[6px] ${fill(column)}`} />
            {showLabels ? <span className={`num text-label leading-none ${onStage ? 'text-blue-on' : 'text-muted'}`}>{column.label}</span> : null}
          </div>
        ))}
      </div>

      {legend ? (
        <ul aria-hidden="true" className={`text-label flex flex-wrap gap-x-5 gap-y-1 ${onStage ? 'text-blue-on' : 'text-muted'}`}>
          <li className="flex items-center gap-2">
            <span className={`size-3 rounded-[3px] ${onStage ? 'bg-surface' : 'bg-blue-300'}`} />
            {legend.approved}
          </li>
          <li className="flex items-center gap-2">
            <span className={`size-3 rounded-[3px] border-2 border-dashed ${onStage ? 'border-surface' : 'border-blue-600'}`} />
            {legend.review}
          </li>
        </ul>
      ) : null}

      {/* A table ignores the 1px width of `sr-only`, so the wrapper carries it. */}
      <div className="sr-only">
        <table>
          <caption>
            {title} — {unit}
          </caption>
          <thead>
            <tr>
              <th scope="col">{tableHeaders.item}</th>
              <th scope="col">{tableHeaders.value}</th>
            </tr>
          </thead>
          <tbody>
            {columns.map((column, index) => (
              <tr key={index}>
                <th scope="row">{column.label}</th>
                <td>
                  {column.display}
                  {column.state === 'review' && reviewLabel ? ` (${reviewLabel})` : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
