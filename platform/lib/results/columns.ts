import type { ClipColumn } from '@/components/ui/clip-columns';
import { formatCount } from '@/lib/money';

/**
 * The columns of a chart of clips: their approved views, written in thousands when the
 * tallest needs it, so that ten of them fit a phone. The exact figures stand in the list
 * beside the chart. Pure.
 */
export function viewColumns(clips: { label: string; views: number }[], { highlight = false } = {}): { columns: ClipColumn[]; thousands: boolean } {
  const most = Math.max(0, ...clips.map(({ views }) => views));
  const thousands = most >= 10_000;
  // Rounded down: a chart never says more than was approved.
  const written = (views: number): string => {
    if (!thousands) return formatCount(views);
    const tenths = Math.floor(views / 100);
    return tenths >= 100 || tenths % 10 === 0 ? formatCount(Math.floor(tenths / 10)) : `${Math.floor(tenths / 10)}.${tenths % 10}`;
  };
  const tallest = clips.findIndex(({ views }) => views === most);
  return { thousands, columns: clips.map(({ label, views }, index) => ({ label, value: views, display: written(views), highlight: highlight && index === tallest })) };
}
