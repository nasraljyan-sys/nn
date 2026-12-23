import type { ReactNode } from 'react';
import { Icon } from '@/components/ui/icon';

/**
 * A block that starts closed and opens on demand, at every width: an earlier version, a form
 * that is rarely needed. The browser's own `details`, so it needs no script. (`Disclosure`
 * of components/ui is a different thing: the menu button of small screens.)
 */
export function Fold({ summary, open, children }: { summary: ReactNode; /** Opens it for the person: something inside needs them. */ open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group rounded-control border border-line">
      <summary className="text-small flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-control px-4 py-2 font-semibold hover:text-blue-700 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">{summary}</span>
        <Icon name="chevron" className="size-5 text-muted transition-transform duration-100 group-open:rotate-180" />
      </summary>
      <div className="border-t border-line-soft p-4">{children}</div>
    </details>
  );
}
