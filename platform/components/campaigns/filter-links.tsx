import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { addressOf } from './address';

/**
 * The filters of a list, as links in the address: a filtered list can be reloaded, linked to
 * and gone back from. Choosing one starts again at the first page, so `page` is dropped even
 * when it is among the values to `keep`. The name of the group is read out, not shown: the
 * first choice says what is filtered ("All platforms"). On phones the row scrolls inside its own box; browsers that can, start it at the chosen filter.
 */
export function FilterLinks({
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
  /** `count` is how many stand under it, where the page knows. */
  options: { value: string | undefined; label: string; count?: number }[];
  keep?: Record<string, string | null | undefined>;
}) {
  const labelId = `filter-${param}`;
  return (
    <nav aria-labelledby={labelId} className="min-w-0">
      <span id={labelId} className="sr-only">
        {label}
      </span>
      {/* The padding leaves room for the focus ring, which the scrolling box would cut. */}
      <ul className="-mx-1.5 flex no-scrollbar gap-2 overflow-x-auto p-1.5">
        {options.map((option) => {
          const chosen = option.value === current;
          return (
            <li key={option.value ?? ''} className={`shrink-0 ${chosen ? '[scroll-initial-target:nearest]' : ''}`}>
              <Link
                href={addressOf(pathname, { ...keep, page: undefined, [param]: option.value })}
                aria-current={chosen ? 'true' : undefined}
                className={`text-small inline-flex min-h-11 items-center rounded-control px-3.5 font-semibold whitespace-nowrap transition-colors duration-150 ${chosen ? 'bg-ink text-surface' : 'bg-surface text-muted ring-1 ring-line ring-inset hover:text-ink'}`}
              >
                {option.label}
                {option.count === undefined ? null : (
                  <span className={`text-micro ms-2 leading-none font-bold ${chosen ? 'text-blue-300' : ''}`}>
                    {' '}
                    <span className="num">{formatCount(option.count)}</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
