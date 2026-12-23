import { getTranslations } from 'next-intl/server';
import { dismissPauseRequestAction, pauseCampaignAction } from '@/lib/campaigns/actions';
import type { CampaignRow } from '@/lib/campaigns/types';
import { formatDateTime } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { CommandButton } from '@/components/campaigns/command-button';
import { FreeText } from '@/components/campaigns/long-text';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { Card } from '@/components/ui/card';

/** The client's request to pause a running campaign, and the two answers to it. */
export async function PauseRequest({ campaign, askedBy, locale }: { campaign: CampaignRow; /** Null when it cannot be told. */ askedBy: string | null; locale: Locale }) {
  if (campaign.pause_requested_at === null) return null;
  const t = await getTranslations('adminCampaigns.page.pauseRequest');
  const tl = await getTranslations('adminCampaigns.page.lifecycle');
  const tp = await getTranslations('campaignParts');
  const date = formatDateTime(campaign.pause_requested_at, locale);
  return (
    <section id="pause-request" className="scroll-mt-24">
      <Card title={t('title')}>
        {campaign.pause_request_note?.trim() ? (
          <blockquote className="text-body border-s-2 border-line ps-3">
            <FreeText text={campaign.pause_request_note} />
          </blockquote>
        ) : null}
        <p className="text-small text-muted">{askedBy !== null ? t.rich('by', { person: askedBy, date, name: (chunks) => <bdi>{chunks}</bdi> }) : t('at', { date })}</p>
        <div className="flex flex-wrap items-start gap-3">
          <ReasonDialog
            trigger={t('pause')}
            triggerVariant="primary"
            title={tl('pauseDialogTitle')}
            body={<p>{tl('pauseLead')}</p>}
            reasonLabel={tl('pauseReason')}
            reasonHint={tl('pauseHint')}
            confirm={tl('pause')}
            pending={tl('pausing')}
            cancel={tp('goBack')}
            action={pauseCampaignAction}
            hidden={{ campaign_id: campaign.id }}
          />
          <CommandButton
            action={dismissPauseRequestAction}
            hidden={{ campaign_id: campaign.id }}
            label={t('dismiss')}
            pending={t('dismissing')}
            variant="secondary"
            confirm={{ question: t('dismissAsk'), yes: t('dismissYes'), no: t('dismissNo') }}
          />
        </div>
      </Card>
    </section>
  );
}
