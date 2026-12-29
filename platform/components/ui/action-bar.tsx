import type { ReactNode } from 'react';

/**
 * The decision of a screen, kept within reach of the thumb: on phones and tablets it sticks
 * above the bar at the bottom, from 1024px it stands where it is written.
 */
export function ActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-[calc(60px+env(safe-area-inset-bottom))] z-30 -mx-4 flex items-center gap-2 border-t border-line bg-surface px-4 py-3 *:max-lg:flex-1 md:-mx-6 md:px-6 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0 print:hidden">
      {children}
    </div>
  );
}
