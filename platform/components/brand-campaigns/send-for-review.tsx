import { getTranslations } from 'next-intl/server';
import { submitCampaignAction } from '@/lib/campaigns/actions';
import { missingForSubmit } from '@/lib/campaigns/offers';
import type { CampaignRow, ContentItem } from '@/lib/campaigns/types';
import { CommandButton } from '@/components/campaigns/command-button';
import { MissingList } from '@/components/campaigns/missing-list';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';

/** Sending the draft to the agency (BR-2.1). The button always stands: the list the server answers with wins. */
export async function SendForReview({ campaign, content }: { campaign: CampaignRow; content: ContentItem[] }) {
  const t = await getTranslations('brandCampaigns.page.send');
  const missing = missingForSubmit(campaign, content);
  return (
    <section id="send" className="scroll-mt-24">
      <Card title={t('title')}>
        {missing.length > 0 ? (
          <Alert tone="wait">
            <MissingList title={t('missing')} words={missing} />
          </Alert>
        ) : null}
        <p className="text-body max-w-[65ch]">{t(missing.length > 0 ? 'lead' : 'ready')}</p>
        {/* A refusal names what was missing then: once that changes, the button starts afresh without it. */}
        <CommandButton
          key={missing.join(' ')}
          action={submitCampaignAction}
          hidden={{ campaign_id: campaign.id }}
          label={t('send')}
          pending={t('sending')}
          variant={missing.length === 0 ? 'primary' : 'secondary'}
        />
      </Card>
    </section>
  );
}
