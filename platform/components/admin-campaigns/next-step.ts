import type { ActivationBlocker, AgencyOffer } from '@/lib/campaigns/offers';
import type { CampaignRow } from '@/lib/campaigns/types';

/** The sentences of `adminCampaigns.page.next`. */
export type NextStep =
  | CampaignRow['status']
  | 'approved_finance'
  | 'approved_funded'
  | 'approved_ready'
  | 'approved_early'
  | 'approved_ended'
  | 'active_pause_requested'
  | 'active_closed'
  | 'completed_finance'
  | 'cancelled_unsettled'
  | 'cancelled_unsettled_finance';

/**
 * What the agency does next, for the stage of the campaign's page. The step is the
 * campaign's; who is reading only decides whether it is worded as theirs ("record the
 * payment") or as somebody else's ("next, for finance"), which is read off what they are offered.
 */
export function nextStepOf({
  campaign,
  offers,
  funded,
  blockers,
}: {
  campaign: Pick<CampaignRow, 'status' | 'settled_at' | 'pause_requested_at' | 'submissions_closed_at'>;
  offers: readonly AgencyOffer[];
  funded: boolean;
  /** `activationBlockers()` of an approved campaign. */
  blockers: readonly ActivationBlocker[];
}): NextStep {
  switch (campaign.status) {
    case 'approved':
      if (blockers.includes('ended')) return 'approved_ended';
      if (!funded) return offers.includes('record_funding') ? 'approved_finance' : 'approved';
      if (!offers.includes('activate')) return 'approved_funded';
      return blockers.length === 0 ? 'approved_ready' : 'approved_early';
    case 'active':
      if (campaign.pause_requested_at !== null) return 'active_pause_requested';
      return campaign.submissions_closed_at !== null ? 'active_closed' : 'active';
    case 'completed':
      return offers.includes('settle') ? 'completed_finance' : 'completed';
    case 'cancelled':
      // Cancelled before it ran, everything was returned on the spot and nothing is left to settle.
      if (campaign.settled_at !== null || !funded) return 'cancelled';
      return offers.includes('settle') ? 'cancelled_unsettled_finance' : 'cancelled_unsettled';
    default:
      return campaign.status;
  }
}
