import { getTranslations } from 'next-intl/server';
import { isPast } from '@/lib/clips/time';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import type { ClipperReward } from '@/lib/results/narrow';
import { holdTone } from '@/lib/rewards/tones';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { StatusChip } from '@/components/ui/status-chip';
import { ClipViews } from './figures';

/**
 * One reward in the clipper's log: how much, for which clip, from which reading, and when it
 * becomes available. Past its date and still waiting, no reason is given: the reasons are the
 * agency's, and the answer does not carry them.
 */
export async function RewardRow({ reward, locale }: { reward: ClipperReward; locale: Locale }) {
  const t = await getTranslations('results');
  const tp = await getTranslations('platforms');
  const when = () => {
    if (reward.status === 'released' && reward.released_at !== null) return t('earnings.releasedOn', { date: formatDate(reward.released_at, locale) });
    if (reward.status !== 'held') return null;
    return isPast(reward.release_at, new Date()) ? t('earnings.releasePast') : t('earnings.releaseOn', { date: formatDate(reward.release_at, locale) });
  };
  return (
    <li className="grid min-w-0 gap-x-6 gap-y-3 border-b border-line-soft py-4 first:pt-0 last:border-0 last:pb-0 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-1">
        <Link href={`/clipper/clips/${reward.clip_id}`} className="text-body -my-2 w-fit max-w-full py-2 font-semibold text-blue-700 underline-offset-4 [overflow-wrap:anywhere] hover:underline">
          <LocalText ar={reward.campaign_title_ar} en={reward.campaign_title_en} locale={locale} />
        </Link>
        <p className="text-small text-muted">{tp(reward.platform)}</p>
      </div>
      <div className="flex min-w-0 flex-col items-start gap-1">
        <Amount halalas={reward.amount} simulated={reward.is_simulated} locale={locale} />
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <StatusChip tone={holdTone[reward.status]}>{t(`reward.status.${reward.status}`)}</StatusChip>
          <span className="text-label text-muted">{when()}</span>
        </span>
      </div>
      <div className="min-w-0">
        {reward.figure === null ? (
          <p className="text-small text-muted">{t('earnings.fixed')}</p>
        ) : (
          <>
            <p className="text-label text-muted">{t('earnings.upTo')}</p>
            <ClipViews figure={reward.figure} locale={locale} />
          </>
        )}
      </div>
    </li>
  );
}
