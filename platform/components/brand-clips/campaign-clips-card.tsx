import { getTranslations } from 'next-intl/server';
import type { ClipCounts } from '@/lib/clips/types';
import { Link } from '@/lib/i18n/navigation';
import { ClipCountsList } from '@/components/clips/clip-counts-list';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

/** On the client's page of a campaign: how its clips stand, and whether its opinion is asked for. */
export async function CampaignClipsCard({ campaignId, counts, asksOpinion }: { campaignId: string; counts: ClipCounts; asksOpinion: boolean }) {
  const t = await getTranslations('brandClips.campaignCard');
  return (
    <Card title={t('title')} lead={t(asksOpinion ? 'opinionOn' : 'opinionOff')}>
      <ClipCountsList counts={counts} items={asksOpinion ? ['waiting', 'approved', 'rejected', 'awaiting_opinion'] : ['waiting', 'approved', 'rejected']} />
      <div>
        <Link href={`/brand/clips?campaign=${campaignId}`} className={buttonClass('secondary')}>
          {t('open')}
        </Link>
      </div>
    </Card>
  );
}
