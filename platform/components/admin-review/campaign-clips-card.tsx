import { getTranslations } from 'next-intl/server';
import type { AgencyRole } from '@/lib/auth/context';
import { agencyHas } from '@/lib/auth/permissions';
import type { ClipCounts } from '@/lib/clips/types';
import { Link } from '@/lib/i18n/navigation';
import { ClipCountsList } from '@/components/clips/clip-counts-list';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

/** On the campaign's page: how its clips stand, the ways to what follows from them, and that it cannot be settled before they are decided (BR-2.8). */
export async function CampaignClipsCard({ campaignId, counts, roles }: { campaignId: string; counts: ClipCounts; roles: readonly AgencyRole[] }) {
  const t = await getTranslations('adminReview.campaignCard');
  const links: { key: 'open' | 'views' | 'flags' | 'rewards'; href: string; who: AgencyRole[] }[] = [
    { key: 'open', href: `/admin/review?campaign=${campaignId}&show=all`, who: ['reviewer', 'campaign_manager'] },
    { key: 'views', href: `/admin/views?campaign=${campaignId}&show=due`, who: ['reviewer'] },
    { key: 'flags', href: `/admin/flags?campaign=${campaignId}`, who: ['reviewer', 'campaign_manager'] },
    { key: 'rewards', href: `/admin/rewards?campaign=${campaignId}`, who: ['finance'] },
  ];
  return (
    <Card title={t('title')}>
      <ClipCountsList counts={counts} items={['waiting', 'needs_changes', 'approved', 'rejected']} />
      {counts.waiting + counts.needs_changes > 0 ? <p className="text-small text-muted">{t('settlement')}</p> : null}
      <div className="flex flex-wrap gap-2">
        {links
          .filter(({ who }) => agencyHas({ agency_roles: roles }, who))
          .map(({ key, href }) => (
            <Link key={key} href={href} className={buttonClass('secondary')}>
              {t(key)}
            </Link>
          ))}
      </div>
    </Card>
  );
}
