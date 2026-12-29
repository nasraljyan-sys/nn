import { getTranslations } from 'next-intl/server';
import { reviewClipAction, startReviewAction } from '@/lib/clips/actions';
import { reasonsFor, type AgencyClipOffer } from '@/lib/clips/offers';
import type { AgencyClipDetail, ReasonCode } from '@/lib/clips/types';
import { formatDateTime } from '@/lib/format';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { Waited } from '@/components/admin-ops/waited';
import { DecisionDialog } from '@/components/clips/decision-dialog';
import { KeyHint } from '@/components/clips/key-hint';
import { reasonOptions } from '@/components/clips/reason-options';
import { TimeLeft } from '@/components/clips/time-left';
import { CommandButton } from '@/components/campaigns/command-button';
import { ActionBar } from '@/components/ui/action-bar';
import { buttonClass } from '@/components/ui/button';

/**
 * How long the clip has waited and who is on it. Saying "I am on it" is a courtesy to
 * colleagues, never a condition of deciding.
 */
export async function Standing({ detail, offers, locale }: { detail: AgencyClipDetail; offers: AgencyClipOffer[]; locale: Locale }) {
  const t = await getTranslations('adminReview.clip');
  const { clip } = detail;
  const claim = offers.find((offer) => offer === 'start_review' || offer === 'take');
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 md:px-5">
      <div className="text-small flex min-w-0 flex-col">
        <span className="font-semibold">
          <Waited since={clip.resubmitted_at ?? clip.submitted_at} locale={locale} sentence />
        </span>
        <span className="text-label text-muted">
          {detail.review_started_by_name === null ? t('standing.nobody') : detail.review_started_by_me ? t('standing.byMe') : t.rich('standing.by', { name: () => <bdi>{detail.review_started_by_name}</bdi> })}
        </span>
      </div>
      {claim ? <CommandButton action={startReviewAction} hidden={{ clip_id: clip.id }} label={t(`decide.${claim}`)} pending={t('decide.claiming')} variant="secondary" /> : null}
    </div>
  );
}

/**
 * The three decisions (BR-3.5), always within reach: above the bar of a phone, at the foot of
 * the clip's surface on wider screens. Each asks before it is recorded. A clip somebody else
 * decided meanwhile is refused by the database, and says so. Once decided, the bar says how it
 * stands and leads to the next one.
 */
export async function DecideBar({ clip, offers, codes, nextId, locale }: { clip: AgencyClipDetail['clip']; offers: AgencyClipOffer[]; codes: ReasonCode[]; nextId: string | null; locale: Locale }) {
  const t = await getTranslations('adminReview.clip.decide');
  const tp = await getTranslations('campaignParts');
  const shared = {
    reasonLabel: t('reason'),
    reasonPlaceholder: t('reasonChoose'),
    noteLabel: t('note'),
    noteHint: t('noteHint'),
    cancel: tp('goBack'),
    action: reviewClipAction,
  };
  return (
    <div className="max-lg:contents lg:sticky lg:bottom-0 lg:z-20 lg:mt-auto lg:rounded-es-card lg:border-t lg:border-line lg:bg-surface lg:px-5 lg:py-3.5">
      <ActionBar>
        {offers.includes('approve') ? (
          <>
            <DecisionDialog
              {...shared}
              tone="ok"
              triggerClass="max-lg:px-3 lg:flex-1"
              shortcut="A"
              trigger={t('approve')}
              title={t('approveTitle')}
              body={<p>{t('approveAsk')}</p>}
              reasons={[]}
              withNote={false}
              confirm={t('approveYes')}
              pending={t('approving')}
              hidden={{ clip_id: clip.id, decision: 'approve' }}
            />
            <DecisionDialog
              {...shared}
              triggerClass="max-lg:px-3"
              shortcut="E"
              trigger={t('change')}
              title={t('changeTitle')}
              body={<p>{t('changeBody')}</p>}
              reasons={reasonOptions(reasonsFor('request_changes', 'agency', codes), locale)}
              confirm={t('changeYes')}
              pending={t('sending')}
              hidden={{ clip_id: clip.id, decision: 'request_changes' }}
            />
            <DecisionDialog
              {...shared}
              tone="danger"
              triggerClass="max-lg:px-3"
              shortcut="R"
              trigger={t('reject')}
              title={t('rejectTitle')}
              body={<p>{t('rejectBody')}</p>}
              reasons={reasonOptions(reasonsFor('reject', 'agency', codes), locale)}
              confirm={t('rejectYes')}
              pending={t('sending')}
              hidden={{ clip_id: clip.id, decision: 'reject' }}
            />
          </>
        ) : (
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 lg:w-full">
            <div className="text-small flex min-w-0 flex-col max-lg:w-full">
              <span className="font-semibold">{t(`state.${clip.status}`)}</span>
              <span className="text-label text-muted">
                {clip.status === 'needs_changes' && clip.fix_deadline !== null ? (
                  <TimeLeft until={clip.fix_deadline} locale={locale} />
                ) : clip.decided_at !== null ? (
                  <time dateTime={clip.decided_at}>{formatDateTime(clip.decided_at, locale)}</time>
                ) : null}
                {nextId === null ? <span className="block">{t('clear')}</span> : null}
              </span>
            </div>
            {nextId !== null ? (
              <Link href={`/admin/review/${nextId}`} aria-keyshortcuts="N" className={buttonClass('primary', 'max-lg:w-full')}>
                {t('next')}
                <KeyHint letter="N" />
              </Link>
            ) : null}
          </div>
        )}
      </ActionBar>
    </div>
  );
}
