import { getTranslations } from 'next-intl/server';
import type { QueueItem } from '@/lib/clips/types';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { ClipLine } from '@/components/admin-ops/clip-line';
import { Waited } from '@/components/admin-ops/waited';
import { ClipStatusChip, OpinionChip, ResubmittedChip } from '@/components/clips/status-chips';
import { TimeLeft } from '@/components/clips/time-left';

/** One clip in the agency's queue: whose it is, its state, who is on it, and how long it has waited. */
export async function QueueRow({ clip, locale }: { clip: QueueItem; locale: Locale }) {
  const t = await getTranslations('adminReview.queue.row');
  const waits = clip.status === 'submitted' || clip.status === 'in_review';
  return (
    <ClipLine
      href={`/admin/review/${clip.clip_id}`}
      act={t(waits ? 'review' : 'open')}
      clip={clip}
      locale={locale}
      chips={
        <>
          <ClipStatusChip status={clip.status} />
          {clip.resubmission_count > 0 ? <ResubmittedChip /> : null}
          {waits && clip.client_can_review ? <OpinionChip opinion={clip.opinion} /> : null}
          {waits && clip.review_started_by_name !== null ? (
            <span className="text-label text-muted">{clip.review_started_by_me ? t('onItMe') : t.rich('onIt', { name: () => <bdi>{clip.review_started_by_name}</bdi> })}</span>
          ) : null}
          {clip.status === 'needs_changes' && clip.fix_deadline !== null ? (
            <span className="text-label text-muted">
              <TimeLeft until={clip.fix_deadline} locale={locale} />
            </span>
          ) : null}
        </>
      }
      waited={waits ? <Waited since={clip.waiting_since} locale={locale} /> : clip.decided_at !== null ? (
          <span className="flex flex-col whitespace-nowrap max-md:items-end">
            <span className="text-micro">{t('decided')}</span>
            <time dateTime={clip.decided_at}>{formatDate(clip.decided_at, locale)}</time>
          </span>
        ) : null}
    />
  );
}
