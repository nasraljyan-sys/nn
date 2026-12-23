import type { CampaignStatus, ClipperStatus, ClipperTerms, Platform, Side } from '@/lib/campaigns/types';
import type { Database } from '@/lib/supabase/database.types';
import type { accountStates, brandShows, clipShows, clipStatuses, linkProblems, opinionDecisions, reviewDecisions } from './vocabulary';

/**
 * The shapes the clip screens work with: what the loaders of lib/clips answer and what the
 * components take. Types only — no server import — so client components may use them.
 *
 * The rows of the readers are taken from the generated database types, so a column a reader
 * gains or loses shows up here. The generator calls every column non-null; `Reader` names
 * the ones that may be null. Nothing here holds a view count or an amount.
 */

type Functions = Database['public']['Functions'];
type Tables = Database['public']['Tables'];

export type ClipStatus = (typeof clipStatuses)[number];
export type AccountState = (typeof accountStates)[number];
export type ReviewDecision = (typeof reviewDecisions)[number];
export type OpinionDecision = (typeof opinionDecisions)[number];
export type ClipShow = (typeof clipShows)[number];
export type BrandShow = (typeof brandShows)[number];
export type LinkProblem = (typeof linkProblems)[number];

type RowOf<N extends keyof Functions> = Functions[N]['Returns'] extends (infer R)[] ? R : never;
/** A reader's row, with the columns that may be null, and those whose words are narrower than their type. */
type Reader<N extends keyof Functions, MayBeNull extends keyof RowOf<N>, Narrowed = unknown> = Omit<RowOf<N>, MayBeNull | keyof Narrowed> & {
  [K in Exclude<MayBeNull, keyof Narrowed>]: RowOf<N>[K] | null;
} & Narrowed;

/** One line of the agency's queue — the columns of `clip_review_queue()`. */
export type QueueItem = Reader<
  'clip_review_queue',
  'campaign_title_en' | 'review_started_at' | 'review_started_by_name' | 'fix_deadline' | 'decided_at' | 'reason_code',
  { opinion: OpinionDecision | null }
>;

/** One of the clipper's own clips — the columns of `clipper_clips()`. */
export type MyClip = Reader<'clipper_clips', 'campaign_title_en' | 'fix_deadline' | 'decided_at' | 'reason_code'>;

/** A clip as the client reads it — the columns of `brand_clips()`: the handle is all there is of the clipper. */
export type BrandClip = Reader<'brand_clips', 'campaign_title_en' | 'decided_at' | 'reason_code', { opinion: OpinionDecision | null }>;

/** An account waiting for the agency's check — the columns of `social_accounts_queue()`. */
export type QueuedAccount = Reader<'social_accounts_queue', 'verification_code'>;

/** One of the clipper's own accounts — the columns of `my_social_accounts()`. */
export type MyAccount = Reader<
  'my_social_accounts',
  'verification_code' | 'check_note' | 'check_requested_at' | 'checked_at' | 'verified_at',
  { state: AccountState }
>;

/** How many clips stand where — the answer of `clip_counts()`. Clips on hold or reversed are in `total` only. */
export interface ClipCounts {
  total: number;
  waiting: number;
  needs_changes: number;
  approved: number;
  rejected: number;
  /** Always 0 except for the client. */
  awaiting_opinion: number;
}

/** A reason a clip may be sent back or rejected for. */
export type ReasonCode = Tables['rejection_reasons']['Row'];

/** One decision or opinion in a clip's history. */
export interface Round {
  at: string;
  side: Side;
  decision: ReviewDecision;
  reason_code: string | null;
  reason_label_ar: string | null;
  reason_label_en: string | null;
  note: string | null;
  /** Always null for the clipper: nobody tells them who decided. */
  by_name: string | null;
  /** The rejection written when the time to fix ran out. */
  by_system: boolean;
}

/** What both sides read of one clip — the common part of `clip_detail()`. */
interface ClipDetailBase {
  clip: {
    id: string;
    status: ClipStatus;
    platform: Platform;
    url: string;
    submitted_at: string;
    resubmitted_at: string | null;
    resubmission_count: number;
    fix_deadline: string | null;
    decided_at: string | null;
    terms_version: number;
    is_demo: boolean;
  };
  campaign: { id: string; title_ar: string; title_en: string | null; status: CampaignStatus; platforms: Platform[] };
  account: { id: string; platform: Platform; handle: string; profile_url: string };
  /** The version the clip was submitted under, not the current one. */
  instructions: ClipperTerms;
  resubmit_note: string | null;
  /** Oldest first. */
  rounds: Round[];
}

export interface AgencyClipDetail extends ClipDetailBase {
  audience: 'agency';
  campaign: ClipDetailBase['campaign'] & { code: string; client_can_review: boolean };
  account: ClipDetailBase['account'] & { verified_at: string | null };
  clipper: { id: string; display_name: string; status: ClipperStatus };
  /** Whether the pasted link carried the account's handle: a hint, never a proof. */
  link_named_account: boolean;
  review_started_at: string | null;
  review_started_by_name: string | null;
  review_started_by_me: boolean;
  /** The client's latest opinion since the clip was last submitted. */
  opinion: OpinionDecision | null;
}

export interface ClipperClipDetail extends ClipDetailBase {
  audience: 'clipper';
  fix_window_hours: number;
  can_resubmit: boolean;
}

export type ClipDetail = AgencyClipDetail | ClipperClipDetail;

/** What `cmd_clip_submit` answers. `url` is the address that was stored, not the one pasted. */
export interface Submitted {
  clip_id: string;
  platform: Platform;
  url: string;
}

/** Whether a campaign would take a clip from this person now, and if not, why. */
export type SubmitStanding = 'open' | 'paused' | 'ended' | 'closed' | 'terms_outdated' | 'not_joined' | 'on_hold';

/** A campaign in the submit form. */
export interface SubmitCampaign {
  id: string;
  title_ar: string;
  title_en: string | null;
  platforms: Platform[];
  standing: SubmitStanding;
}

/** What the text of an address says (link.ts). `handle` is lower-cased, and null when the address names nobody. */
export type LinkReading = { ok: true; platform: Platform; videoId: string; handle: string | null } | { ok: false; problem: LinkProblem };
