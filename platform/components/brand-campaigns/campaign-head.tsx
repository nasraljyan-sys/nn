import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import type { BrandMembership } from '@/lib/auth/context';
import type { CampaignRow, CampaignStats } from '@/lib/campaigns/types';
import type { ClipCounts } from '@/lib/clips/types';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { LocalText } from '@/components/campaigns/long-text';
import { Period } from '@/components/campaigns/period';
import { CampaignStatusChip } from '@/components/campaigns/status-chips';
import { DemoChip } from '@/components/ui/chips';
import { Facts, type Fact } from '@/components/ui/facts';
import { Icon } from '@/components/ui/icon';
import { PlatformIcon } from '@/components/ui/platform-icon';
import { CampaignCover } from './campaign-cover';
import { CampaignPath } from './campaign-path';
import type { NextStep } from './next-step';

/**
 * The dark head of a campaign's page: its name and state, its days and platforms, what happens
 * next and who does it, with the one thing the reader may do about it, and under them the way
 * it goes. Once it has run, how many clippers are in it: a count, never who they are.
 */
export async function CampaignHead({
  campaign,
  brand,
  stats,
  counts,
  reached,
  next,
  action,
  locale,
}: {
  campaign: CampaignRow;
  brand: Pick<BrandMembership, 'name_ar' | 'name_en'>;
  stats: CampaignStats | null;
  counts: ClipCounts | null;
  /** The last state before it was cancelled. */
  reached: Exclude<CampaignRow['status'], 'cancelled'>;
  next: NextStep;
  action?: ReactNode;
  locale: Locale;
}) {
  const t = await getTranslations('brandCampaigns.page');
  const tc = await getTranslations('campaigns');
  const tp = await getTranslations('platforms');
  const { status, completion_reason: completion } = campaign;
  const over = status === 'completed' || status === 'settled' || status === 'cancelled';
  const facts: Fact[] = [
    ...(campaign.starts_at !== null && campaign.ends_at !== null ? [{ label: t('head.days'), value: <span className="text-small"><Period start={campaign.starts_at} end={campaign.ends_at} locale={locale} /></span> }] : []),
    {
      label: tc('terms.platforms'),
      value: (
        <ul className="text-small flex flex-wrap items-center gap-x-3">
          {campaign.platforms.map((platform) => (
            <li key={platform} className="inline-flex items-center gap-1.5">
              <PlatformIcon platform={platform} />
              {tp(platform)}
            </li>
          ))}
        </ul>
      ),
    },
    ...(counts === null || counts.total === 0 ? [] : [{ label: t('head.accepted'), value: <span className="text-small">{t('head.acceptedOf', { approved: formatCount(counts.approved), total: formatCount(counts.total) })}</span> }]),
    ...(stats === null ? [] : [{ label: t('head.clippers'), value: <span className="text-small">{t(over ? 'stage.clippersWere' : 'stage.clippers', { count: stats.clippers_count })}</span> }]),
  ];
  return (
    <div className="min-w-0 overflow-hidden rounded-card bg-ink text-surface">
      <div className="grid gap-x-10 gap-y-5 p-4 md:p-6 desk:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <header className="flex min-w-0 gap-4">
            <div className="pt-1 max-md:hidden">
              <CampaignCover id={campaign.id} draft={status === 'draft'} size="lg" onInk />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <p className="text-label flex flex-wrap items-center gap-x-2 text-blue-on">
                <Link href="/brand/campaigns" className="-my-2.5 inline-flex min-h-11 items-center gap-1 font-semibold underline-offset-4 hover:text-surface hover:underline">
                  <Icon name="arrow" flip className="size-4 rotate-180" />
                  {t('back')}
                </Link>
                <span aria-hidden="true">·</span>
                <LocalText ar={brand.name_ar} en={brand.name_en} locale={locale} />
              </p>
              <h1 className="t-h1 [overflow-wrap:anywhere]">
                <LocalText ar={campaign.title_ar} en={campaign.title_en} locale={locale} />
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-blue-on">
                <CampaignStatusChip status={status} />
                {campaign.is_demo ? <DemoChip /> : null}
                <span dir="ltr" className="num text-label">
                  {campaign.code}
                </span>
              </div>
            </div>
          </header>
          <Facts tone="ink" items={facts} />
        </div>
        <div className="flex min-w-0 flex-col justify-end gap-4 border-t border-surface/14 pt-4 desk:border-s desk:border-t-0 desk:ps-8 desk:pt-0">
          <div className="flex flex-col gap-1">
            {completion !== null && (status === 'completed' || status === 'settled') ? <p className="text-body font-semibold">{tc(`completion.${completion}`)}</p> : null}
            <p className="text-body max-w-[65ch]">{t(`next.${next}`)}</p>
          </div>
          {action ? <div className="flex flex-wrap gap-2 *:whitespace-nowrap *:max-sm:grow">{action}</div> : null}
        </div>
      </div>
      <div className="border-t border-surface/14 px-4 py-4 md:px-6">
        <CampaignPath campaign={campaign} reached={reached} locale={locale} />
      </div>
    </div>
  );
}
