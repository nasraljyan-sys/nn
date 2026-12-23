'use client';

import type { ReactNode, RefObject } from 'react';
import { Alert } from '@/components/ui/alert';

/** What the server answered, above the form, and where the reader is taken. Nothing before an answer. */
export function FormAnswer({ at, error, done }: { at: RefObject<HTMLDivElement | null>; error: string | null; done: ReactNode }) {
  if (!error && !done) return null;
  return (
    <div ref={at} tabIndex={-1} className="scroll-mt-24">
      <Alert tone={error ? 'no' : 'ok'}>{error ?? done}</Alert>
    </div>
  );
}
