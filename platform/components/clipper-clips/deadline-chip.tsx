import { getTranslations } from 'next-intl/server';
import { isPast, spanOf } from '@/lib/clips/time';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { Icon } from '@/components/ui/icon';
import { StatusChip } from '@/components/ui/status-chip';

/** How long is left to send a clip back, as counted when the page was drawn. The moment itself stands somewhere beside it (`TimeLeft`, or `title` here). */
export async function DeadlineChip({ until, locale }: { until: string; locale: Locale }) {
  const t = await getTranslations('clipParts.time');
  const now = new Date();
  const { unit, count } = spanOf(now, new Date(until));
  const past = isPast(until, now);
  return (
    <StatusChip tone={past ? 'no' : 'wait'} dot={false}>
      <Icon name="clock" className="size-3.5" />
      <time dateTime={until} title={formatDateTime(until, locale)}>
        {past ? t('passed') : t(`left.${unit}`, { count, shown: formatCount(count) })}
      </time>
    </StatusChip>
  );
}
