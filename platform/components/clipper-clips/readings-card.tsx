import { getTranslations } from 'next-intl/server';
import type { Locale } from '@/lib/i18n/routing';
import type { ClipResults } from '@/lib/results/narrow';
import { ClipViews } from '@/components/results/figures';
import { Card } from '@/components/ui/card';
import { StatusChip } from '@/components/ui/status-chip';

/** Every approved reading of the clip but the one its head already shows. Nothing when there is no other. */
export async function ReadingsCard({ results, locale }: { results: ClipResults; locale: Locale }) {
  const { figure } = results;
  const older = results.readings.filter((reading) => !(reading.counted && reading.views === figure?.views && reading.captured_at === figure.captured_at));
  if (older.length === 0) return null;
  const t = await getTranslations('results.clip');
  return (
    <Card title={t('history')}>
      <ul className="-my-3 flex min-w-0 flex-col divide-y divide-line-soft">
        {older.map((reading) => (
          <li key={reading.snapshot_id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
            <ClipViews figure={reading} locale={locale} />
            {reading.counted ? null : <StatusChip tone="mute">{t('late')}</StatusChip>}
          </li>
        ))}
      </ul>
    </Card>
  );
}
