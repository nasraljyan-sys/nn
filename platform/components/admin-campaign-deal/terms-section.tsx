import { getTranslations } from 'next-intl/server';
import { TermsList } from '@/components/campaigns/terms-list';
import { Card } from '@/components/ui/card';
import type { CampaignRow, TermsDefaults } from '@/lib/campaigns/types';
import { todayInRiyadh } from '@/lib/dates';
import type { Locale } from '@/lib/i18n/routing';
import { termsValuesOf } from './deal-values';
import { TermsForm } from './terms-form';

/**
 * What was agreed with the client: price, budget, fee, limits and days. Set by the campaign
 * manager while the campaign is in review and fixed by its approval (BR-2.3); from then on
 * prices and limits change only with a new version of the instructions (BR-2.12).
 */
export async function TermsSection({ campaign, canEdit, defaults, locale }: { campaign: CampaignRow; canEdit: boolean; defaults: TermsDefaults | null; locale: Locale }) {
  const t = await getTranslations('adminCampaignDeal.terms');
  const saved = termsValuesOf(campaign);
  const list = saved ? <TermsList campaign={campaign} show="agency" locale={locale} /> : null;

  let note: string | null = null;
  if (canEdit) note = saved ? null : t('firstTime');
  else if (campaign.status === 'in_review') note = t(saved ? 'inReview' : 'inReviewEmpty');
  else if (saved === null) note = t('never');
  else if (campaign.status === 'approved' || campaign.status === 'active' || campaign.status === 'paused') note = t('fixed');
  else if (campaign.status !== 'cancelled') note = t('fixedEnded');

  return (
    <div id="terms" className="min-w-0 scroll-mt-24">
      <Card title={t('title')} lead={t('lead')}>
        {note ? <p className="text-small max-w-[75ch] text-muted">{note}</p> : null}
        {canEdit ? (
          <TermsForm campaignId={campaign.id} saved={saved} defaults={defaults} today={todayInRiyadh()}>
            {list}
          </TermsForm>
        ) : (
          list
        )}
      </Card>
    </div>
  );
}
