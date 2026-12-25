import type { ReactNode } from 'react';

/**
 * Lays the definition list inside it out as lines — the label on one side, its value on the
 * other, a note under both — which is how terms and facts read in a narrow column and on a
 * phone. The words stay those of the shared lists.
 */
export function AsRows({ children }: { children: ReactNode }) {
  return (
    <div className="-my-2 min-w-0 [&>dl]:flex [&>dl]:flex-col [&>dl]:gap-0 [&>dl>div]:grid [&>dl>div]:grid-cols-[auto_minmax(0,1fr)] [&>dl>div]:items-baseline [&>dl>div]:gap-x-5 [&>dl>div]:border-b [&>dl>div]:border-line-soft [&>dl>div]:py-2 [&>dl>div:last-child]:border-0 [&_dd]:justify-self-end [&_dd]:text-end [&_dd+dd]:col-span-2 [&_dd+dd]:justify-self-start [&_dd+dd]:text-start">
      {children}
    </div>
  );
}
