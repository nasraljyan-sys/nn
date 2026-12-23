import type { BrandOffer } from '@/lib/campaigns/offers';
import type { CampaignStatus } from '@/lib/campaigns/types';

/** The cards of the client's campaign page, in their order. Each name is the card's `id` in the address. */
export const sectionNames = ['performance', 'request', 'content', 'send', 'terms', 'instructions', 'funding', 'pause', 'cancel', 'activity'] as const;
export type SectionName = (typeof sectionNames)[number];

/**
 * Which cards the page shows. A cancelled campaign keeps the ones it had reached, and no
 * card that would only say that something never happened.
 */
export function sectionsOf({
  status,
  offers,
  has,
}: {
  status: CampaignStatus;
  offers: readonly BrandOffer[];
  /** `performance`: the campaign was activated. `funding`: the reader may see the money, and there is an amount to speak of. */
  has: { performance: boolean; terms: boolean; instructions: boolean; funding: boolean };
}): SectionName[] {
  const cancelled = status === 'cancelled';
  const shown: Record<SectionName, boolean> = {
    performance: has.performance,
    request: true,
    content: true,
    send: offers.includes('submit'),
    terms: cancelled ? has.terms : status !== 'draft',
    instructions: cancelled ? has.instructions : status !== 'draft',
    funding: offers.includes('see_funding') && has.funding,
    pause: offers.includes('request_pause'),
    cancel: offers.includes('cancel'),
    activity: true,
  };
  return sectionNames.filter((name) => shown[name]);
}
