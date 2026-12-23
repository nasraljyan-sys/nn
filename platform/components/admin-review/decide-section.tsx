import { getTranslations } from 'next-intl/server';
import { reviewClipAction, startReviewAction } from '@/lib/clips/actions';
import { reasonsFor, type AgencyClipOffer } from '@/lib/clips/offers';
import type { AgencyClipDetail, ReasonCode } from '@/lib/clips/types';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { DecisionDialog } from '@/components/clips/decision-dialog';
import { reasonOptions } from '@/components/clips/reason-options';
import { CommandButton } from '@/components/campaigns/command-button';
import { buttonClass } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

/**
 * The three decisions (BR-3.5). Saying "I am on it" is a courtesy to colleagues, never a
 * condition. A clip somebody else decided meanwhile is refused by the database, and says so.
 */
export async function DecideSection({ clip, offers, codes, nextId, locale }: { clip: AgencyClipDetail['clip']; offers: AgencyClipOffer[]; codes: ReasonCode[]; nextId: string | null; locale: Locale }) {
  const t = await getTranslations('adminReview.clip.decide');
  const tp = await getTranslations('campaignParts');
  const claim = offers.find((offer) => offer === 'start_review' || offer === 'take');
  const shared = {
    reasonLabel: t('reason'),
    reasonPlaceholder: t('reasonChoose'),
    noteLabel: t('note'),
    noteHint: t('noteHint'),
    cancel: tp('goBack'),
    action: reviewClipAction,
  };
  const decides = offers.includes('approve');
  return (
    <section id="decide" className="scroll-mt-24">
      <Card title={t('title')} lead={decides ? t('lead') : undefined}>
        {claim ? <CommandButton action={startReviewAction} hidden={{ clip_id: clip.id }} label={t(claim)} pending={t('claiming')} variant="secondary" /> : null}
        {decides ? (
          <div className="flex flex-wrap items-start gap-3">
            <CommandButton
              action={reviewClipAction}
              hidden={{ clip_id: clip.id, decision: 'approve' }}
              label={t('approve')}
              pending={t('approving')}
              confirm={{ question: t('approveAsk'), yes: t('approve'), no: tp('goBack') }}
            />
            <DecisionDialog
              {...shared}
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
              trigger={t('reject')}
              title={t('rejectTitle')}
              body={<p>{t('rejectBody')}</p>}
              reasons={reasonOptions(reasonsFor('reject', 'agency', codes), locale)}
              confirm={t('reject')}
              pending={t('sending')}
              hidden={{ clip_id: clip.id, decision: 'reject' }}
            />
          </div>
        ) : (
          <>
            <p className="text-body">{t(`state.${clip.status}`)}</p>
            <div>
              {nextId !== null ? (
                <Link href={`/admin/review/${nextId}`} className={buttonClass()}>
                  {t('next')}
                </Link>
              ) : (
                <p className="text-small text-muted">{t('clear')}</p>
              )}
            </div>
          </>
        )}
      </Card>
    </section>
  );
}
