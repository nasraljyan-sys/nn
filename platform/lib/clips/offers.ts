import type { AgencyRole, BrandMembership } from '@/lib/auth/context';
import { agencyHas, brandCan } from '@/lib/auth/permissions';
import type { ClipperCampaign, ClipperStatus, Side } from '@/lib/campaigns/types';
import { isPast } from './time';
import type { AgencyClipDetail, BrandClip, ClipDetail, ClipStatus, MyAccount, OpinionDecision, ReasonCode, ReviewDecision, SubmitStanding } from './types';
import { opinionDecisions, reviewDecisions } from './vocabulary';

/**
 * What each person is offered on a clip or an account, in each of its states. Pages ask
 * these functions and never work the rules out again; the database decides in the end,
 * whatever a page shows (its commands refuse with INVALID_STATE, FORBIDDEN or NOT_FOUND).
 *
 * Pure: no server import.
 */

const awaitsDecision = (status: ClipStatus): boolean => status === 'submitted' || status === 'in_review';

// ── The clipper ──────────────────────────────────────────────────────────────

/** Whether a campaign would take a clip from this clipper now; otherwise the first reason, in the order `cmd_clip_submit` checks them. */
export function submitStandingOf(
  row: Pick<ClipperCampaign, 'status' | 'starts_at' | 'ends_at' | 'submissions_closed_at' | 'participation' | 'accepted_terms_version' | 'current_terms_version'>,
  standing: ClipperStatus,
  now: Date,
): SubmitStanding {
  if (standing !== 'approved') return 'on_hold';
  if (row.participation !== 'joined') return 'not_joined';
  if (row.status === 'paused') return 'paused';
  const running = row.status === 'active' && !(row.ends_at !== null && isPast(row.ends_at, now)) && !(row.starts_at !== null && !isPast(row.starts_at, now));
  if (!running) return 'ended';
  if (row.submissions_closed_at !== null) return 'closed';
  return row.accepted_terms_version === row.current_terms_version ? 'open' : 'terms_outdated';
}

export const clipperClipViews = ['waiting', 'in_review', 'fix', 'fix_passed', 'approved', 'rejected', 'expired', 'suspended', 'reversed'] as const;
export type ClipperClipView = (typeof clipperClipViews)[number];

/**
 * How a clip stands for the clipper who submitted it. `fix_passed` is the short time between
 * the end of the time to fix and the task that closes the clip; `expired` is a rejection
 * that task wrote, which no person decided.
 */
export function clipperClipView({ clip, rounds }: { clip: Pick<ClipDetail['clip'], 'status' | 'fix_deadline'>; rounds: ClipDetail['rounds'] }, now: Date): ClipperClipView {
  switch (clip.status) {
    case 'submitted':
      return 'waiting';
    case 'needs_changes':
      return clip.fix_deadline !== null && isPast(clip.fix_deadline, now) ? 'fix_passed' : 'fix';
    case 'rejected':
      return rounds.at(-1)?.by_system === true ? 'expired' : 'rejected';
    default:
      return clip.status;
  }
}

export type AccountOffer = 'request_check' | 'remove';

/** Asking for a check needs an accepted clipper; removing an account no clip used is allowed to one on hold too. */
export function accountOffers(account: Pick<MyAccount, 'state' | 'in_use'>, standing: ClipperStatus): AccountOffer[] {
  const offers: AccountOffer[] = [];
  if (standing === 'approved' && (account.state === 'unverified' || account.state === 'refused')) offers.push('request_check');
  if (!account.in_use) offers.push('remove');
  return offers;
}

// ── The agency ───────────────────────────────────────────────────────────────

export const agencyClipOfferNames = ['start_review', 'take', ...reviewDecisions] as const;
export type AgencyClipOffer = (typeof agencyClipOfferNames)[number];

/**
 * The reviewer's side. Starting a review only says who is on it: the three decisions are
 * offered before it, and whoever started it. A resubmitted clip is in review with nobody
 * on it, and can be taken.
 */
export function agencyClipOffers({
  status,
  startedByMe,
  startedByName,
  roles,
}: {
  status: ClipStatus;
  startedByMe: AgencyClipDetail['review_started_by_me'];
  startedByName: AgencyClipDetail['review_started_by_name'];
  roles: readonly AgencyRole[];
}): AgencyClipOffer[] {
  if (!awaitsDecision(status) || !agencyHas({ agency_roles: roles }, ['reviewer', 'campaign_manager'])) return [];
  if (status === 'submitted') return ['start_review', ...reviewDecisions];
  return !startedByMe && startedByName === null ? ['take', ...reviewDecisions] : [...reviewDecisions];
}

// ── The client ───────────────────────────────────────────────────────────────

/** The client's opinion: asked for by the campaign, given by someone who may review clips, and only until the agency decides. */
export function brandClipOffers(clip: Pick<BrandClip, 'status' | 'client_can_review'>, brand: Pick<BrandMembership, 'roles' | 'permissions'>): OpinionDecision[] {
  return clip.client_can_review && awaitsDecision(clip.status) && brandCan(brand, 'review_clips') ? [...opinionDecisions] : [];
}

// ── The reasons ──────────────────────────────────────────────────────────────

/** Written by the task that closes a clip whose time to fix ran out; nobody can choose it. */
const EXPIRY_REASON = 'R6';

/** The reasons to choose from for a decision, in their order. The client rejects for a fault of the clip, never for fraud. */
export function reasonsFor(decision: ReviewDecision, side: Exclude<Side, 'system'>, codes: readonly ReasonCode[]): ReasonCode[] {
  const fits = ({ kind }: ReasonCode): boolean => {
    if (decision === 'reject') return kind === 'reject' || (kind === 'fraud' && side === 'agency');
    return decision === 'request_changes' && side === 'agency' && kind === 'fixable';
  };
  return codes.filter((reason) => reason.active && reason.code !== EXPIRY_REASON && fits(reason)).sort((a, b) => a.sort - b.sort);
}
