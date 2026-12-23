import { getTranslations } from 'next-intl/server';
import { isPast, spanOf } from '@/lib/clips/time';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';

/**
 * A deadline and how far it is, as counted when the page was drawn. The moment itself always
 * stands beside the span, so a page left open never misleads.
 */
export async function TimeLeft({ until, locale }: { until: string; locale: Locale }) {
  const t = await getTranslations('clipParts.time');
  const now = new Date();
  const { unit, count } = spanOf(now, new Date(until));
  return (
    <span>
      <time dateTime={until}>{formatDateTime(until, locale)}</time>
      {' · '}
      <span className="whitespace-nowrap">{isPast(until, now) ? t('passed') : t(`left.${unit}`, { count, shown: formatCount(count) })}</span>
    </span>
  );
}

/** How long a clip or an account has been waiting for somebody. */
export async function WaitedSince({ since, locale }: { since: string; locale: Locale }) {
  const t = await getTranslations('clipParts.time');
  const { unit, count } = spanOf(new Date(since), new Date());
  return (
    <time dateTime={since} title={formatDateTime(since, locale)} className="whitespace-nowrap">
      {t(`waited.${unit}`, { count, shown: formatCount(count) })}
    </time>
  );
}
