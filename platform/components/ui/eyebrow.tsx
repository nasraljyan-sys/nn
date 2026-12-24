import type { ReactNode } from 'react';

/** The name of a public page or of one of its parts: our slash in an ink tile, then the words. */
export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-control bg-surface py-1 ps-1 pe-3 text-[13px] font-medium text-ink ring-1 ring-line ring-inset ${className}`}>
      <span className="grid h-6 w-8 place-items-center rounded-chip bg-ink">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M5.6 11.4 10.4 4.6" className="stroke-surface" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
      {children}
    </span>
  );
}
