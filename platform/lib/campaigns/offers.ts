import type { AgencyRole, BrandMembership } from '@/lib/auth/context';
import { agencyHas, brandCan } from '@/lib/auth/permissions';
import type { MissingWord } from '@/lib/errors';
import type {
  CampaignRow,
  CampaignStatus,
  ClipperCampaign,
  ClipperStatus,
  ContentItem,
  Funding,
  FundingState,
  TermsVersion,
} from './types';

/**
 * What each person is offered on a campaign, in each of its states. Pages ask these
 * functions and never work the rules out again; the database decides in the end, whatever
 * a page shows (its commands refuse with INVALID_STATE, FORBIDDEN or NOT_FOUND).
 *
 * The screens offer a little less than the database allows: a participant is removed, and
 * a clipper leaves, only while the campaign is active or paused; content is shown or hidden
 * only while the campaign still takes content; a clipper whose account is on hold is
 * offered nothing.
 *
 * Pure: no server import.
 */

const contentStates: readonly CampaignStatus[] = ['draft', 'in_review', 'approved', 'active', 'paused'];

/** Files and links can be added until the campaign is over. */
export function takesContent(status: CampaignStatus): boolean {
  return contentStates.includes(status);
}

// ── The agency ───────────────────────────────────────────────────────────────

export const agencyOfferNames = [
  'edit_draft',
  'submit',
  'return',
  'set_terms',
  'publish_first',
  'publish_next',
  'approve',
  'record_funding',
  'confirm_funding',
  'activate',
  'pause',
  'resume',
  'answer_pause_request',
  'complete',
  'cancel',
  'settle',
  'add_content',
  'remove_content',
  'toggle_content',
  'set_cover',
  'remove_cover',
  'remove_participant',
] as const;
export type AgencyOffer = (typeof agencyOfferNames)[number];

/**
 * The agency's side. A campaign manager runs the campaign, finance records and confirms
 * the money and settles, and the owner may do both — and alone may cancel a campaign that
 * is running. `funded` is `campaignFunding(id)?.funded`.
 */
export function agencyOffers({
  campaign,
  roles,
  funded,
}: {
  campaign: Pick<CampaignRow, 'status' | 'settled_at' | 'pause_requested_at' | 'cover_file_id'>;
  roles: readonly AgencyRole[];
  funded: boolean;
}): AgencyOffer[] {
  const person = { agency_roles: roles };
  const manager = agencyHas(person, ['campaign_manager']);
  const finance = agencyHas(person, ['finance']);
  const owner = roles.includes('agency_owner');
  const offers = new Set<AgencyOffer>();
  const add = (...names: AgencyOffer[]) => names.forEach((name) => offers.add(name));

  if (manager && takesContent(campaign.status)) add('add_content', 'remove_content', 'toggle_content', 'set_cover');
  // A permission can be taken back at any time, and the cover goes with it.
  if (manager && campaign.cover_file_id !== null) add('remove_cover');

  switch (campaign.status) {
    case 'draft':
      if (manager) add('edit_draft', 'submit', 'cancel');
      break;
    case 'in_review':
      if (manager) add('return', 'set_terms', 'publish_first', 'approve', 'cancel');
      break;
    case 'approved':
      if (manager) add('publish_next', 'activate', 'cancel');
      // A campaign is funded once: after that there is nothing to record or confirm.
      if (finance && !funded) add('record_funding', 'confirm_funding');
      break;
    case 'active':
      if (manager) add('pause', 'complete', 'publish_next', 'remove_participant');
      if (manager && campaign.pause_requested_at !== null) add('answer_pause_request');
      if (owner) add('cancel');
      break;
    case 'paused':
      if (manager) add('resume', 'complete', 'publish_next', 'remove_participant');
      if (owner) add('cancel');
      break;
    case 'completed':
      if (finance) add('settle');
      break;
    case 'cancelled':
      // Only a campaign cancelled while it was running still holds money to settle: one
      // cancelled earlier was refunded on the spot and is no longer funded.
      if (finance && campaign.settled_at === null && funded) add('settle');
      break;
    case 'settled':
      break;
  }
  return agencyOfferNames.filter((name) => offers.has(name));
}

// ── The client ───────────────────────────────────────────────────────────────

export const brandOfferNames = ['edit_draft', 'submit', 'add_content', 'remove_content', 'cancel', 'request_pause', 'see_funding'] as const;
export type BrandOffer = (typeof brandOfferNames)[number];

/**
 * The client's side. Acting on a campaign needs the right to request campaigns (the
 * client's owner always has it); the funding block needs the right to see billing. A client
 * may cancel until the campaign starts running (BR-2.9), removes content only from a draft,
 * and asks for a pause of a running campaign once at a time.
 */
export function brandOffers({
  campaign,
  brand,
}: {
  campaign: Pick<CampaignRow, 'status' | 'pause_requested_at'>;
  brand: Pick<BrandMembership, 'roles' | 'permissions'>;
}): BrandOffer[] {
  const acts = brandCan(brand, 'request_campaign');
  const billing = brandCan(brand, 'view_billing');
  const offers = new Set<BrandOffer>();
  const add = (...names: BrandOffer[]) => names.forEach((name) => offers.add(name));

  if (acts && takesContent(campaign.status)) add('add_content');
  // From approval on there is an amount due; after a cancellation, what was paid is refundable.
  if (billing && campaign.status !== 'draft' && campaign.status !== 'in_review') add('see_funding');

  if (acts) {
    switch (campaign.status) {
      case 'draft':
        add('edit_draft', 'submit', 'remove_content', 'cancel');
        break;
      case 'in_review':
      case 'approved':
        add('cancel');
        break;
      case 'active':
        if (campaign.pause_requested_at === null) add('request_pause');
        break;
      default:
        break;
    }
  }
  return brandOfferNames.filter((name) => offers.has(name));
}

// ── The clipper ──────────────────────────────────────────────────────────────

export const clipperViews = ['open', 'closed', 'joined', 'terms_changed', 'left', 'removed', 'ended', 'suspended'] as const;
export type ClipperView = (typeof clipperViews)[number];

export const clipperOfferNames = ['join', 'accept_new_version', 'leave', 'download'] as const;
export type ClipperOffer = (typeof clipperOfferNames)[number];

type ClipperRowState = Pick<ClipperCampaign, 'status' | 'submissions_closed_at' | 'ends_at'>;

const endPassed = (row: Pick<ClipperCampaign, 'ends_at'>, now: Date): boolean =>
  row.ends_at !== null && new Date(row.ends_at).getTime() <= now.getTime();

/**
 * How one campaign stands for one clipper. The order matters: an account on hold hides
 * everything else, a removal outlives the campaign's end, and "the instructions changed"
 * is only said to someone who is still in. A paused campaign is not a view of its own: the
 * page shows `row.status` beside this.
 */
export function clipperViewOf({
  row,
  standing,
  now,
}: {
  row: Pick<ClipperCampaign, 'status' | 'participation' | 'accepted_terms_version' | 'current_terms_version' | 'submissions_closed_at' | 'ends_at'>;
  standing: ClipperStatus;
  now: Date;
}): ClipperView {
  if (standing !== 'approved') return 'suspended';
  if (row.participation === 'removed') return 'removed';
  if (row.status === 'completed' || row.status === 'settled') return 'ended';
  if (row.participation === 'joined') {
    const behind = row.current_terms_version !== null && (row.accepted_terms_version ?? 0) < row.current_terms_version;
    return behind ? 'terms_changed' : 'joined';
  }
  if (row.participation === 'left') return 'left';
  return row.submissions_closed_at !== null || endPassed(row, now) ? 'closed' : 'open';
}

/**
 * What the clipper may do in a view. Joining — for the first time or again after leaving —
 * needs an active campaign that still takes clippers; accepting a new version needs a
 * campaign whose end day has not passed (the database refuses both otherwise).
 */
export function clipperOffers(view: ClipperView, row: ClipperRowState, now: Date = new Date()): ClipperOffer[] {
  const takesClippers = row.status === 'active' && row.submissions_closed_at === null && !endPassed(row, now);
  switch (view) {
    case 'open':
      return takesClippers ? ['join'] : [];
    case 'left':
      return takesClippers ? ['join'] : [];
    case 'joined':
      return ['leave', 'download'];
    case 'terms_changed':
      return endPassed(row, now) ? ['leave', 'download'] : ['accept_new_version', 'leave', 'download'];
    case 'closed':
    case 'removed':
    case 'ended':
    case 'suspended':
      return [];
  }
}

// ── What is still missing ────────────────────────────────────────────────────

/** What the database would list when a draft is sent for review, in its order. */
export function missingForSubmit(
  campaign: Pick<CampaignRow, 'objective' | 'requested_budget'>,
  content: readonly Pick<ContentItem, 'kind'>[],
): MissingWord[] {
  const missing: MissingWord[] = [];
  if (campaign.objective === null) missing.push('objective');
  if (campaign.requested_budget === null) missing.push('requested_budget');
  if (!content.some((item) => item.kind === 'raw')) missing.push('raw_content');
  return missing;
}

/** What the database would list when a campaign in review is approved, in its order. */
export function missingForApproval(
  campaign: Pick<CampaignRow, 'pricing_model' | 'rewards_budget' | 'fee_amount' | 'starts_at' | 'ends_at' | 'current_terms_version'>,
  versions: readonly Pick<TermsVersion, 'version'>[],
): MissingWord[] {
  const missing: MissingWord[] = [];
  if (
    campaign.pricing_model === null ||
    campaign.rewards_budget === null ||
    campaign.fee_amount === null ||
    campaign.starts_at === null ||
    campaign.ends_at === null
  ) {
    missing.push('commercial_terms');
  }
  // The database asks the campaign's own counter; the list is what the page shows.
  if (campaign.current_terms_version === null || versions.length === 0) missing.push('instructions');
  return missing;
}

export const activationBlockerNames = ['not_funded', 'not_started', 'ended'] as const;
export type ActivationBlocker = (typeof activationBlockerNames)[number];

/**
 * Why an approved campaign cannot be activated yet, in the order the database checks:
 * funding confirmed and the whole rewards budget in the campaign's account, a start day
 * that has arrived, an end day that has not passed.
 */
export function activationBlockers(
  campaign: Pick<CampaignRow, 'rewards_budget' | 'starts_at' | 'ends_at'>,
  funding: Pick<Funding, 'funded' | 'budget_balance'> | null,
  now: Date,
): ActivationBlocker[] {
  const blockers: ActivationBlocker[] = [];
  if (!funding?.funded || funding.budget_balance < (campaign.rewards_budget ?? 0)) blockers.push('not_funded');
  if (campaign.starts_at === null || new Date(campaign.starts_at).getTime() > now.getTime()) blockers.push('not_started');
  if (campaign.ends_at !== null && new Date(campaign.ends_at).getTime() <= now.getTime()) blockers.push('ended');
  return blockers;
}

/**
 * Where the money for a campaign stands, in one word. `ready` asks the very question the
 * database asks at confirmation: does the client's funding balance cover the total due?
 * That balance is the client's across all its campaigns, which is why something can be
 * `received` for this campaign and still not be enough (`partial`).
 */
export function fundingStateOf(funding: Pick<Funding, 'due' | 'funded' | 'received' | 'client_balance'> | null): FundingState {
  if (!funding?.due) return 'none';
  if (funding.funded) return 'funded';
  if (funding.client_balance >= funding.due.total) return 'ready';
  if (funding.received > 0) return 'partial';
  return 'awaiting';
}
