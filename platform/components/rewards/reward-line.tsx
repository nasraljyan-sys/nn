import { getTranslations } from 'next-intl/server';
import { isPast } from '@/lib/clips/time';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import type { ClipperReward } from '@/lib/results/narrow';
import { holdTone } from '@/lib/rewards/tones';
import { Amount } from '@/components/campaigns/amount';
import { LocalText } from '@/components/campaigns/long-text';
import { Arithmetic } from '@/components/clipper-campaigns/arithmetic';
import type { RewardSum } from '@/components/clipper-campaigns/reward-example';
import { ClipViews } from '@/components/results/figures';
import { ClipThumb } from '@/components/ui/clip-thumb';
import { StatusChip } from '@/components/ui/status-chip';

/** The columns of the log from 768px: the clip, the reading it was counted from, when it is free, how much. */
const columns = 'md:grid-cols-[32px_minmax(0,1fr)_minmax(0,1.7fr)_116px_108px] md:gap-x-4';

export async function RewardColumnNames() {
  const t = await getTranslations('results.earnings.columns');
  return (
    <div aria-hidden="true" className={`text-label grid border-y border-line px-5 py-2.5 text-muted max-md:hidden ${columns}`}>
      <span className="w-8" />
      <span className="-ms-12">{t('clip')}</span>
      <span>{t('from')}</span>
      <span>{t('when')}</span>
      <span>{t('amount')}</span>
    </div>
  );
}

/**
 * One reward in the clipper's log: how much, for which clip, from which reading, and when it
 * becomes available. Past its date and still waiting, no reason is given: the reasons are the
 * agency's, and the answer does not carry them.
 */
export async function RewardLine({ reward, sum, locale }: { reward: ClipperReward; /** How the amount came about, when the arithmetic gives it exactly. */ sum: RewardSum | null; locale: Locale }) {
  const t = await getTranslations('results');
  const tp = await getTranslations('platforms');
  const when =
    reward.status === 'released' && reward.released_at !== null
      ? t('earnings.releasedOn', { date: formatDate(reward.released_at, locale) })
      : reward.status !== 'held'
        ? null
        : isPast(reward.release_at, new Date())
          ? t('earnings.releasePast')
          : t('earnings.releaseOn', { date: formatDate(reward.release_at, locale) });
  return (
    <li className={`grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 py-3.5 md:items-center md:py-3 ${columns}`}>
      <div className="max-md:row-span-3">
        <ClipThumb label={tp(reward.platform)} size="sm" platform={reward.platform} seed={reward.clip_id} />
      </div>
      <Link href={`/clipper/clips/${reward.clip_id}`} className="text-body -my-2.5 w-fit max-w-full py-2.5 font-semibold text-pretty underline-offset-4 [overflow-wrap:anywhere] hover:text-blue-700 hover:underline">
        <LocalText ar={reward.campaign_title_ar} en={reward.campaign_title_en} locale={locale} />
      </Link>
      <div className="min-w-0 max-md:col-span-2 max-md:col-start-2">
        {reward.figure === null ? (
          <p className="text-small text-muted">{t('earnings.fixed')}</p>
        ) : (
          <>
            <span className="sr-only">{t('earnings.upTo')}</span>
            <ClipViews figure={reward.figure} locale={locale} />
            {sum ? (
              <p className="mt-1 text-micro">
                <Arithmetic example={sum.example} terms={sum.terms} increase={sum.increase} />
              </p>
            ) : null}
          </>
        )}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 max-md:col-span-2 max-md:col-start-2 md:flex-col md:items-start">
        <StatusChip tone={holdTone[reward.status]}>{t(`reward.status.${reward.status}`)}</StatusChip>
        {when ? <span className="text-label text-muted">{when}</span> : null}
      </div>
      <div className="text-end text-[17px] font-bold max-md:col-start-3 max-md:row-start-1 md:text-start [&>span]:flex-col [&>span]:items-end md:[&>span]:items-start">
        <Amount halalas={reward.amount} simulated={reward.is_simulated} locale={locale} />
      </div>
    </li>
  );
}
