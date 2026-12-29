import { getTranslations } from 'next-intl/server';
import type { ClipperCampaign } from '@/lib/campaigns/types';
import type { SubmitCampaign } from '@/lib/clips/types';
import { formatPercent } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { CampaignCover } from '@/components/clipper-campaigns/campaign-cover';
import { rewardsOf, showsBudget } from '@/components/clipper-campaigns/view';
import { PlatformIcon } from '@/components/ui/platform-icon';

/** What a campaign is told apart by when choosing where a clip goes: its tile, its name, what a clip earns, and the share left. */
export async function CampaignChoice({ campaign, known, locale }: { campaign: SubmitCampaign; /** The same campaign as the list of campaigns gives it, when it is on its first page. */ known?: ClipperCampaign; locale: Locale }) {
  const t = await getTranslations('clipperCampaigns.card');
  const tp = await getTranslations('platforms');
  const left = known && showsBudget(known) ? known.budget_remaining_pct : null;
  return (
    <>
      <CampaignCover file={known?.cover_file_id} sizes="80px" words="signs" className="flex w-[72px] shrink-0 items-end rounded-control p-2.5 sm:w-20">
        <ul className="flex flex-wrap gap-2">
          {campaign.platforms.map((platform) => (
            <li key={platform} className="inline-flex">
              <PlatformIcon platform={platform} className="size-4" />
              <span className="sr-only">{tp(platform)}</span>
            </li>
          ))}
        </ul>
      </CampaignCover>
      <span className="flex min-w-0 flex-1 flex-col gap-1 self-center py-1">
        <span className="t-h4 text-pretty [overflow-wrap:anywhere]">
          <LocalText ar={campaign.title_ar} en={campaign.title_en} locale={locale} />
        </span>
        {(known ? rewardsOf(known) : []).map((reward) => (
          <span key={reward.kind} className="text-small flex flex-wrap items-baseline gap-x-1.5">
            <Amount halalas={reward.halalas} locale={locale} />
            <span className="text-label text-muted">{t(reward.kind)}</span>
          </span>
        ))}
        {left !== null ? (
          <span className="text-label text-muted">
            {t('budget')} <span className="num font-semibold text-ink">{formatPercent(left, locale)}</span>
          </span>
        ) : null}
      </span>
    </>
  );
}
