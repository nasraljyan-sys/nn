import { formatAmount, type Halalas } from '@/lib/money';

/**
 * Where a campaign's rewards budget stands: spent, held for clips under review, and what
 * is left (design system §4.2). The bar is a drawing; the figures are always written out
 * in the legend beside it, so nothing depends on colour.
 */
export function BudgetBar({
  spent,
  reserved,
  total,
  remaining = Math.max(0, total - spent - reserved),
  labels,
  currency,
  tone = 'on-surface',
  compact = false,
}: {
  spent: Halalas;
  reserved: Halalas;
  total: Halalas;
  /** Given where the ledger says what is left; otherwise whatever the other two leave. */
  remaining?: Halalas;
  labels: { spent: string; reserved: string; remaining: string };
  currency: string;
  tone?: 'on-stage' | 'on-surface';
  /** Only the bar, for table rows — the caller writes the figures next to it. */
  compact?: boolean;
}) {
  const safeTotal = Math.max(1, total);
  const share = (value: number) => Math.min(100, Math.max(0, (value / safeTotal) * 100));
  const spentShare = share(spent);
  const reservedShare = Math.min(100 - spentShare, share(reserved));
  const onStage = tone === 'on-stage';
  const rows: Array<{ key: string; label: string; value: Halalas; swatch: string }> = [
    { key: 'spent', label: labels.spent, value: spent, swatch: onStage ? 'bg-surface' : 'bg-blue-600' },
    { key: 'reserved', label: labels.reserved, value: reserved, swatch: 'bg-blue-300' },
    { key: 'remaining', label: labels.remaining, value: remaining, swatch: onStage ? 'border border-blue-on' : 'border border-line bg-line-soft' },
  ];
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {/* Drawn as SVG so the widths are attributes, not styles. It fills from the start side. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 100 10"
        preserveAspectRatio="none"
        className={`block h-3 w-full rounded-full rtl:-scale-x-100 ${onStage ? 'bg-blue-700' : 'bg-line-soft'}`}
      >
        <rect x="0" y="0" height="10" width={spentShare} className={onStage ? 'fill-surface' : 'fill-blue-600'} />
        <rect x={spentShare} y="0" height="10" width={reservedShare} className="fill-blue-300" />
      </svg>
      {compact ? null : (
        <dl className={`text-label flex flex-wrap gap-x-6 gap-y-1.5 ${onStage ? 'text-blue-on' : 'text-muted'}`}>
          {rows.map((row) => (
            <div key={row.key} className="flex items-center gap-2">
              <span aria-hidden="true" className={`size-3 rounded-[3px] ${row.swatch}`} />
              <dt>{row.label}</dt>
              <dd className={`flex items-baseline gap-1 font-bold ${onStage ? 'text-surface' : 'text-ink'}`}>
                <span className="num">{formatAmount(row.value)}</span>
                <span className="font-normal">{currency}</span>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
