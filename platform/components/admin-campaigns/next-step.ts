import type { ActivationBlocker, AgencyOffer } from '@/lib/campaigns/offers';
import type { CampaignRow } from '@/lib/campaigns/types';
import type { SectionName } from './sections';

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

/** The card where the reader takes that step; null when it is somebody else's to take, or there is none. */
export function whereNext({
  campaign,
  next,
  offers,
  versions,
}: {
  campaign: Pick<CampaignRow, 'pricing_model'>;
  next: NextStep;
  offers: readonly AgencyOffer[];
  /** How many versions of the instructions were published. */
  versions: number;
}): SectionName | null {
  const from: Partial<Record<NextStep, [AgencyOffer, SectionName]>> = {
    draft: ['submit', 'request'],
    in_review: ['approve', campaign.pricing_model === null ? 'terms' : versions === 0 ? 'instructions' : 'approval'],
    approved_finance: ['record_funding', 'funding'],
    approved_ready: ['activate', 'lifecycle'],
    active_pause_requested: ['answer_pause_request', 'pause-request'],
    paused: ['resume', 'lifecycle'],
    completed_finance: ['settle', 'funding'],
    cancelled_unsettled_finance: ['settle', 'funding'],
  };
  const step = from[next];
  return step && offers.includes(step[0]) ? step[1] : null;
}
