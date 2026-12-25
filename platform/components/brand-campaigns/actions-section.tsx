import { getTranslations } from 'next-intl/server';
import { cancelCampaignAction, requestPauseAction } from '@/lib/campaigns/actions';
import type { BrandOffer } from '@/lib/campaigns/offers';
import type { CampaignRow, Funding } from '@/lib/campaigns/types';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { Card } from '@/components/ui/card';

/**
 * What the client may do to the campaign itself: cancel it until it runs (BR-2.9), and while
 * it runs ask the agency to pause it (BR-2.11). One of the two at a time, or neither.
 */
export async function ActionsSection({ campaign, offers, funding }: { campaign: CampaignRow; offers: readonly BrandOffer[]; /** Null for a reader who may not see the money. */ funding: Funding | null }) {
  const t = await getTranslations('brandCampaigns.page.actions');
  const tc = await getTranslations('common');
  const tp = await getTranslations('campaignParts');
  const hidden = { campaign_id: campaign.id };
  // Somebody who cannot see the money is told what happens to it if there is any.
  const paid = funding === null ? 'unknown' : funding.funded || funding.received > 0 ? 'yes' : 'no';
  const pause = offers.includes('request_pause');
  return (
    <section id={pause ? 'pause' : 'cancel'} className="scroll-mt-24">
      <Card title={t(pause ? 'pauseTitle' : 'cancelTitle')}>
        <p className="text-small max-w-[65ch] text-muted">{t(pause ? 'pauseLead' : 'cancelLead')}</p>
        <div>
          {pause ? (
            <ReasonDialog
              trigger={t('pause')}
              title={t('pauseDialogTitle')}
              body={<p>{t('pauseBody')}</p>}
              reasonLabel={t('pauseReason')}
              reasonHint={t('pauseHint')}
              confirm={t('pauseYes')}
              pending={tc('sending')}
              cancel={tp('goBack')}
              action={requestPauseAction}
              hidden={hidden}
            />
          ) : (
            <ReasonDialog
              trigger={t('cancel')}
              tone="danger"
              title={t('cancelDialogTitle')}
              body={
                <>
                  <p>{t('cancelBody')}</p>
                  {campaign.status === 'approved' && paid !== 'no' ? <p>{t(paid === 'yes' ? 'cancelFunded' : 'cancelIfFunded')}</p> : null}
                </>
              }
              reasonLabel={t('cancelReason')}
              reasonHint={t('cancelHint')}
              confirm={t('cancel')}
              pending={t('cancelling')}
              cancel={t('cancelNo')}
              action={cancelCampaignAction}
              hidden={hidden}
            />
          )}
        </div>
      </Card>
    </section>
  );
}
