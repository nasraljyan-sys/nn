/**
 * Placeholder lockup (design system §8). The final mark is an open decision;
 * nothing else depends on this component's internals, so it can be swapped in one place.
 * With an empty label, the mark alone: the link around it says whose it is.
 */
export function Logo({ label, className = '' }: { label: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 32 32" className="size-7 shrink-0">
        <rect width="32" height="32" rx="9" className="fill-blue-600" />
        <path d="M11 23 21 9" className="stroke-surface" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
      {label ? <span className="font-display text-[23px] leading-none font-black">{label}</span> : null}
    </span>
  );
}
