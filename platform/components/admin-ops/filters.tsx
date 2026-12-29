import { addressOf } from '@/components/campaigns/address';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';

export interface FilterOption {
  value: string | undefined;
  label: string;
  /** How many there are, when the page knows. For the eye: the name of the link stays the word alone. */
  count?: number;
}

/**
 * The filters of a working list in one light line: the chosen one is filled, the others are
 * plain words with their count. Links in the address, as `FilterLinks`; choosing one starts at
 * the first page. On phones the line scrolls inside its own box.
 */
export function Filters({
  label,
  pathname,
  param,
  current,
  options,
  keep = {},
}: {
  label: string;
  pathname: string;
  param: string;
  current: string | undefined;
  options: FilterOption[];
  keep?: Record<string, string | null | undefined>;
}) {
  const id = `filter-${param}`;
  return (
    <nav aria-labelledby={id} className="min-w-0">
      <span id={id} className="sr-only">
        {label}
      </span>
      <ul className="-mx-1.5 flex no-scrollbar gap-1 overflow-x-auto p-1.5">
        {options.map((option) => {
          const chosen = option.value === current;
          return (
            <li key={option.value ?? ''} className={`shrink-0 ${chosen ? '[scroll-initial-target:nearest]' : ''}`}>
              <Link
                href={addressOf(pathname, { ...keep, page: undefined, [param]: option.value })}
                aria-current={chosen ? 'true' : undefined}
                className={`text-small inline-flex min-h-11 items-center gap-1.5 rounded-[8px] px-3 font-semibold whitespace-nowrap transition-colors duration-150 lg:min-h-8.5 ${chosen ? 'bg-ink text-surface' : 'text-muted hover:bg-line-soft hover:text-ink'}`}
              >
                {option.label}
                {option.count !== undefined ? (
                  <span aria-hidden="true" className={`num ${chosen ? '' : 'text-ink'}`}>
                    {formatCount(option.count)}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The filters of a page side by side where there is room, one above the other on phones. */
export function FilterBar({ children }: { children: React.ReactNode }) {
  return <div className="flex min-w-0 flex-col gap-x-6 gap-y-0 *:min-w-0 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">{children}</div>;
}
