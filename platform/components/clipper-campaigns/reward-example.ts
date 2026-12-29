import type { ClipperCampaign } from '@/lib/campaigns/types';
import type { Halalas } from '@/lib/money';

/**
 * The arithmetic of one clip's reward, for the example on a campaign's page and nothing else.
 * What a clip really earns is worked out in the database alone (`internal.reward_target`,
 * BR-5.1), from an approved reading; no amount shown as earned ever comes from here.
 *
 * Whole numbers throughout: halalas and views, rounded down once, as the database rounds.
 */
export interface ExampleTerms {
  /** Halalas for each thousand views; 0 when the campaign pays a fixed reward only. */
  rate: Halalas;
  /** Added once when the clip is accepted; 0 when there is none. */
  fixed: Halalas;
  minViews: number;
  /** Whether only the views above `minViews` count. */
  excessOnly: boolean;
  clipCap: Halalas | null;
  /** The most one clipper earns in the campaign, from all their clips together. */
  clipperCap: Halalas | null;
}

export interface Example {
  /** The views that count. */
  counted: number;
  fromViews: Halalas;
  total: Halalas;
  belowMinimum: boolean;
  /** Which cap stops the total, when one does. */
  capped: 'clip' | 'clipper' | null;
}

export function exampleTermsOf(campaign: Pick<ClipperCampaign, 'pricing_model' | 'rate_per_1000' | 'fixed_reward' | 'min_views' | 'min_views_mode' | 'clip_cap' | 'clipper_cap'>): ExampleTerms | null {
  const model = campaign.pricing_model;
  const rate = model === 'cpm' || model === 'hybrid' ? campaign.rate_per_1000 : null;
  // Without a price for views there is nothing to multiply.
  if (rate === null || rate <= 0) return null;
  return {
    rate,
    fixed: model === 'hybrid' ? (campaign.fixed_reward ?? 0) : 0,
    minViews: campaign.min_views,
    excessOnly: campaign.min_views_mode === 'excess',
    clipCap: campaign.clip_cap,
    clipperCap: campaign.clipper_cap,
  };
}

/** The lower of the two caps: an example never comes to more than one clip could bring. */
function capOf({ clipCap, clipperCap }: ExampleTerms): { most: Halalas; of: 'clip' | 'clipper' } | null {
  if (clipperCap !== null && (clipCap === null || clipperCap < clipCap)) return { most: clipperCap, of: 'clipper' };
  return clipCap === null ? null : { most: clipCap, of: 'clip' };
}

export function exampleOf(views: number, terms: ExampleTerms): Example {
  const { rate, fixed, minViews, excessOnly } = terms;
  const belowMinimum = views < minViews;
  const counted = belowMinimum ? 0 : excessOnly ? views - minViews : views;
  const product = counted * rate;
  const fromViews = (product - (product % 1000)) / 1000;
  const whole = fromViews + fixed;
  const cap = capOf(terms);
  const over = cap !== null && whole > cap.most;
  return { counted, fromViews, total: over ? cap.most : whole, belowMinimum, capped: over ? cap.of : null };
}

/** The end of the slider: a round number of views at which the lower cap is reached, or a hundred thousand. */
export function exampleRange(terms: ExampleTerms): number {
  const { rate, fixed, minViews, excessOnly } = terms;
  const cap = capOf(terms);
  if (cap === null) return Math.max(100_000, minViews * 10);
  const needed = Math.ceil((Math.max(0, cap.most - fixed) * 1000) / rate) + (excessOnly ? minViews : 0);
  for (let step = 1000; ; step *= 10) {
    for (const times of [1, 2, 5]) if (step * times >= needed) return step * times;
  }
}

/**
 * How an amount the database gave came about, when this simple arithmetic gives exactly that
 * amount; null whenever it does not (a cap, the end of a budget, a reversal, a difference from
 * an earlier reading). An explanation is only ever written beside a figure it reproduces.
 */
export function explained(amount: Halalas, views: number, terms: ExampleTerms | null): Example | null {
  if (terms === null || amount <= 0) return null;
  const example = exampleOf(views, terms);
  return example.capped === null && !example.belowMinimum && example.total === amount ? example : null;
}

/** The sum behind one reward of the log. */
export interface RewardSum {
  example: Example;
  terms: ExampleTerms;
  /** Whether it counts only the views added since an earlier reading. */
  increase: boolean;
}

/**
 * The same for one reward of the log. A later reading of a clip earns only what it adds, and
 * the fixed part is a reward of its own or not: each way is tried, and one is written only
 * when it gives the amount exactly. `earlier` is the last reading of the clip before this one.
 */
export function sumOf(amount: Halalas, views: number, earlier: number | null, terms: ExampleTerms | null): RewardSum | null {
  if (terms === null) return null;
  const plain = { ...terms, fixed: 0 };
  for (const each of [terms, plain]) {
    const example = explained(amount, views, each);
    if (example) return { example, terms: each, increase: false };
  }
  if (earlier === null || earlier >= views || earlier < terms.minViews) return null;
  // Above the minimum both ways of counting add the same views.
  const added = explained(amount, views - earlier, { ...plain, minViews: 0, excessOnly: false });
  return added ? { example: added, terms: plain, increase: true } : null;
}
