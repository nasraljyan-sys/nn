import type { AgencyOffer } from '@/lib/campaigns/offers';
import type { CampaignStatus } from '@/lib/campaigns/types';

/** The cards of the campaign's page, in their order. Each name is the card's `id` in the address. */
export const sectionNames = ['pause-request', 'request', 'terms', 'instructions', 'approval', 'funding', 'lifecycle', 'content', 'participants', 'activity'] as const;
export type SectionName = (typeof sectionNames)[number];

const lifecycleOffers: readonly AgencyOffer[] = ['activate', 'pause', 'resume', 'complete', 'cancel'];

/**
 * Which cards the page shows. A card stands while it has something to do or to read: a
 * cancelled campaign keeps the ones it had reached, and no card that would only say that
 * something never happened.
 */
export function sectionsOf({
  status,
  offers,
  has,
}: {
  status: CampaignStatus;
  offers: readonly AgencyOffer[];
  /** What the campaign got to before it was cancelled. `run`: it was activated once. */
  has: { terms: boolean; instructions: boolean; funding: boolean; run: boolean };
}): SectionName[] {
  const cancelled = status === 'cancelled';
  const early = status === 'draft' || status === 'in_review';
  const shown: Record<SectionName, boolean> = {
    'pause-request': offers.includes('answer_pause_request'),
    request: true,
    terms: cancelled ? has.terms : status !== 'draft',
    instructions: cancelled ? has.instructions : status !== 'draft',
    approval: offers.includes('approve'),
    funding: cancelled ? has.funding : !early,
    lifecycle: offers.some((offer) => lifecycleOffers.includes(offer)),
    content: true,
    participants: has.run,
    activity: true,
  };
  return sectionNames.filter((name) => shown[name]);
}
