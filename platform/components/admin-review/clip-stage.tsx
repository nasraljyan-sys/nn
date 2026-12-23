import { getTranslations } from 'next-intl/server';
import type { AgencyClipDetail } from '@/lib/clips/types';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { TimeLeft, WaitedSince } from '@/components/clips/time-left';
import { buttonClass } from '@/components/ui/button';
import { Stage } from '@/components/ui/stage';

/** Where the clip stands for the agency: how long it has waited, who is on it, or when it was decided. */
export async function ClipStage({ detail, locale }: { detail: AgencyClipDetail; locale: Locale }) {
  const t = await getTranslations('adminReview.clip.stage');
  const { clip } = detail;
  const waits = clip.status === 'submitted' || clip.status === 'in_review';
  return (
    <Stage compact titleAs="h2" title={t(clip.status)}>
      {waits ? (
        <>
          <p className="text-body text-blue-on">
            <WaitedSince since={clip.resubmitted_at ?? clip.submitted_at} locale={locale} />
          </p>
          {detail.review_started_by_name !== null ? (
            <p className="text-body font-semibold">{detail.review_started_by_me ? t('byMe') : t.rich('by', { name: () => <bdi>{detail.review_started_by_name}</bdi> })}</p>
          ) : null}
          <div>
            <a href="#decide" className={buttonClass('on-stage')}>
              {t('toDecide')}
            </a>
          </div>
        </>
      ) : clip.status === 'needs_changes' && clip.fix_deadline !== null ? (
        <p className="text-body text-blue-on">
          <TimeLeft until={clip.fix_deadline} locale={locale} />
        </p>
      ) : clip.decided_at !== null ? (
        <p className="text-body text-blue-on">
          <time dateTime={clip.decided_at}>{formatDateTime(clip.decided_at, locale)}</time>
        </p>
      ) : null}
    </Stage>
  );
}
