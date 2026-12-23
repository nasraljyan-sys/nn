import { getTranslations } from 'next-intl/server';
import type { ClipCounts } from '@/lib/clips/types';
import { Link } from '@/lib/i18n/navigation';
import { ClipCountsList } from '@/components/clips/clip-counts-list';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

/** On the campaign's page: how its clips stand, and that it cannot be settled before they are decided (BR-2.8). */
export async function CampaignClipsCard({ campaignId, counts, canOpen }: { campaignId: string; counts: ClipCounts; canOpen: boolean }) {
  const t = await getTranslations('adminReview.campaignCard');
  return (
    <Card title={t('title')}>
      <ClipCountsList counts={counts} items={['waiting', 'needs_changes', 'approved', 'rejected']} />
      {counts.waiting + counts.needs_changes > 0 ? <p className="text-small text-muted">{t('settlement')}</p> : null}
      {canOpen ? (
        <div>
          <Link href={`/admin/review?campaign=${campaignId}&show=all`} className={buttonClass('secondary')}>
            {t('open')}
          </Link>
        </div>
      ) : null}
    </Card>
  );
}
