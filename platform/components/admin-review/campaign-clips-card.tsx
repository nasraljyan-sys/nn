import { getTranslations } from 'next-intl/server';
import type { AgencyRole } from '@/lib/auth/context';
import { agencyHas } from '@/lib/auth/permissions';
import type { ClipCounts } from '@/lib/clips/types';
import { Link } from '@/lib/i18n/navigation';
import { formatCount } from '@/lib/money';
import { FactRows } from '@/components/admin-ops/rows';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';

/** On the campaign's page: how its clips stand, the ways to what follows from them, and that it cannot be settled before they are decided (BR-2.8). */
export async function CampaignClipsCard({ campaignId, counts, roles }: { campaignId: string; counts: ClipCounts; roles: readonly AgencyRole[] }) {
  const t = await getTranslations('adminReview.campaignCard');
  const tc = await getTranslations('clips.show');
  const links: { key: 'open' | 'views' | 'flags' | 'rewards'; href: string; who: AgencyRole[] }[] = [
    { key: 'open', href: `/admin/review?campaign=${campaignId}&show=all`, who: ['reviewer', 'campaign_manager'] },
    { key: 'views', href: `/admin/views?campaign=${campaignId}&show=due`, who: ['reviewer'] },
    { key: 'flags', href: `/admin/flags?campaign=${campaignId}`, who: ['reviewer', 'campaign_manager'] },
    { key: 'rewards', href: `/admin/rewards?campaign=${campaignId}`, who: ['finance'] },
  ];
  const rows = (['waiting', 'needs_changes', 'approved', 'rejected'] as const).map((name) => ({ label: tc(name), value: <span className="num font-bold">{formatCount(counts[name])}</span> }));
  return (
    <Card title={t('title')}>
      <FactRows items={rows} />
      {counts.waiting + counts.needs_changes > 0 ? <p className="text-label text-muted">{t('settlement')}</p> : null}
      <ul className="-mb-2 flex flex-col divide-y divide-line-soft border-t border-line-soft">
        {links
          .filter(({ who }) => agencyHas({ agency_roles: roles }, who))
          .map(({ key, href }) => (
            <li key={key}>
              <Link href={href} className="text-small group flex min-h-11 items-center justify-between gap-3 font-semibold text-blue-700 lg:min-h-10">
                <span className="underline-offset-4 group-hover:underline">{t(key)}</span>
                <Icon name="arrow" flip className="size-4" />
              </Link>
            </li>
          ))}
      </ul>
    </Card>
  );
}
