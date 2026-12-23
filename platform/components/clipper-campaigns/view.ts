import type { ClipperOffer, ClipperView } from '@/lib/campaigns/offers';
import type { ClipperCampaign, ClipperStatus } from '@/lib/campaigns/types';

/**
 * What the clipper's pages say about a campaign and about the clipper, worked out from
 * `clipperViewOf()` and `clipperOffers()`. What may be done is decided there, never here.
 */

export type StandingKind = 'missing' | 'pending' | 'rejected' | 'suspended' | 'banned';

/** Why somebody who is not an approved clipper is shown no open campaigns. */
export function standingKindOf(standing: Exclude<ClipperStatus, 'approved'>, application: 'pending' | 'approved' | 'rejected' | null): StandingKind {
  if (standing !== 'applied') return standing;
  return application === 'pending' || application === 'rejected' ? application : 'missing';
}

type Prices = Pick<ClipperCampaign, 'pricing_model' | 'rate_per_1000' | 'fixed_reward'>;
export interface Reward {
  kind: 'rate_per_1000' | 'fixed_reward';
  halalas: number | null;
}

/** What a clip earns: only the prices the campaign's pricing model uses. */
export function rewardsOf({ pricing_model: model, rate_per_1000, fixed_reward }: Prices): Reward[] {
  const rewards: Reward[] = [];
  if (model === 'cpm' || model === 'hybrid') rewards.push({ kind: 'rate_per_1000', halalas: rate_per_1000 });
  if (model === 'fixed' || model === 'hybrid') rewards.push({ kind: 'fixed_reward', halalas: fixed_reward });
  return rewards;
}

/** What is left of the budget means something only while the campaign can still spend it. */
export const showsBudget = ({ status }: Pick<ClipperCampaign, 'status'>): boolean => status === 'active' || status === 'paused';

export const endPassed = ({ ends_at: ends }: Pick<ClipperCampaign, 'ends_at'>, now: Date): boolean => ends !== null && new Date(ends).getTime() <= now.getTime();

/** An open door that is shut: the campaign runs, and this clipper is not in it and cannot join. */
export function closedToNewcomer(view: ClipperView, offers: readonly ClipperOffer[], status: ClipperCampaign['status']): boolean {
  return view === 'closed' || (view === 'left' && status === 'active' && !offers.includes('join'));
}

export type NoticeLine = 'paused' | 'submissions_closed' | 'end_passed' | 'accept' | 'accept_late' | 'rejoin' | 'rejoin_paused' | 'rejoin_closed';

/** What the notice adds to the sentence of its view, in the order it is said. */
export function noticeLinesOf(view: ClipperView, offers: readonly ClipperOffer[], row: Pick<ClipperCampaign, 'status' | 'submissions_closed_at' | 'ends_at'>, now: Date): NoticeLine[] {
  if (view === 'left') return [offers.includes('join') ? 'rejoin' : row.status === 'paused' ? 'rejoin_paused' : 'rejoin_closed'];
  if (view !== 'joined' && view !== 'terms_changed') return [];
  const lines: NoticeLine[] = [];
  const late = endPassed(row, now);
  if (view === 'terms_changed') lines.push(offers.includes('accept_new_version') ? 'accept' : 'accept_late');
  if (row.status === 'paused') lines.push('paused');
  if (row.submissions_closed_at !== null) lines.push('submissions_closed');
  if (late && view === 'joined') lines.push('end_passed');
  return lines;
}
