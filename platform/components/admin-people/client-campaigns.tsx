import { getTranslations } from 'next-intl/server';
import type { CampaignListItem } from '@/lib/campaigns/types';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { LocalText } from '@/components/campaigns/long-text';
import { Period } from '@/components/campaigns/period';
import { CampaignStatusChip } from '@/components/campaigns/status-chips';
import { DemoChip } from '@/components/ui/chips';

/** One client's campaigns, for the agency. */
export async function ClientCampaigns({ rows, locale }: { rows: CampaignListItem[]; locale: Locale }) {
  const t = await getTranslations('adminClients.campaigns');
  const days = (row: CampaignListItem) =>
    row.starts_at !== null && row.ends_at !== null ? <Period start={row.starts_at} end={row.ends_at} locale={locale} /> : <span className="text-muted">{t('noDays')}</span>;
  return (
    <ul aria-label={t('caption')} className="flex min-w-0 flex-col divide-y divide-line-soft border-t border-line-soft">
      {rows.map((row) => (
        <li key={row.id} className="relative grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors duration-100 hover:bg-paper md:grid-cols-[minmax(0,1fr)_7.5rem_17rem] md:px-5">
          <div className="flex min-w-0 flex-col items-start">
            {/* The whole row opens the campaign; the link is its title. */}
            <Link href={`/admin/campaigns/${row.id}`} className="text-body font-semibold underline-offset-4 [overflow-wrap:anywhere] after:absolute after:inset-0 hover:underline">
              <LocalText ar={row.title_ar} en={row.title_en} locale={locale} />
            </Link>
            <span className="flex flex-wrap items-center gap-x-2 text-muted">
              <span dir="ltr" className="num text-micro">
                {row.code}
              </span>
              {row.is_demo ? <DemoChip /> : null}
            </span>
          </div>
          <span>
            <CampaignStatusChip status={row.status} />
          </span>
          <span className="text-label col-span-2 md:col-span-1">{days(row)}</span>
        </li>
      ))}
    </ul>
  );
}
