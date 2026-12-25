/** Ways to the parts of a long page, in one light line: each `id` is a part's. On phones the line scrolls inside its own box. */
export function SectionLinks({ label, sections }: { label: string; sections: readonly { id: string; label: string }[] }) {
  return (
    <nav aria-label={label} className="min-w-0 border-b border-line">
      <ul className="-mx-1.5 flex no-scrollbar gap-1 overflow-x-auto px-1.5">
        {sections.map((section) => (
          <li key={section.id} className="shrink-0">
            {/* A plain anchor: the same page, so the browser itself moves the focus with it. */}
            <a
              href={`#${section.id}`}
              className="text-small inline-flex min-h-11 items-center rounded-[8px] px-3 font-semibold whitespace-nowrap text-muted underline-offset-4 -outline-offset-2 transition-colors duration-150 hover:text-ink hover:underline lg:min-h-10"
            >
              {section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
