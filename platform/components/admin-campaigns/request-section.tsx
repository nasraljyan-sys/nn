import { getTranslations } from 'next-intl/server';
import { returnCampaignAction, submitCampaignAction } from '@/lib/campaigns/actions';
import { missingForSubmit, type AgencyOffer } from '@/lib/campaigns/offers';
import type { CampaignRow, ContentItem } from '@/lib/campaigns/types';
import type { Locale } from '@/lib/i18n/routing';
import { FoldCard } from '@/components/admin-ops/fold-card';
import { CommandButton } from '@/components/campaigns/command-button';
import { DraftForm } from '@/components/campaigns/draft-form';
import { Fold } from '@/components/campaigns/fold';
import { MissingList } from '@/components/campaigns/missing-list';
import { ReasonDialog } from '@/components/campaigns/reason-dialog';
import { RequestList } from '@/components/campaigns/terms-list';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { Step } from './step';

/** What the client asked for; while it is a draft, editing it and sending it on; in review, returning it. */
export async function RequestSection({ campaign, content, offers, locale }: { campaign: CampaignRow; content: ContentItem[]; offers: readonly AgencyOffer[]; locale: Locale }) {
  const t = await getTranslations('adminCampaigns.page.request');
  const tp = await getTranslations('campaignParts');
  const missing = missingForSubmit(campaign, content);
  const { id, title_ar, title_en, objective, audience_note, category, platforms, requested_budget } = campaign;
  // Sent, answered and agreed: nothing is done here any more, so it opens on demand.
  if (!offers.includes('edit_draft') && !offers.includes('submit') && !offers.includes('return') && campaign.status !== 'draft' && campaign.status !== 'in_review') {
    return (
      <section id="request" className="min-w-0 scroll-mt-24">
        <FoldCard title={t('title')} line={objective?.trim() ? <bdi>{objective}</bdi> : undefined}>
          <RequestList campaign={campaign} locale={locale} />
        </FoldCard>
      </section>
    );
  }
  return (
    <section id="request" className="min-w-0 scroll-mt-24">
      <Card title={t('title')} lead={offers.includes('edit_draft') ? t('leadBehalf') : undefined}>
        <RequestList campaign={campaign} locale={locale} />
        {offers.includes('edit_draft') ? (
          <Fold summary={t('edit')}>
            {/* These values and no others travel to the browser. */}
            <DraftForm mode="edit" panel="admin" locale={locale} campaign={{ id, title_ar, title_en, objective, audience_note, category, platforms, requested_budget }} />
          </Fold>
        ) : null}
        {offers.includes('submit') ? (
          <Step title={t('submitTitle')} lead={missing.length === 0 ? t('submitNote') : undefined}>
            {missing.length > 0 ? (
              <Alert tone="wait">
                <MissingList title={t('missing')} words={missing} />
              </Alert>
            ) : null}
            {/* A refusal names what was missing then: once that changes, the button starts afresh without it. */}
            <CommandButton
              key={missing.join(' ')}
              action={submitCampaignAction}
              hidden={{ campaign_id: id }}
              label={t('submit')}
              pending={t('submitting')}
              variant={missing.length === 0 ? 'primary' : 'secondary'}
            />
          </Step>
        ) : null}
        {offers.includes('return') ? (
          <Step title={t('return')} lead={t('returnLead')}>
            <div>
              <ReasonDialog
                trigger={t('return')}
                title={t('returnTitle')}
                body={<p>{t('returnBody')}</p>}
                reasonLabel={t('returnReason')}
                reasonHint={t('returnHint')}
                confirm={t('returnYes')}
                pending={t('returning')}
                cancel={tp('goBack')}
                action={returnCampaignAction}
                hidden={{ campaign_id: id }}
              />
            </div>
          </Step>
        ) : null}
      </Card>
    </section>
  );
}
