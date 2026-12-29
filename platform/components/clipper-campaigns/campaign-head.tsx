import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { ClipperCampaign } from '@/lib/campaigns/types';
import { formatDate, formatPercent } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { CampaignStatusChip, ParticipantChip } from '@/components/campaigns/status-chips';
import { DemoChip } from '@/components/ui/chips';
import { PlatformIcon } from '@/components/ui/platform-icon';
import { CoverPicture } from './campaign-cover';
import { ShareLeft } from './share-left';
import { rewardsOf, showsBudget } from './view';

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 border-b border-surface/14 py-2.5 last:border-0">
      <dt className="text-label text-blue-on">{label}</dt>
      <dd className="text-small font-semibold">{children}</dd>
    </div>
  );
}

/**
 * The head of one campaign: whose it is, what a clip earns, and what decides whether to join.
 * Dark, as the only surface of its kind on the page. A share of the budget, never an amount of
 * it (BR-8.3).
 */
export async function CampaignHead({ campaign, action, locale }: { campaign: ClipperCampaign; action?: ReactNode; locale: Locale }) {
  const t = await getTranslations('clipperCampaigns');
  const tt = await getTranslations('campaigns.terms');
  const tp = await getTranslations('platforms');
  const running = showsBudget(campaign);
  const day = (moment: string) => <span className="whitespace-nowrap">{formatDate(moment, locale)}</span>;
  return (
    <header className="relative isolate grid min-w-0 gap-x-10 gap-y-6 overflow-hidden rounded-card bg-ink p-5 text-surface md:p-7 desk:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      {/* Its cover, or without one the logo's cut. What stands over it is white, which reads on both. */}
      {campaign.cover_file_id !== null ? (
        <CoverPicture file={campaign.cover_file_id} sizes="(width < 80rem) 100vw, 1100px" words="all" />
      ) : (
        <svg aria-hidden="true" viewBox="0 0 320 320" preserveAspectRatio="xMaxYMid slice" className="absolute inset-y-0 end-0 -z-10 h-full w-3/5 overflow-visible opacity-60 rtl:-scale-x-100">
          <polygon points="150,320 243,0 293,0 200,320" className="fill-blue-700" />
        </svg>
      )}
      <div className="flex min-w-0 flex-col items-start gap-5">
        <div className="flex min-w-0 flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <p className="text-small font-semibold text-blue-on [overflow-wrap:anywhere]">
              <LocalText ar={campaign.brand_name_ar} en={campaign.brand_name_en} locale={locale} />
            </p>
            <CampaignStatusChip status={campaign.status} />
            {campaign.participation !== null ? <ParticipantChip status={campaign.participation} /> : null}
            {campaign.is_demo ? <DemoChip /> : null}
          </div>
          <h1 className="t-h1 [overflow-wrap:anywhere]">
            <LocalText ar={campaign.title_ar} en={campaign.title_en} locale={locale} />
          </h1>
        </div>
        <dl className="flex flex-wrap items-end gap-x-10 gap-y-4">
          {rewardsOf(campaign).map((reward) => (
            <div key={reward.kind} className="flex flex-col-reverse gap-1.5">
              <dt className="text-label text-blue-on">{t(`card.${reward.kind}`)}</dt>
              <dd>
                <Amount halalas={reward.halalas} locale={locale} size="stage" />
              </dd>
            </div>
          ))}
        </dl>
        {action ? <div className="max-lg:hidden">{action}</div> : null}
      </div>
      <div className="flex min-w-0 flex-col justify-end gap-4">
        <dl className="flex min-w-0 flex-col">
          <Line label={tt('platforms')}>
            <span className="flex flex-wrap gap-x-4 gap-y-1">
              {campaign.platforms.map((platform) => (
                <span key={platform} className="inline-flex items-center gap-1.5">
                  <PlatformIcon platform={platform} />
                  {tp(platform)}
                </span>
              ))}
            </span>
          </Line>
          {campaign.starts_at !== null && campaign.ends_at !== null ? (
            <Line label={t('page.head.period')}>
              {t.rich('page.head.days', { start: formatDate(campaign.starts_at, locale), end: formatDate(campaign.ends_at, locale), day: (chunks) => <span className="whitespace-nowrap">{chunks}</span> })}
            </Line>
          ) : campaign.ends_at !== null ? (
            <Line label={tt('ends_at')}>{day(campaign.ends_at)}</Line>
          ) : null}
          {campaign.min_views > 0 ? (
            <Line label={tt('min_views')}>
              <span className="num font-bold">{formatCount(campaign.min_views)}</span>
            </Line>
          ) : null}
          {campaign.clip_cap !== null ? (
            <Line label={tt('clip_cap')}>
              <Amount halalas={campaign.clip_cap} locale={locale} />
            </Line>
          ) : null}
        </dl>
        {running ? <ShareLeft label={t('card.budget')} percent={campaign.budget_remaining_pct} valueText={formatPercent(campaign.budget_remaining_pct ?? 0, locale)} emptyText={t('card.budgetUnknown')} /> : null}
      </div>
    </header>
  );
}
