import type { ReactNode } from 'react';
import type { Halalas } from '@/lib/money';

export type EarnedPart = 'available' | 'pending' | 'withdrawing' | 'paid';

const fills = { available: 'fill-blue-600', pending: 'fill-blue-300', withdrawing: 'fill-ink', paid: 'fill-muted/45' } as const;
const dots = { available: 'bg-blue-600', pending: 'bg-blue-300', withdrawing: 'bg-ink', paid: 'bg-muted/45' } as const;
const WHOLE = 1000;
const GAP = 5;

/**
 * Where what was earned stands, as one line in parts. The drawing only repeats the figures
 * written beside it, so it is hidden from screen readers; the widths are attributes of the
 * drawing, because the security policy allows no `style`.
 */
export function EarnedBar({ parts }: { parts: { kind: EarnedPart; halalas: Halalas }[] }) {
  const shown = parts.filter(({ halalas }) => halalas > 0);
  const total = shown.reduce((sum, { halalas }) => sum + halalas, 0);
  const room = WHOLE - GAP * Math.max(0, shown.length - 1);
  // A part that is there is always seen, however small beside the others.
  const widths = shown.map(({ halalas }) => Math.max(12, Math.floor((halalas / total) * room)));
  const widest = widths.indexOf(Math.max(0, ...widths));
  const over = widths.reduce((sum, width) => sum + width, 0) - room;
  const fitted = widths.map((width, index) => (index === widest ? width - over : width));
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${WHOLE} 8`} preserveAspectRatio="none" className="block h-2 w-full overflow-hidden rounded-full rtl:-scale-x-100">
      {shown.length === 0 ? <rect width={WHOLE} height="8" className="fill-line" /> : null}
      {shown.map(({ kind }, index) => (
        <rect key={kind} x={fitted.slice(0, index).reduce((sum, width) => sum + width + GAP, 0)} width={fitted[index]} height="8" className={fills[kind]} />
      ))}
    </svg>
  );
}

/** One figure under the line: the colour it has there, its name, the amount, and a note. */
export function EarnedFigure({ kind, label, children, note, className = '' }: { kind?: EarnedPart; label: ReactNode; children: ReactNode; note?: ReactNode; className?: string }) {
  return (
    <div className={`flex min-w-0 flex-col gap-0.5 ${className}`}>
      <dt className="text-label flex items-center gap-2 text-muted">
        {kind ? <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-[3px] ${dots[kind]}`} /> : null}
        {label}
      </dt>
      <dd className="text-[17px] leading-snug font-bold">{children}</dd>
      {note ? <dd className="text-micro text-muted">{note}</dd> : null}
    </div>
  );
}
