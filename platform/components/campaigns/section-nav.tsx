import { Icon } from '@/components/ui/icon';

/** Ways to the cards of a long page: each `id` is a card's. On phones the row scrolls inside its own box. */
export function SectionNav({ label, sections }: { label: string; sections: readonly { id: string; label: string }[] }) {
  return (
    <nav aria-label={label} className="min-w-0">
      {/* The padding leaves room for the focus ring, which the scrolling box would cut. */}
      <ul className="-mx-1.5 flex no-scrollbar gap-2 overflow-x-auto p-1.5 desk:flex-wrap">
        {sections.map((section) => (
          <li key={section.id} className="shrink-0">
            {/* A plain anchor: the same page, so the browser itself moves the focus with it. */}
            <a
              href={`#${section.id}`}
              className="text-small inline-flex min-h-11 items-center gap-1.5 rounded-control bg-surface px-3 font-semibold whitespace-nowrap text-muted ring-1 ring-line transition-colors duration-150 ring-inset hover:text-ink"
            >
              {section.label}
              <Icon name="chevron" className="size-4 text-muted" />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
