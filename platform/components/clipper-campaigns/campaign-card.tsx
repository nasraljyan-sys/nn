import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { clipperOffers, clipperViewOf } from '@/lib/campaigns/offers';
import type { ClipperCampaign, ClipperStatus } from '@/lib/campaigns/types';
import { formatDate, formatPercent } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { CampaignStatusChip, ParticipantChip } from '@/components/campaigns/status-chips';
import { DemoChip } from '@/components/ui/chips';
import { PlatformIcon } from '@/components/ui/platform-icon';
import { StatusChip } from '@/components/ui/status-chip';
import { CampaignCover } from './campaign-cover';
import { ShareLeft } from './share-left';
import { closedToNewcomer, endPassed, rewardsOf, showsBudget } from './view';

/**
 * One campaign in a clipper's list, as a poster: on it what a clip earns and how much is left
 * as a share, under it its name and where this clipper stands in it. No amount of the budget
 * and no fee (BR-8.3).
 */
export async function CampaignCard({
  campaign,
  standing,
  now,
  locale,
  level = 2,
  className = '',
}: {
  campaign: ClipperCampaign;
  standing: ClipperStatus;
  now: Date;
  locale: Locale;
  /** 3 where the list has a heading of its own. */
  level?: 2 | 3;
  /** The width of the card where the list does not set it. */
  className?: string;
}) {
  const t = await getTranslations('clipperCampaigns.card');
  const tp = await getTranslations('platforms');
  const view = clipperViewOf({ row: campaign, standing, now });
  const closed = closedToNewcomer(view, clipperOffers(view, campaign, now), campaign.status);
  const running = showsBudget(campaign);
  const [first, ...others] = rewardsOf(campaign);
  const day = (chunks: ReactNode) => <span className="whitespace-nowrap">{chunks}</span>;
  const Title = level === 2 ? 'h2' : 'h3';
  return (
    // The whole card is the title's link: the link is stretched over it, so it is read out as the title alone.
    <li className={`group relative flex min-w-0 flex-col gap-3 ${className}`}>
      <CampaignCover file={campaign.cover_file_id} sizes="(width < 48rem) 92vw, 420px" quiet={!running} className="flex min-h-[228px] flex-col justify-between gap-6 rounded-card">
        <div className="flex items-start justify-between gap-3 px-4 pt-3.5">
          <p className="t-h3 min-w-0 [overflow-wrap:anywhere]">
            <LocalText ar={campaign.brand_name_ar} en={campaign.brand_name_en} locale={locale} />
          </p>
          <ul className="flex shrink-0 items-center gap-2.5 pt-1.5">
            {campaign.platforms.map((platform) => (
              <li key={platform} className="inline-flex">
                <PlatformIcon platform={platform} className="size-[18px]" />
                <span className="sr-only">{tp(platform)}</span>
              </li>
            ))}
          </ul>
        </div>
        {/* A campaign that is over has a dark cover already: a dark box on it would only cut its picture. */}
        <div className={`flex max-w-[360px] min-w-0 flex-col gap-2.5 ${running ? 'm-2 mt-0 rounded-control bg-ink px-3.5 py-3' : 'px-4 pb-4'}`}>
          {first ? (
            <p className="flex flex-wrap items-baseline justify-between gap-x-3">
              <Amount halalas={first.halalas} locale={locale} size="stat" />
              <span className="text-label text-blue-on">{t(first.kind)}</span>
            </p>
          ) : null}
          {others.map((reward) => (
            <p key={reward.kind} className="text-small flex flex-wrap items-baseline justify-between gap-x-3">
              <Amount halalas={reward.halalas} locale={locale} />
              <span className="text-label text-blue-on">{t(reward.kind)}</span>
            </p>
          ))}
          {running ? <ShareLeft label={t('budget')} percent={campaign.budget_remaining_pct} valueText={formatPercent(campaign.budget_remaining_pct ?? 0, locale)} emptyText={t('budgetUnknown')} /> : null}
        </div>
      </CampaignCover>
      <div className="flex min-w-0 flex-col gap-1 px-0.5">
        <Title className="t-h4 [overflow-wrap:anywhere]">
          <Link href={`/clipper/campaigns/${campaign.id}`} className="underline-offset-4 after:absolute after:inset-0 after:rounded-card hover:underline">
            <LocalText ar={campaign.title_ar} en={campaign.title_en} locale={locale} />
          </Link>
        </Title>
        {campaign.min_views > 0 || campaign.clip_cap !== null ? (
          <p className="text-small flex flex-wrap gap-x-4 text-muted">
            {campaign.min_views > 0 ? <span>{t('from', { views: formatCount(campaign.min_views) })}</span> : null}
            {campaign.clip_cap !== null ? (
              <span>
                {t.rich('cap', { amount: () => <Amount key="cap" halalas={campaign.clip_cap} locale={locale} /> })}
              </span>
            ) : null}
          </p>
        ) : null}
        {running && campaign.ends_at !== null ? (
          <p className="text-small text-muted">{t.rich(endPassed(campaign, now) ? 'endPassed' : 'ends', { date: formatDate(campaign.ends_at, locale), day })}</p>
        ) : null}
        {campaign.status !== 'active' || campaign.participation !== null || view === 'terms_changed' || closed || campaign.is_demo ? (
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {campaign.participation !== null ? <ParticipantChip status={campaign.participation} /> : null}
            {view === 'terms_changed' ? <StatusChip tone="wait">{t('changed')}</StatusChip> : null}
            {campaign.status !== 'active' ? <CampaignStatusChip status={campaign.status} /> : null}
            {closed ? <StatusChip tone="mute">{t('closed')}</StatusChip> : null}
            {campaign.is_demo ? <DemoChip /> : null}
          </div>
        ) : null}
      </div>
    </li>
  );
}
