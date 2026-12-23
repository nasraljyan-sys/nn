import type { CampaignRow, PricingModel, TermsVersion } from '@/lib/campaigns/types';
import { riyadhDayOf } from '@/lib/dates';
import { formatAmount, formatCount } from '@/lib/money';
import type { instructionsFields, termsFields } from '@/lib/validation/campaigns';

export type TermsField = Exclude<(typeof termsFields)[number], 'campaign_id'>;
export type InstructionsField = Exclude<(typeof instructionsFields)[number], 'campaign_id'>;

/**
 * What the two forms start from: the saved values as a person would type them, and only
 * those, because they travel to the browser. Pure, so it can be tested without a page.
 */

const amount = (halalas: number | null): string => (halalas === null ? '' : formatAmount(halalas));
const figure = (value: number | null): string => (value === null ? '' : String(value));
const day = (moment: string | null): string => (moment === null ? '' : riyadhDayOf(moment));

/**
 * The saved commercial terms, or null while none were set: the form is then empty, and
 * nothing in it is a suggestion — the row's own defaults (a minimum of 0 views, no review by
 * the client) are the database's, not a choice someone made.
 */
export function termsValuesOf(campaign: CampaignRow): Record<TermsField, string> | null {
  if (campaign.pricing_model === null) return null;
  const fee = campaign.fee_model;
  return {
    pricing_model: campaign.pricing_model,
    rate_per_1000: amount(campaign.rate_per_1000),
    fixed_reward: amount(campaign.fixed_reward),
    rewards_budget: amount(campaign.rewards_budget),
    fee_type: fee?.type ?? '',
    fee_percent: fee === null || fee.type === 'fixed' ? '' : figure(fee.percent),
    fee_fixed: fee?.type === 'fixed' ? amount(fee.amount) : '',
    fee_minimum: fee?.type === 'percent_min' ? amount(fee.minimum) : '',
    min_views: formatCount(campaign.min_views),
    clip_cap: amount(campaign.clip_cap),
    clipper_cap: amount(campaign.clipper_cap),
    starts_on: day(campaign.starts_at),
    ends_on: day(campaign.ends_at),
    review_reserve_pct: figure(campaign.review_reserve_pct),
    close_submissions_pct: figure(campaign.close_submissions_pct),
    earning_window_days: figure(campaign.earning_window_days),
    hold_days: figure(campaign.hold_days),
    client_can_review: campaign.client_can_review ? '1' : '',
    audience_rule: campaign.audience_rule ?? '',
  };
}

/** The newest version's text and requirements with the prices in force. The note is always written anew. */
export function instructionsValuesOf(campaign: CampaignRow, versions: readonly TermsVersion[]): Record<InstructionsField, string> {
  const latest = versions.reduce<TermsVersion | null>((newest, version) => (newest === null || version.version > newest.version ? version : newest), null);
  return {
    body_ar: latest?.body_ar ?? '',
    body_en: latest?.body_en ?? '',
    hashtags: (latest?.requirements.hashtags ?? []).map((tag) => `#${tag}`).join(' '),
    disclosure: latest?.requirements.disclosure ? '1' : '',
    change_note: '',
    rate_per_1000: amount(campaign.rate_per_1000),
    fixed_reward: amount(campaign.fixed_reward),
    min_views: formatCount(campaign.min_views),
    clip_cap: amount(campaign.clip_cap),
    clipper_cap: amount(campaign.clipper_cap),
  };
}

/** The prices a pricing model uses. */
export function pricesOf(model: PricingModel): ('rate_per_1000' | 'fixed_reward')[] {
  if (model === 'cpm') return ['rate_per_1000'];
  return model === 'fixed' ? ['fixed_reward'] : ['rate_per_1000', 'fixed_reward'];
}
