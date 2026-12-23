import { getTranslations } from 'next-intl/server';
import { activateCampaignAction, cancelCampaignAction, completeCampaignAction, pauseCampaignAction, resumeCampaignAction } from '@/lib/campaigns/actions';
import type { ActivationBlocker, AgencyOffer } from '@/lib/campaigns/offers';
import type { CampaignRow } from '@/lib/campaigns/types';
import { formatDate } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { CommandButton } from '@/components/campaigns/command-button';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { ActionButton } from '@/components/ui/action-button';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { Step } from './step';

/** The steps that move a campaign from one state to the next, whichever are offered now. */
export async function LifecycleSection({
  campaign,
  offers,
  blockers,
  locale,
}: {
  campaign: CampaignRow;
  offers: readonly AgencyOffer[];
  /** `activationBlockers()` of an approved campaign. */
  blockers: readonly ActivationBlocker[];
  locale: Locale;
}) {
  const t = await getTranslations('adminCampaigns.page.lifecycle');
  const tp = await getTranslations('campaignParts');
  const hidden = { campaign_id: campaign.id };
  const starts = campaign.starts_at === null ? '' : formatDate(campaign.starts_at, locale);
  const ends = campaign.ends_at === null ? '' : formatDate(campaign.ends_at, locale);
  // Past its end day a campaign can never be activated again: there is no button to try.
  const ended = blockers.includes('ended');
  const running = campaign.status === 'active' || campaign.status === 'paused';
  return (
    <section id="lifecycle" className="scroll-mt-24">
      <Card title={t('title')}>
        <div className="flex min-w-0 flex-col gap-4">
          {offers.includes('activate') ? (
            <Step title={t('activateTitle')} lead={ended ? undefined : t('activateLead')}>
              {ended ? (
                <Alert tone="wait">{t('ended', { date: ends })}</Alert>
              ) : (
                <>
                  {blockers.length > 0 ? (
                    <Alert tone="wait">
                      <p>{t('blocked')}</p>
                      <ul className="flex list-disc flex-col gap-0.5 ps-5">
                        {blockers.includes('not_funded') ? <li>{t('notFunded')}</li> : null}
                        {blockers.includes('not_started') ? <li>{t('notStarted', { date: starts })}</li> : null}
                      </ul>
                    </Alert>
                  ) : null}
                  <ActionButton action={activateCampaignAction} hidden={hidden} label={t('activate')} pending={t('activating')} variant={blockers.length === 0 ? 'primary' : 'secondary'} />
                </>
              )}
            </Step>
          ) : null}
          {offers.includes('resume') ? (
            <Step title={t('resumeTitle')} lead={t('resumeLead')}>
              <ActionButton action={resumeCampaignAction} hidden={hidden} label={t('resume')} pending={t('resuming')} variant="primary" />
            </Step>
          ) : null}
          {/* While a request to pause waits, pausing is one of its two answers, in its own card. */}
          {offers.includes('pause') && !offers.includes('answer_pause_request') ? (
            <Step title={t('pauseTitle')} lead={t('pauseLead')}>
              <div>
                <ReasonDialog
                  trigger={t('pause')}
                  title={t('pauseDialogTitle')}
                  body={<p>{t('pauseLead')}</p>}
                  reasonLabel={t('pauseReason')}
                  reasonHint={t('pauseHint')}
                  confirm={t('pause')}
                  pending={t('pausing')}
                  cancel={tp('goBack')}
                  action={pauseCampaignAction}
                  hidden={hidden}
                />
              </div>
            </Step>
          ) : null}
          {offers.includes('complete') ? (
            <Step title={t('completeTitle')} lead={t('completeLead', { date: ends })}>
              <CommandButton
                action={completeCampaignAction}
                hidden={hidden}
                label={t('complete')}
                pending={t('completing')}
                variant="secondary"
                confirm={{ question: t('completeAsk'), yes: t('completeYes'), no: t('completeNo') }}
              />
            </Step>
          ) : null}
          {offers.includes('cancel') ? (
            <Step title={t('cancelTitle')} lead={t('cancelLead')}>
              <div>
                <ReasonDialog
                  trigger={t('cancel')}
                  tone="danger"
                  title={t('cancelDialogTitle')}
                  body={
                    <>
                      <p>{t('cancelBody')}</p>
                      {campaign.status === 'approved' ? <p>{t('cancelFunded')}</p> : null}
                      {running ? <p>{t('cancelRunning')}</p> : null}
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
              </div>
            </Step>
          ) : null}
        </div>
      </Card>
    </section>
  );
}
