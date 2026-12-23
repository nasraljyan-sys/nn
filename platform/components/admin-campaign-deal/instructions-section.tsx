import { getTranslations } from 'next-intl/server';
import { InstructionsView } from '@/components/campaigns/instructions-view';
import { Card } from '@/components/ui/card';
import type { CampaignRow, TermsVersion } from '@/lib/campaigns/types';
import type { Locale } from '@/lib/i18n/routing';
import { instructionsValuesOf, pricesOf } from './deal-values';
import { InstructionsForm } from './instructions-form';

/** The text clippers accept before they join, in numbered versions; the newest is the one in force. */
export async function InstructionsSection({ campaign, versions, mode, locale }: { campaign: CampaignRow; versions: TermsVersion[]; mode: 'first' | 'next' | 'read'; locale: Locale }) {
  const t = await getTranslations('adminCampaignDeal.instructions');
  const empty = versions.length === 0;
  const view = empty ? null : <InstructionsView versions={versions} current={campaign.current_terms_version} locale={locale} />;
  // Numbers are given by the campaign's own counter, whatever the list shows.
  const count = campaign.current_terms_version ?? 0;

  return (
    <div id="instructions" className="min-w-0 scroll-mt-24">
      <Card title={t('title')} lead={t('lead')}>
        {empty ? <p className="text-small max-w-[75ch] text-muted">{t(mode === 'first' ? 'emptyFirst' : campaign.status === 'in_review' ? 'emptyInReview' : 'empty')}</p> : null}
        {mode === 'read' ? (
          view
        ) : (
          <InstructionsForm
            campaignId={campaign.id}
            saved={instructionsValuesOf(campaign, versions)}
            versionCount={count}
            prices={mode === 'next' && campaign.pricing_model !== null ? pricesOf(campaign.pricing_model) : undefined}
            joined={campaign.status === 'active' || campaign.status === 'paused'}
          >
            {view}
          </InstructionsForm>
        )}
      </Card>
    </div>
  );
}
