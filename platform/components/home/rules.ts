/**
 * The approved money rules (docs/specs/BUSINESS-RULES.md, BR-5), for the examples on the
 * homepage only: nothing here is stored or paid. Whole halalas throughout.
 */
export { formatAmount, formatCount, parseAmountToHalalas } from '@/lib/money';

export interface Terms {
  model: 'cpm' | 'hybrid';
  /** Halalas per 1,000 approved views. */
  rate: number;
  /** Hybrid only: fixed halalas per accepted clip. */
  fixed: number;
  /** Below this many approved views the per-view part is zero. 0 means no minimum. */
  minViews: number;
  /** Most one clip can earn, in halalas. 0 means no cap. */
  clipCap: number;
}
export interface RewardParts {
  perView: number;
  fixed: number;
  total: number;
  belowMin: boolean;
  capped: boolean;
}

/** BR-5.2 and BR-5.3: the per-view part rounded down, plus the fixed part, held at the clip cap. */
export function rewardFor(views: number, terms: Terms): RewardParts {
  const belowMin = views < terms.minViews;
  const perView = belowMin ? 0 : Math.floor((views * terms.rate) / 1000);
  const fixed = terms.model === 'hybrid' ? terms.fixed : 0;
  const sum = perView + fixed;
  const capped = terms.clipCap > 0 && sum > terms.clipCap;
  return { perView, fixed, total: capped ? terms.clipCap : sum, belowMin, capped };
}
/** How many paid views a rewards budget covers at a rate (fees and tax excluded). */
export function viewsCovered(budget: number, rate: number): number {
  return rate > 0 ? Math.floor((budget * 1000) / rate) : 0;
}
/** BR-5.8: the actual cost of 1,000 approved views, in halalas. */
export function actualCpm(spent: number, views: number): number {
  return views > 0 ? Math.round((spent * 1000) / views) : 0;
}
