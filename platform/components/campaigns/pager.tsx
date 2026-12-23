import { getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { buttonClass } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { addressOf } from './address';

/**
 * Previous and next pages of a list kept in the address, with the other values of the
 * address left as they are. A second list on the same page pages with a `param` of its own,
 * and `anchor` is the id of the card it returns to. Nothing when there is one page.
 */
export async function Pager({
  pathname,
  query,
  page,
  hasPrevious,
  hasNext,
  param = 'page',
  anchor,
}: {
  pathname: string;
  /** The values of the address to keep, by name. */
  query: Record<string, string | null | undefined>;
  page: number;
  hasPrevious: boolean;
  hasNext: boolean;
  param?: string;
  anchor?: string;
}) {
  if (!hasPrevious && !hasNext) return null;
  const t = await getTranslations('campaignParts.pager');
  // The first page has no number in the address: it is the same address the menu leads to.
  const to = (target: number) => addressOf(pathname, { ...query, [param]: target > 1 ? String(target) : undefined }, anchor);
  return (
    <nav aria-label={t(param === 'activity' || param === 'people' ? param : 'label')} className="flex flex-wrap items-center justify-between gap-2">
      {hasPrevious ? (
        <Link href={to(page - 1)} rel="prev" className={buttonClass('secondary')}>
          <Icon name="arrow" flip className="size-5 rotate-180" />
          {t('previous')}
        </Link>
      ) : (
        <span />
      )}
      <span className="text-small text-muted" aria-current="page">
        {t('page', { page })}
      </span>
      {hasNext ? (
        <Link href={to(page + 1)} rel="next" className={buttonClass('secondary')}>
          {t('next')}
          <Icon name="arrow" flip />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
