import { getTranslations } from 'next-intl/server';
import type { BrandMembership } from '@/lib/auth/context';
import { clientOpinionAction } from '@/lib/clips/actions';
import { brandClipOffers, reasonsFor } from '@/lib/clips/offers';
import { opinionTone } from '@/lib/clips/tones';
import type { BrandClip, ReasonCode } from '@/lib/clips/types';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import type { ClipFigure } from '@/lib/results/narrow';
import { ClipRow } from '@/components/clips/clip-row';
import { DecisionDialog } from '@/components/clips/decision-dialog';
import { Handle } from '@/components/clips/handle';
import { reasonOptions } from '@/components/clips/reason-options';
import { ClipStatusChip } from '@/components/clips/status-chips';
import { CommandButton } from '@/components/campaigns/command-button';
import { LocalText } from '@/components/campaigns/long-text';
import { ClipOutcome } from '@/components/results/clip-outcome';
import { StatusChip } from '@/components/ui/status-chip';

/** One clip as the client reads it, with the two opinions while one may still be given (BR-3.7). */
export async function BrandClipRow({ clip, result, brand, codes, locale }: { clip: BrandClip; result?: ClipFigure; brand: Pick<BrandMembership, 'roles' | 'permissions'>; codes: ReasonCode[]; locale: Locale }) {
  const t = await getTranslations('brandClips.list');
  const tp = await getTranslations('campaignParts');
  const reason = clip.status === 'rejected' ? codes.find(({ code }) => code === clip.reason_code) : undefined;
  const opinion = clip.opinion ?? 'none';
  const offers = brandClipOffers(clip, brand);
  return (
    <ClipRow
      platform={clip.platform}
      url={clip.url}
      title={<Handle handle={clip.handle} />}
      meta={
        <>
          <LocalText ar={clip.campaign_title_ar} en={clip.campaign_title_en} locale={locale} /> · {t('submittedOn', { date: formatDate(clip.submitted_at, locale) })}
          {reason ? (
            <>
              {' · '}
              <LocalText ar={reason.label_ar} en={reason.label_en} locale={locale} />
            </>
          ) : null}
        </>
      }
      chips={
        <ClipOutcome
          status={
            <>
              <ClipStatusChip status={clip.status} />
              {clip.client_can_review ? <StatusChip tone={opinionTone[opinion]}>{t(`opinion.${opinion}`)}</StatusChip> : null}
            </>
          }
          result={result}
          locale={locale}
        />
      }
      actions={
        offers.length > 0 ? (
          <>
            <CommandButton
              action={clientOpinionAction}
              hidden={{ clip_id: clip.clip_id, decision: 'approve' }}
              label={t('accept')}
              pending={t('sending')}
              variant="secondary"
              confirm={{ question: t('acceptAsk'), yes: t('accept'), no: tp('goBack') }}
            />
            <DecisionDialog
              trigger={t('reject')}
              tone="danger"
              title={t('rejectTitle')}
              body={<p>{t('rejectBody')}</p>}
              reasons={reasonOptions(reasonsFor('reject', 'brand', codes), locale)}
              reasonLabel={t('reason')}
              reasonPlaceholder={t('reasonChoose')}
              noteLabel={t('note')}
              noteHint={t('noteHint')}
              confirm={t('rejectYes')}
              pending={t('sending')}
              cancel={tp('goBack')}
              action={clientOpinionAction}
              hidden={{ clip_id: clip.clip_id, decision: 'reject' }}
            />
          </>
        ) : undefined
      }
    />
  );
}
