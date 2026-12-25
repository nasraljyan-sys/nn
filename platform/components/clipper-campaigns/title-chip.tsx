import type { ReactNode } from 'react';

/**
 * A mark opposite a card's title, on the middle of the title's line. The card pulls whatever
 * stands there up by a little, to make room for a button; a mark is shorter than one, and
 * would sit above the line by itself.
 */
export function TitleChip({ children }: { children: ReactNode }) {
  return <span className="inline-flex min-h-9 items-center">{children}</span>;
}
