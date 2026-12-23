import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { clipperOffers, clipperViewOf } from '@/lib/campaigns/offers';
import type { ClipperCampaign, ClipperStatus } from '@/lib/campaigns/types';
import { formatDate, formatPercent } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { PercentBar } from '@/components/campaigns/percent-bar';
import { PlatformMarks } from '@/components/campaigns/platform-marks';
import { CampaignStatusChip, ParticipantChip } from '@/components/campaigns/status-chips';
import { DemoChip } from '@/components/ui/chips';
import { StatusChip } from '@/components/ui/status-chip';
import { closedToNewcomer, endPassed, rewardsOf, showsBudget } from './view';

/**
 * One campaign in a clipper's list: what a clip earns, how much is left as a share, and
 * where this clipper stands in it. No amount of the budget and no fee (BR-8.3).
 */
export async function CampaignCard({ campaign, standing, now, locale }: { campaign: ClipperCampaign; standing: ClipperStatus; now: Date; locale: Locale }) {
  const t = await getTranslations('clipperCampaigns.card');
  const view = clipperViewOf({ row: campaign, standing, now });
  const closed = closedToNewcomer(view, clipperOffers(view, campaign, now), campaign.status);
  const running = showsBudget(campaign);
  const day = (chunks: ReactNode) => <span className="whitespace-nowrap">{chunks}</span>;
  return (
    // The whole card is the title's link: the link is stretched over it, so it is read out as the title alone.
    <li className="relative flex min-w-0 flex-col gap-4 rounded-card bg-surface p-[clamp(16px,3vw,24px)] shadow-card">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-small font-semibold text-muted [overflow-wrap:anywhere]">
          <LocalText ar={campaign.brand_name_ar} en={campaign.brand_name_en} locale={locale} />
        </p>
        <h2 className="t-h3 [overflow-wrap:anywhere]">
          <Link href={`/clipper/campaigns/${campaign.id}`} className="underline-offset-4 after:absolute after:inset-0 after:rounded-card hover:underline">
            <LocalText ar={campaign.title_ar} en={campaign.title_en} locale={locale} />
          </Link>
        </h2>
      </div>
      {campaign.status !== 'active' || campaign.participation !== null || view === 'terms_changed' || closed || campaign.is_demo ? (
        <div className="flex flex-wrap gap-1.5">
          {campaign.participation !== null ? <ParticipantChip status={campaign.participation} /> : null}
          {view === 'terms_changed' ? <StatusChip tone="wait">{t('changed')}</StatusChip> : null}
          {campaign.status !== 'active' ? <CampaignStatusChip status={campaign.status} /> : null}
          {closed ? <StatusChip tone="mute">{t('closed')}</StatusChip> : null}
          {campaign.is_demo ? <DemoChip /> : null}
        </div>
      ) : null}
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        {rewardsOf(campaign).map((reward) => (
          <p key={reward.kind} className="flex flex-col gap-0.5">
            <Amount halalas={reward.halalas} locale={locale} size="stat" />
            <span className="text-label font-semibold text-muted">{t(reward.kind)}</span>
          </p>
        ))}
      </div>
      <PlatformMarks platforms={campaign.platforms} />
      {running ? (
        // At the foot of the card, so that the bars of a row stand on one line.
        <div className="mt-auto flex min-w-0 flex-col gap-3">
          <PercentBar
            label={t('budget')}
            percent={campaign.budget_remaining_pct}
            valueText={formatPercent(campaign.budget_remaining_pct ?? 0, locale)}
            emptyText={t('budgetUnknown')}
          />
          {campaign.ends_at !== null ? (
            <p className="text-small text-muted">{t.rich(endPassed(campaign, now) ? 'endPassed' : 'ends', { date: formatDate(campaign.ends_at, locale), day })}</p>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
