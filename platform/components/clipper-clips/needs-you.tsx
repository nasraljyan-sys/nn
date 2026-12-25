import { getTranslations } from 'next-intl/server';
import type { ClipDetail, MyClip } from '@/lib/clips/types';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { FreeText, LocalText } from '@/components/campaigns/long-text';
import { Handle } from '@/components/clips/handle';
import { buttonClass } from '@/components/ui/button';
import { ClipThumb } from '@/components/ui/clip-thumb';
import { DeadlineChip } from './deadline-chip';

/**
 * The clip that waits for the clipper: what was asked for, how long is left, and the one
 * button that answers it. With more than one, the nearest deadline is the one shown.
 */
export async function NeedsYou({ clip, detail, others, locale }: { clip: MyClip; detail: ClipDetail | null; others: number; locale: Locale }) {
  const t = await getTranslations('results.home');
  const tp = await getTranslations('platforms');
  const asked = detail?.rounds.findLast((round) => round.decision === 'request_changes') ?? null;
  const mayFix = detail?.audience === 'clipper' && detail.can_resubmit;
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="t-h4">{t('attention')}</h2>
        {clip.fix_deadline ? <DeadlineChip until={clip.fix_deadline} locale={locale} /> : null}
      </div>
      <div className="flex min-w-0 flex-1 gap-4">
        <ClipThumb label={tp(clip.platform)} size="xl" platform={clip.platform} seed={clip.url} />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <p className="text-body font-semibold [overflow-wrap:anywhere]">
            <LocalText ar={clip.campaign_title_ar} en={clip.campaign_title_en} locale={locale} />
          </p>
          <p className="text-label text-muted">
            {tp(clip.platform)} · <Handle handle={clip.handle} />
          </p>
          {asked?.reason_label_ar ? (
            <p className="text-small mt-1.5 font-semibold [overflow-wrap:anywhere]">
              <LocalText ar={asked.reason_label_ar} en={asked.reason_label_en} locale={locale} />
            </p>
          ) : null}
          {asked?.note?.trim() ? (
            <div className="text-small line-clamp-3">
              <FreeText text={asked.note} />
            </div>
          ) : null}
          {clip.fix_deadline ? <p className="text-micro mt-1 text-muted">{t('fixUntil', { when: formatDateTime(clip.fix_deadline, locale) })}</p> : null}
          <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3">
            <Link href={`/clipper/clips/${clip.clip_id}${mayFix ? '#fix' : ''}`} className={buttonClass()}>
              {t(mayFix ? 'fixNow' : 'openClip')}
            </Link>
            {others > 0 ? (
              <Link href="/clipper/clips?show=needs_changes" className="text-small inline-flex min-h-11 items-center font-semibold text-blue-700 underline-offset-4 hover:underline">
                {t('fixOthers', { count: others, shown: formatCount(others) })}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
