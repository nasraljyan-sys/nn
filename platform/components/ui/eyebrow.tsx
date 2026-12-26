import type { ReactNode } from 'react';
import { PLAY } from './logo';

/** The name of a public page or of one of its parts: the logo's play sign in an ink tile, then the words. */
export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-control bg-surface py-1 ps-1 pe-3 text-[13px] font-medium text-ink ring-1 ring-line ring-inset ${className}`}>
      <span className="grid h-6 w-8 place-items-center rounded-chip bg-ink">
        <svg width="12" height="13" viewBox="957 240 106 112" aria-hidden="true">
          <path d={PLAY} className="fill-surface" />
        </svg>
      </span>
      {children}
    </span>
  );
}
