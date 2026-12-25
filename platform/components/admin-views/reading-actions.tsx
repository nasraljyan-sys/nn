import { getTranslations } from 'next-intl/server';
import type { ClipStatus } from '@/lib/clips/types';
import { formatCount } from '@/lib/money';
import { approveReadingAction, rejectReadingAction } from '@/lib/rewards/actions';
import type { Reading } from '@/lib/rewards/narrow';
import { readingOffer } from '@/lib/rewards/offers';
import { CommandButton } from '@/components/campaigns/command-button';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';

/** Approving or rejecting a reading that waits; and when this person cannot approve it, why. */
export async function ReadingActions({ reading, clipStatus, reviewer }: { reading: Reading; clipStatus: ClipStatus; reviewer: boolean }) {
  const offer = readingOffer(reading, clipStatus, reviewer);
  if (!offer.approve && !offer.reject) return null;
  const t = await getTranslations('adminViews.actions');
  const hidden = { snapshot_id: reading.snapshot_id };
  const shown = formatCount(reading.views);
  return (
    <div className="flex min-w-0 flex-col items-start gap-2">
      {offer.why ? <p className="text-label max-w-[48ch] text-muted">{t(`why.${offer.why}`)}</p> : null}
      <div className="flex flex-wrap items-start gap-2">
        {offer.approve ? (
          <CommandButton variant="ok" action={approveReadingAction} hidden={hidden} label={t('approve')} pending={t('sending')} confirm={{ question: t('approveAsk', { shown }), yes: t('approve'), no: t('cancel') }} />
        ) : null}
        <ReasonDialog
          tone="danger"
          trigger={t('reject')}
          title={t('rejectTitle', { shown })}
          body={t('rejectBody')}
          reasonLabel={t('reason')}
          reasonHint={t('reasonHint')}
          confirm={t('reject')}
          pending={t('sending')}
          cancel={t('cancel')}
          action={rejectReadingAction}
          hidden={hidden}
        />
      </div>
    </div>
  );
}
