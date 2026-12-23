import { useTranslations } from 'next-intl';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';

/** From one day to another, in every list and header. The line may break between the two days, never inside one. */
export function Period({ start, end, locale }: { start: string; end: string; locale: Locale }) {
  const t = useTranslations('campaignParts');
  return t.rich('period', {
    start: formatDate(start, locale),
    end: formatDate(end, locale),
    day: (chunks) => <span className="whitespace-nowrap">{chunks}</span>,
  });
}
