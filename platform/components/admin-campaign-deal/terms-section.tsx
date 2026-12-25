import { getTranslations } from 'next-intl/server';
import { Amount } from '@/components/campaigns/amount';
import { Fold } from '@/components/campaigns/fold';
import { TermsList } from '@/components/campaigns/terms-list';
import { Card } from '@/components/ui/card';
import { Facts, type Fact } from '@/components/ui/facts';
import type { CampaignRow, TermsDefaults } from '@/lib/campaigns/types';
import { todayInRiyadh } from '@/lib/dates';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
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

  const tt = await getTranslations('campaigns.terms');
  // Once agreed, what a clip earns is what is looked up; the rest of the terms opens under it.
  const agreed = saved !== null && !canEdit && campaign.status !== 'in_review';
  const cap = (halalas: number | null) => (halalas === null ? tt('noCap') : <Amount halalas={halalas} locale={locale} />);
  const model = campaign.pricing_model;
  const key: Fact[] = [
    ...(model === 'cpm' || model === 'hybrid' ? [{ label: tt('rate_per_1000'), value: <Amount halalas={campaign.rate_per_1000} locale={locale} /> }] : []),
    ...(model === 'fixed' || model === 'hybrid' ? [{ label: tt('fixed_reward'), value: <Amount halalas={campaign.fixed_reward} locale={locale} /> }] : []),
    { label: tt('min_views'), value: <span className="num text-[1.12em] leading-tight font-extrabold">{formatCount(campaign.min_views)}</span> },
    { label: tt('clip_cap'), value: cap(campaign.clip_cap) },
    { label: tt('clipper_cap'), value: cap(campaign.clipper_cap) },
  ];

  let note: string | null = null;
  if (canEdit) note = saved ? null : t('firstTime');
  else if (campaign.status === 'in_review') note = t(saved ? 'inReview' : 'inReviewEmpty');
  else if (saved === null) note = t('never');
  else if (campaign.status === 'approved' || campaign.status === 'active' || campaign.status === 'paused') note = t('fixed');
  else if (campaign.status !== 'cancelled') note = t('fixedEnded');

  return (
    <div id="terms" className="min-w-0 scroll-mt-24">
      <Card title={t('title')} lead={agreed || saved === null ? undefined : t('lead')}>
        {agreed ? <Facts items={key} /> : null}
        {note ? <p className="text-small max-w-[75ch] text-muted">{note}</p> : null}
        {agreed ? (
          <Fold summary={t('all')}>{list}</Fold>
        ) : canEdit ? (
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
