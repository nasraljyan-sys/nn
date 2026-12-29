import type { ReactNode } from 'react';
import { Icon } from '@/components/ui/icon';
import { surfaceClass } from '@/components/ui/card';

/** A surface that starts closed: its title and one line of what is in it, and the rest on demand. For what was settled long ago and is only looked up. */
export function FoldCard({ title, line, children }: { title: string; line?: ReactNode; children: ReactNode }) {
  return (
    <details className={`group ${surfaceClass}`}>
      <summary className="grid min-h-14 cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] content-center items-center gap-x-4 rounded-card px-4 py-3 hover:bg-paper md:px-5 [&::-webkit-details-marker]:hidden">
        <h2 className="t-h4 min-w-0">{title}</h2>
        <Icon name="chevron" className={`size-5 text-muted transition-transform duration-100 group-open:rotate-180 ${line ? 'row-span-2 group-open:row-span-1' : ''}`} />
        {line ? <span className="text-small line-clamp-1 min-w-0 text-muted group-open:hidden">{line}</span> : null}
      </summary>
      <div className="flex min-w-0 flex-col gap-4 border-t border-line-soft p-4 md:p-5">{children}</div>
    </details>
  );
}
