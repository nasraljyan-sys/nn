import { getTranslations } from 'next-intl/server';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import type { ClipResults } from '@/lib/results/narrow';
import { Amount } from '@/components/campaigns/amount';
import { DefinitionList, type Definition } from '@/components/campaigns/definition-list';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { StatusChip } from '@/components/ui/status-chip';
import { ClipViews } from './figures';

/** For the clipper: the views the agency approved, what they came to, and until when more will count. */
export async function ClipResultsCard({ results, locale }: { results: ClipResults; locale: Locale }) {
  const t = await getTranslations('results.clip');
  const { reward, readings } = results;
  // A part that is nothing is left out, but for the one that says the money is waited for.
  const parts = (['held', 'released', 'reserved', 'reversed', 'unrecovered', 'uncovered'] as const).filter((name) => reward[name] > 0);
  const items: Definition[] = parts.map((name) => ({ label: t(name), value: <Amount halalas={reward[name]} simulated={reward.is_simulated} locale={locale} /> }));
  if (results.window_ends_at !== null && readings.length + items.length > 0) {
    items.push({ label: t(results.window_open ? 'windowOpen' : 'windowOver'), value: <time dateTime={results.window_ends_at}>{formatDateTime(results.window_ends_at, locale)}</time> });
  }
  const older = readings.filter((reading) => !(reading.counted && reading.views === results.figure?.views && reading.captured_at === results.figure.captured_at));
  return (
    <Card title={t('title')}>
      {results.figure === null ? <p className="text-body text-muted">{t('none')}</p> : <ClipViews figure={results.figure} locale={locale} size="lg" />}
      {items.length > 0 ? <DefinitionList columns={2} items={items} /> : null}
      {older.length > 0 ? (
        <div className="flex flex-col gap-3 border-t border-line-soft pt-4">
          <h3 className="text-body font-bold">{t('history')}</h3>
          <ul className="flex min-w-0 flex-col gap-3">
            {older.map((reading) => (
              <li key={reading.snapshot_id} className="flex flex-wrap items-end gap-x-3 gap-y-1">
                <ClipViews figure={reading} locale={locale} />
                {reading.counted ? null : <StatusChip tone="mute">{t('late')}</StatusChip>}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {reward.held + reward.released + reward.reversed > 0 ? (
        <div>
          <Link href="/clipper/earnings" className={buttonClass('secondary')}>
            {t('toEarnings')}
          </Link>
        </div>
      ) : null}
    </Card>
  );
}
