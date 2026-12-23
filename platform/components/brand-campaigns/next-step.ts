import type { BrandOffer } from '@/lib/campaigns/offers';
import type { CampaignRow } from '@/lib/campaigns/types';

/** The sentences of `brandCampaigns.page.next`. */
export type NextStep =
  | CampaignRow['status']
  | 'draft_reader'
  | 'draft_returned'
  | 'approved_funded'
  | 'approved_ended'
  | 'active_pause_requested'
  | 'active_closed'
  | 'cancelled_unsettled';

/**
 * What happens next and who does it, for the stage of the client's page. A draft is worded
 * as the reader's own work only for somebody who may send it.
 */
export function nextStepOf({
  campaign,
  offers,
  funded,
  ran,
  now,
}: {
  campaign: Pick<CampaignRow, 'status' | 'status_reason' | 'settled_at' | 'ends_at' | 'pause_requested_at' | 'submissions_closed_at'>;
  offers: readonly BrandOffer[];
  /** Known only to those who see the billing; false for everybody else. */
  funded: boolean;
  /** The campaign was activated once. */
  ran: boolean;
  now: Date;
}): NextStep {
  switch (campaign.status) {
    case 'draft':
      if (!offers.includes('submit')) return 'draft_reader';
      return campaign.status_reason?.trim() ? 'draft_returned' : 'draft';
    case 'approved':
      // Past its end day a campaign can never be activated.
      if (campaign.ends_at !== null && new Date(campaign.ends_at).getTime() <= now.getTime()) return 'approved_ended';
      return funded ? 'approved_funded' : 'approved';
    case 'active':
      if (campaign.pause_requested_at !== null) return 'active_pause_requested';
      return campaign.submissions_closed_at !== null ? 'active_closed' : 'active';
    case 'cancelled':
      // Only a campaign cancelled while it ran still waits for its settlement (BR-2.10).
      return ran && campaign.settled_at === null ? 'cancelled_unsettled' : 'cancelled';
    default:
      return campaign.status;
  }
}
