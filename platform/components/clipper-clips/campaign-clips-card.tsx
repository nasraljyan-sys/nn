import { getTranslations } from 'next-intl/server';
import type { ClipCounts, SubmitStanding } from '@/lib/clips/types';
import { Link } from '@/lib/i18n/navigation';
import { ClipCountsList } from '@/components/clips/clip-counts-list';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

/** On a campaign's page: how the clipper's clips in it stand, and whether it takes another one now. */
export async function CampaignClipsCard({ campaignId, counts, standing }: { campaignId: string; counts: ClipCounts; standing: SubmitStanding }) {
  const t = await getTranslations('clipperClips.campaignCard');
  return (
    <Card title={t('title')}>
      {counts.total > 0 ? <ClipCountsList counts={counts} items={['waiting', 'needs_changes', 'approved', 'rejected']} /> : <p className="text-body text-muted">{t('none')}</p>}
      {standing !== 'open' ? <p className="text-body">{t(`notOpen.${standing}`)}</p> : null}
      <div className="flex flex-wrap gap-3 empty:hidden">
        {standing === 'open' ? (
          <Link href={`/clipper/clips/submit?campaign=${campaignId}`} className={buttonClass()}>
            {t('submit')}
          </Link>
        ) : null}
        {counts.total > 0 ? (
          <Link href={`/clipper/clips?campaign=${campaignId}`} className={buttonClass('secondary')}>
            {t('mine')}
          </Link>
        ) : null}
      </div>
    </Card>
  );
}
