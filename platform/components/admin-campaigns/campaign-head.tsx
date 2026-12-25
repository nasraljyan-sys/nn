import { getTranslations } from 'next-intl/server';
import type { RunningCampaign } from '@/lib/administration/narrow';
import type { CampaignRow, CampaignStats } from '@/lib/campaigns/types';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { CampaignPath } from '@/components/brand-campaigns/campaign-path';
import { Amount } from '@/components/campaigns/amount';
import { FreeText, LocalText } from '@/components/campaigns/long-text';
import { Period } from '@/components/campaigns/period';
import { CampaignStatusChip } from '@/components/campaigns/status-chips';
import { BudgetBar } from '@/components/ui/budget-bar';
import { buttonClass } from '@/components/ui/button';
import { DemoChip, SimulatedChip } from '@/components/ui/chips';
import { Facts, type Fact } from '@/components/ui/facts';
import { Icon } from '@/components/ui/icon';
import { PlatformIcon } from '@/components/ui/platform-icon';
import type { NextStep } from './next-step';
import type { SectionName } from './sections';

/**
 * The dark head of a campaign's page: whose it is, where it stands and why when somebody had
 * to say why, its days and budget, what the agency does next with the way to it, and under
 * them the steps from the request to the settlement.
 */
export async function CampaignHead({
  campaign,
  client,
  stats,
  money,
  reached,
  next,
  act,
  locale,
}: {
  campaign: CampaignRow;
  /** `href` leads to the client's page, for a reader who may open it. */
  client: { name_ar: string; name_en: string | null; href: string | null };
  stats: CampaignStats | null;
  /** What was spent and held, while the campaign runs. */
  money: RunningCampaign | null;
  /** The last state before it was cancelled. */
  reached: Exclude<CampaignRow['status'], 'cancelled'>;
  next: NextStep;
  /** The card where the reader takes the next step; null when it is somebody else's. */
  act: SectionName | null;
  locale: Locale;
}) {
  const t = await getTranslations('adminCampaigns.page');
  const tl = await getTranslations('adminCampaigns.list');
  const tc = await getTranslations('campaigns');
  const tm = await getTranslations('common');
  const tp = await getTranslations('platforms');
  const { status, status_reason: reason, completion_reason: completion } = campaign;
  // `status_reason` belongs to the last change of state only: on a draft it is the note it was returned with.
  const reasonLabel = reason?.trim() ? (status === 'draft' ? 'returned' : status === 'paused' || status === 'cancelled' ? status : null) : null;
  const asked = campaign.rewards_budget === null;
  const budget = campaign.rewards_budget ?? campaign.requested_budget;

  const facts: Fact[] = [
    ...(campaign.starts_at !== null && campaign.ends_at !== null
      ? [{ label: tl('days'), value: <span className="text-small"><Period start={campaign.starts_at} end={campaign.ends_at} locale={locale} /></span> }]
      : []),
    ...(budget === null ? [] : [{ label: tl(asked ? 'budgetRequested' : status === 'draft' || status === 'in_review' ? 'budgetProposed' : 'budgetAgreed'), value: <Amount halalas={budget} locale={locale} /> }]),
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
          {campaign.platforms.length === 0 ? <li>{tc('terms.notSet')}</li> : null}
        </ul>
      ),
    },
    ...(stats === null ? [] : [{ label: t('head.clippers'), value: <span className="num text-[1.12em] leading-tight font-extrabold">{formatCount(stats.clippers_count)}</span> }]),
  ];
  return (
    <div className="min-w-0 overflow-hidden rounded-card bg-ink text-surface">
      <div className="grid gap-x-8 gap-y-5 p-4 md:p-6 desk:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <header className="flex min-w-0 flex-col gap-1.5">
            <p className="text-label flex flex-wrap items-center gap-x-2 text-blue-on">
              <Link href="/admin/campaigns" className="-my-2.5 inline-flex min-h-11 items-center gap-1 font-semibold underline-offset-4 hover:text-surface hover:underline">
                <Icon name="arrow" flip className="size-4 rotate-180" />
                {t('back')}
              </Link>
              <span aria-hidden="true">·</span>
              {client.href ? (
                <Link href={client.href} className="-my-2.5 inline-flex min-h-11 items-center underline-offset-4 hover:text-surface hover:underline">
                  <LocalText ar={client.name_ar} en={client.name_en} locale={locale} />
                </Link>
              ) : (
                <LocalText ar={client.name_ar} en={client.name_en} locale={locale} />
              )}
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
          </header>
          <Facts tone="ink" items={facts} />
        </div>
        <div className="flex min-w-0 flex-col justify-end gap-3 border-t border-surface/14 pt-4 desk:border-s desk:border-t-0 desk:ps-8 desk:pt-0">
          {reason !== null && reasonLabel !== null ? (
            <div className="text-body flex min-w-0 flex-col gap-0.5">
              <p className="text-label font-semibold text-blue-on">{t(`stage.${reasonLabel}`)}</p>
              <FreeText text={reason} />
            </div>
          ) : null}
          {completion !== null && (status === 'completed' || status === 'settled') ? <p className="text-body font-semibold">{tc(`completion.${completion}`)}</p> : null}
          <p className="text-body max-w-[65ch]">{t(`next.${next}`)}</p>
          {act ? (
            <a href={`#${act}`} className={`${buttonClass('primary')} self-start max-sm:w-full`}>
              {t('goTo', { section: t(`nav.${act}`) })}
            </a>
          ) : null}
        </div>
      </div>
      {money ? (
        <div className="flex min-w-0 flex-col gap-x-8 gap-y-3 border-t border-surface/14 px-4 py-4 md:flex-row md:px-6">
          <div className="min-w-0 flex-1">
            <BudgetBar
              tone="on-stage"
              spent={money.spent}
              reserved={money.reserved}
              remaining={money.remaining}
              total={money.budget}
              currency={tm('currency')}
              labels={{ spent: tm('budget.spent'), reserved: tm('budget.reserved'), remaining: tm('budget.remaining') }}
            />
          </div>
          {money.is_simulated ? (
            <p className="-mt-1 text-blue-on">
              <SimulatedChip />
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="border-t border-surface/14 px-4 py-4 md:px-6">
        <CampaignPath campaign={campaign} reached={reached} locale={locale} />
      </div>
    </div>
  );
}
