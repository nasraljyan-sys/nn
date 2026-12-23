'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';

/** What a command did, once its own card has gone from the page. */
export function DoneNote({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  // The button that was pressed is gone: focus goes to what it did.
  useEffect(() => box.current?.focus(), []);
  return (
    <div ref={box} tabIndex={-1} className="scroll-mt-24">
      <Alert tone="ok">{children}</Alert>
    </div>
  );
}
