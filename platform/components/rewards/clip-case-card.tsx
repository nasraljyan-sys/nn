import { getTranslations } from 'next-intl/server';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import type { ClipRewardDetail } from '@/lib/rewards/narrow';
import { ClipLink } from '@/components/clips/clip-link';
import { Handle } from '@/components/clips/handle';
import { TimeLeft } from '@/components/clips/time-left';
import { DefinitionList } from '@/components/campaigns/definition-list';
import { Card } from '@/components/ui/card';

/** Which clip this is, and until when its views count. */
export async function ClipCaseCard({ detail, locale }: { detail: ClipRewardDetail; locale: Locale }) {
  const t = await getTranslations('rewardParts.case');
  const { clip, clipper, account, campaign } = detail;
  return (
    <Card title={t('title')}>
      <ClipLink url={clip.url} platform={clip.platform} />
      <DefinitionList
        columns={2}
        items={[
          { label: t('clipper'), value: <bdi>{clipper.display_name}</bdi> },
          { label: t('account'), value: <Handle handle={account.handle} profileUrl={account.profile_url} /> },
          { label: t('submitted'), value: <time dateTime={clip.submitted_at}>{formatDateTime(clip.submitted_at, locale)}</time> },
          {
            label: t('window'),
            value: campaign.settled_at !== null ? t('settled') : clip.window_ends_at === null ? t('windowUnknown') : <TimeLeft until={clip.window_ends_at} locale={locale} />,
          },
        ]}
      />
    </Card>
  );
}
