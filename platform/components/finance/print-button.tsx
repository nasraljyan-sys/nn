'use client';

import { buttonClass } from '@/components/ui/button';

/** Opens the browser's own print window, which also saves as PDF. */
export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" className={buttonClass('secondary', 'print:hidden')} onClick={() => window.print()}>
      {label}
    </button>
  );
}
