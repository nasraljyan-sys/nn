import { getTranslations } from 'next-intl/server';
import { oneOf } from '@/lib/campaigns/narrow';
import { viewsModes } from '@/lib/campaigns/vocabulary';
import type { CampaignRow, ClipperCampaign } from '@/lib/campaigns/types';
import { formatDate, formatPercent } from '@/lib/format';
import type { Locale } from '@/lib/i18n/routing';
import { formatCount } from '@/lib/money';
import { Amount } from './amount';
import { DefinitionList, type Definition } from './definition-list';
import { FreeText } from './long-text';
import { PlatformMarks } from './platform-marks';

/** The lines the client's and the clipper's terms have in common, each worded in one place. */
async function termLines(campaign: Pick<CampaignRow, 'pricing_model' | 'rate_per_1000' | 'fixed_reward' | 'min_views' | 'min_views_mode' | 'clip_cap' | 'clipper_cap' | 'starts_at' | 'ends_at' | 'earning_window_days' | 'hold_days' | 'audience_rule'>, locale: Locale) {
  const t = await getTranslations('campaigns');
  const tp = await getTranslations('campaignParts');
  const notSet = <span className="text-muted">{t('terms.notSet')}</span>;
  const cap = (halalas: number | null) => (halalas === null ? t('terms.noCap') : <Amount halalas={halalas} locale={locale} />);
  const day = (moment: string | null) => (moment === null ? notSet : formatDate(moment, locale));
  const days = (count: number | null) => (count === null ? notSet : t('terms.days', { count }));
  const model = campaign.pricing_model;

  const price: Definition[] = [{ label: t('terms.pricing_model'), value: model === null ? notSet : t(`pricing.${model}`) }];
  // Only the prices the pricing model uses: the other one is not part of the agreement.
  if (model === 'cpm' || model === 'hybrid') price.push({ label: t('terms.rate_per_1000'), value: <Amount halalas={campaign.rate_per_1000} locale={locale} /> });
  if (model === 'fixed' || model === 'hybrid') price.push({ label: t('terms.fixed_reward'), value: <Amount halalas={campaign.fixed_reward} locale={locale} /> });

  // Settled when the campaign is approved; until then there is nothing agreed to state.
  const mode = campaign.min_views > 0 ? oneOf(viewsModes, campaign.min_views_mode) : null;
  const limits: Definition[] = [
    { label: t('terms.min_views'), value: <span className="num font-bold">{formatCount(campaign.min_views)}</span>, note: mode === null ? undefined : tp(`terms.views.${mode}`) },
    { label: t('terms.clip_cap'), value: cap(campaign.clip_cap) },
    { label: t('terms.clipper_cap'), value: cap(campaign.clipper_cap) },
  ];
  const time: Definition[] = [
    { label: t('terms.starts_at'), value: day(campaign.starts_at) },
    { label: t('terms.ends_at'), value: day(campaign.ends_at) },
    { label: t('terms.earning_window_days'), value: days(campaign.earning_window_days) },
    { label: t('terms.hold_days'), value: days(campaign.hold_days) },
  ];
  const audience: Definition = {
    label: t('terms.audience_rule'),
    value: campaign.audience_rule?.trim() ? <FreeText text={campaign.audience_rule} /> : tp('terms.noCondition'),
    wide: true,
  };
  return { price, limits, time, audience, notSet };
}

/** What the client asked for, before anything was agreed. */
export async function RequestList({ campaign, locale }: { campaign: Pick<CampaignRow, 'objective' | 'audience_note' | 'category' | 'platforms' | 'requested_budget'>; locale: Locale }) {
  const t = await getTranslations('campaigns.terms');
  const text = (value: string | null) => (value?.trim() ? <FreeText text={value} /> : <span className="text-muted">{t('notSet')}</span>);
  return (
    <DefinitionList
      columns={2}
      items={[
        { label: t('objective'), value: text(campaign.objective), wide: true },
        { label: t('audience_note'), value: text(campaign.audience_note), wide: true },
        { label: t('category'), value: text(campaign.category) },
        { label: t('platforms'), value: <PlatformMarks platforms={campaign.platforms} /> },
        { label: t('requested_budget'), value: campaign.requested_budget === null ? text(null) : <Amount halalas={campaign.requested_budget} locale={locale} /> },
      ]}
    />
  );
}

/**
 * The commercial terms agreed with the client — nothing until they are set. The agency also
 * sees how it runs the budget: the reserve and the share at which submissions close.
 * Never on a clipper's page: it names the budget and the fee (`ClipperTermsList` does not).
 */
export async function TermsList({ campaign, show, rows, locale }: { campaign: CampaignRow; show: 'agency' | 'brand'; /** Each label opposite its value, for a narrow column. */ rows?: boolean; locale: Locale }) {
  if (campaign.pricing_model === null) return null;
  const t = await getTranslations('campaigns');
  const tp = await getTranslations('campaignParts');
  const { price, limits, time, audience, notSet } = await termLines(campaign, locale);
  const percent = (value: number | null) => (value === null ? notSet : <span className="num font-bold">{formatPercent(value, locale)}</span>);
  const fee = campaign.fee_model;

  const items: Definition[] = [
    ...price,
    { label: t('terms.rewards_budget'), value: <Amount halalas={campaign.rewards_budget} locale={locale} /> },
    {
      label: t('terms.fee_model'),
      value:
        fee === null ? (
          notSet
        ) : fee.type === 'fixed' ? (
          t('fee.fixed')
        ) : (
          <>
            {percent(fee.percent)} · {t('fee.percent')}
          </>
        ),
      note: fee?.type === 'percent_min' ? tp.rich('terms.feeMinimum', { amount: () => <Amount halalas={fee.minimum} locale={locale} /> }) : undefined,
    },
    { label: t('terms.fee_amount'), value: <Amount halalas={campaign.fee_amount} locale={locale} /> },
    ...limits,
    ...time,
  ];
  if (show === 'agency') {
    items.push(
      { label: t('terms.review_reserve_pct'), value: percent(campaign.review_reserve_pct) },
      { label: t('terms.close_submissions_pct'), value: percent(campaign.close_submissions_pct) },
    );
  }
  items.push({ label: t('terms.client_can_review'), value: t(campaign.client_can_review ? 'terms.yes' : 'terms.no') }, audience);
  return <DefinitionList columns={2} rows={rows} items={items} />;
}

/** What a clipper is told: what a clip earns and until when. No budget and no fee (BR-8.3). */
export async function ClipperTermsList({ campaign, locale }: { campaign: ClipperCampaign; locale: Locale }) {
  const { price, limits, time, audience } = await termLines(campaign, locale);
  return <DefinitionList columns={2} items={[...price, ...limits, ...time, audience]} />;
}
