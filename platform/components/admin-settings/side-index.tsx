/** The parts of a long page: a row that scrolls inside its own box on small screens, a list that stays beside the page from 1200px. */
export function SideIndex({ label, parts }: { label: string; parts: readonly { id: string; label: string }[] }) {
  return (
    <nav aria-label={label} className="min-w-0 desk:sticky desk:top-12">
      {/* The padding leaves room for the focus ring, which the scrolling box would cut. */}
      <ul className="-mx-1.5 flex no-scrollbar gap-2 overflow-x-auto p-1.5 desk:mx-0 desk:flex-col desk:gap-0 desk:overflow-visible desk:p-0">
        {parts.map((part) => (
          <li key={part.id} className="shrink-0">
            {/* A plain anchor: the same page, so the browser itself moves the focus with it. */}
            <a
              href={`#${part.id}`}
              className="text-small inline-flex min-h-11 items-center rounded-control bg-surface px-3.5 font-semibold whitespace-nowrap text-muted ring-1 ring-line transition-colors duration-150 ring-inset hover:text-ink desk:flex desk:min-h-10 desk:bg-transparent desk:px-3 desk:py-1.5 desk:leading-snug desk:font-medium desk:whitespace-normal desk:ring-0 desk:hover:bg-line-soft"
            >
              {part.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
