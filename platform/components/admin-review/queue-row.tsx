import { getTranslations } from 'next-intl/server';
import type { QueueItem } from '@/lib/clips/types';
import { formatDate } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { ClipRow } from '@/components/clips/clip-row';
import { Handle } from '@/components/clips/handle';
import { ClipStatusChip, OpinionChip, ResubmittedChip } from '@/components/clips/status-chips';
import { TimeLeft, WaitedSince } from '@/components/clips/time-left';
import { LocalText } from '@/components/campaigns/long-text';
import { buttonClass } from '@/components/ui/button';
import { StatusChip } from '@/components/ui/status-chip';

/** One clip in the agency's queue: whose it is, how long it has waited, and who is on it. */
export async function QueueRow({ clip, locale }: { clip: QueueItem; locale: Locale }) {
  const t = await getTranslations('adminReview.queue.row');
  const waits = clip.status === 'submitted' || clip.status === 'in_review';
  const when = waits ? (
    <WaitedSince since={clip.waiting_since} locale={locale} />
  ) : clip.status === 'needs_changes' && clip.fix_deadline !== null ? (
    <TimeLeft until={clip.fix_deadline} locale={locale} />
  ) : clip.decided_at !== null ? (
    t('decided', { date: formatDate(clip.decided_at, locale) })
  ) : null;
  return (
    <ClipRow
      platform={clip.platform}
      url={clip.url}
      title={
        <>
          <bdi>{clip.clipper_name}</bdi> · <Handle handle={clip.handle} />
        </>
      }
      meta={
        <>
          <bdi dir="ltr" className="num">
            {clip.campaign_code}
          </bdi>{' '}
          <LocalText ar={clip.campaign_title_ar} en={clip.campaign_title_en} locale={locale} />
          {when ? <> · {when}</> : null}
        </>
      }
      chips={
        <>
          <ClipStatusChip status={clip.status} />
          {clip.resubmission_count > 0 ? <ResubmittedChip /> : null}
          {waits && clip.client_can_review ? <OpinionChip opinion={clip.opinion} /> : null}
          {waits && clip.review_started_by_name !== null ? (
            <StatusChip tone="mute">{clip.review_started_by_me ? t('onItMe') : t.rich('onIt', { name: () => <bdi>{clip.review_started_by_name}</bdi> })}</StatusChip>
          ) : null}
        </>
      }
      actions={
        <Link href={`/admin/review/${clip.clip_id}`} className={buttonClass(waits ? 'primary' : 'secondary')}>
          {t(waits ? 'review' : 'open')}
          <span className="sr-only"> {clip.clipper_name}</span>
        </Link>
      }
    />
  );
}
