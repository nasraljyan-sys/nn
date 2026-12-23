import { getTranslations } from 'next-intl/server';
import { approveCampaignAction } from '@/lib/campaigns/actions';
import { missingForApproval } from '@/lib/campaigns/offers';
import type { CampaignRow, TermsVersion } from '@/lib/campaigns/types';
import { CommandButton } from '@/components/campaigns/command-button';
import { MissingList } from '@/components/campaigns/missing-list';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';

/** The approval, after which the budget, the fee and the pricing model never change again (BR-2.3). */
export async function ApprovalSection({ campaign, versions }: { campaign: CampaignRow; versions: TermsVersion[] }) {
  const t = await getTranslations('adminCampaigns.page.approval');
  const missing = missingForApproval(campaign, versions);
  return (
    <section id="approval" className="scroll-mt-24">
      <Card title={t('title')}>
        {missing.length > 0 ? (
          <Alert tone="wait">
            <MissingList title={t('missing')} words={missing} />
          </Alert>
        ) : null}
        <p className="text-body max-w-[65ch]">{t('lead')}</p>
        {/* A refusal names what was missing then: once that changes, the button starts afresh without it. */}
        <CommandButton
          key={missing.join(' ')}
          action={approveCampaignAction}
          hidden={{ campaign_id: campaign.id }}
          label={t('approve')}
          pending={t('approving')}
          variant={missing.length === 0 ? 'primary' : 'secondary'}
          confirm={{ question: t('ask'), yes: t('yes'), no: t('no') }}
        />
      </Card>
    </section>
  );
}
