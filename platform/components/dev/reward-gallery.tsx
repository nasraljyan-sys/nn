import { getTranslations } from 'next-intl/server';
import { flagSeverities, flagStatuses, holdStatuses, readingStatuses } from '@/lib/rewards/vocabulary';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { FlagChip, HoldChip, ReadingChip, SeverityChip } from '@/components/rewards/chips';
import { Card } from '@/components/ui/card';

/** The gallery's views and rewards group: every state a reading, a flag or a reward can be in. */
export async function RewardGallery() {
  const t = await getTranslations('gallery.rewards');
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
    </Card>
  );
}
