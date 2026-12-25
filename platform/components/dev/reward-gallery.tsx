import { getLocale, getTranslations } from 'next-intl/server';
import type { Locale } from '@/lib/i18n/routing';
import { viewsByDay, type CountedReading } from '@/lib/results/days';
import { flagSeverities, flagStatuses, holdStatuses, readingStatuses } from '@/lib/rewards/vocabulary';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { FlagChip, HoldChip, ReadingChip, SeverityChip } from '@/components/rewards/chips';
import { DayColumns } from '@/components/results/day-columns';
import { Card } from '@/components/ui/card';

/** Invented readings of six clips over twelve days. */
const readings: CountedReading[] = Array.from({ length: 24 }, (_, i) => ({
  clip_id: `clip-${i % 6}`,
  platform: (['tiktok', 'tiktok', 'youtube'] as const)[i % 3]!,
  views: 4_000 + (i % 6) * 2_600 + Math.floor(i / 6) * 9_300,
  captured_at: `2026-12-${String(3 + Math.floor(i / 2)).padStart(2, '0')}T10:00:00Z`,
}));

/** The gallery's views and rewards group: every state a reading, a flag or a reward can be in. */
export async function RewardGallery() {
  const t = await getTranslations('gallery.rewards');
  const tr = await getTranslations('reports.days');
  const days = viewsByDay(readings);
  const row = (chips: React.ReactNode) => <span className="flex min-w-0 flex-wrap items-center gap-2">{chips}</span>;
  return (
    <Card title={t('title')} lead={t('lead')}>
      <DefinitionList
        columns={2}
        items={[
          {
            label: t('reading'),
            value: row(
              <>
                {readingStatuses.map((status) => (
                  <ReadingChip key={status} status={status} counted />
                ))}
                <ReadingChip status="approved" counted={false} />
              </>,
            ),
          },
          { label: t('flag'), value: row(flagStatuses.map((status) => <FlagChip key={status} status={status} />)) },
          { label: t('severity'), value: row(flagSeverities.map((severity) => <SeverityChip key={severity} severity={severity} />)) },
          {
            label: t('hold'),
            value: row(
              <>
                {holdStatuses.map((status) => (
                  <HoldChip key={status} status={status} blocked={null} />
                ))}
                <HoldChip status="held" blocked="flag" />
              </>,
            ),
          },
        ]}
      />
      {days ? (
        <div className="flex min-w-0 flex-col gap-3 border-t border-line-soft pt-4">
          <h3 className="t-h4">{tr('title')}</h3>
          <DayColumns series={days} locale={(await getLocale()) as Locale} />
        </div>
      ) : null}
    </Card>
  );
}
