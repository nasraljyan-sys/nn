/**
 * Placeholder lockup (design system §8). The final mark is an open decision;
 * nothing else depends on this component's internals, so it can be swapped in one place.
 */
export function Logo({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg aria-hidden="true" viewBox="0 0 32 32" className="size-8 shrink-0">
        <rect width="32" height="32" rx="9" className="fill-blue-600" />
        <path d="M11 23 21 9" className="stroke-surface" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
      <span className="font-display text-[22px] leading-none font-black" dir="ltr">
        {label}
      </span>
    </span>
  );
}
