import type { Database } from '@/lib/supabase/database.types';
import type {
  acceptedTypes,
  activityKeys,
  applicationStatuses,
  assetKinds,
  campaignStatuses,
  clientStatuses,
  clipperStatuses,
  completionReasons,
  feeTypes,
  fundingMethods,
  fundingStates,
  participantStatuses,
  platforms,
  pricingModels,
  recordStatuses,
  sides,
  timelineKinds,
  vatBases,
} from './vocabulary';

/**
 * The shapes the campaign screens work with: what the loaders of lib/campaigns answer and
 * what the components take. Types only — no server import — so client components may use them.
 *
 * Where a shape is a row of a table or a view it is taken from the generated database types,
 * so a column the database gains or loses shows up here. The generated types call every
 * column of a reader function non-null; the shapes below say what really comes back.
 */

type Tables = Database['public']['Tables'];
type Views = Database['public']['Views'];

export type CampaignStatus = (typeof campaignStatuses)[number];
export type Platform = (typeof platforms)[number];
export type PricingModel = (typeof pricingModels)[number];
export type FeeType = (typeof feeTypes)[number];
export type AssetKind = (typeof assetKinds)[number];
export type ParticipantStatus = (typeof participantStatuses)[number];
export type ClipperStatus = (typeof clipperStatuses)[number];
export type ClientStatus = (typeof clientStatuses)[number];
export type ApplicationStatus = (typeof applicationStatuses)[number];
export type CompletionReason = (typeof completionReasons)[number];
export type FundingState = (typeof fundingStates)[number];
export type RecordStatus = (typeof recordStatuses)[number];
export type FundingMethod = (typeof fundingMethods)[number];
export type VatBase = (typeof vatBases)[number];
export type Side = (typeof sides)[number];
export type TimelineKind = (typeof timelineKinds)[number];
export type ActivityKey = (typeof activityKeys)[number];
export type AcceptedType = (typeof acceptedTypes)[number];

/** How the agency's fee is worked out (BR-6.22). Amounts are halalas; `percent` is 0 to 100. */
export type FeeModel =
  | { type: 'percent'; percent: number }
  | { type: 'fixed'; amount: number }
  | { type: 'percent_min'; percent: number; minimum: number };

/** What a version of the instructions asks of every clip, beside its text. */
export interface Requirements {
  hashtags: string[];
  disclosure: boolean;
}

/**
 * A campaign as the agency and the client's people read it: every column of `campaigns`.
 * Three columns are narrowed when the row is read (narrow.ts): the fee model to its three
 * shapes, the audience rule to its text (a JSON string in a `jsonb` column; anything that
 * is not a string reads as null), and the completion reason to its three words.
 */
export type CampaignRow = Omit<Tables['campaigns']['Row'], 'fee_model' | 'audience_rule' | 'completion_reason'> & {
  fee_model: FeeModel | null;
  audience_rule: string | null;
  completion_reason: CompletionReason | null;
};

/** One line of a list of campaigns, with the client's names. */
export type CampaignListItem = Pick<
  Tables['campaigns']['Row'],
  | 'id'
  | 'code'
  | 'title_ar'
  | 'title_en'
  | 'status'
  | 'platforms'
  | 'requested_budget'
  | 'rewards_budget'
  | 'starts_at'
  | 'ends_at'
  | 'created_at'
  | 'updated_at'
  | 'pause_requested_at'
  | 'is_demo'
  | 'org_id'
> & {
  client_name_ar: string;
  client_name_en: string | null;
};

/** The two figures of `campaign_stats` this module maintains. The others (views, clips, spent, reserved) are not shown yet. */
export type CampaignStats = Pick<Tables['campaign_stats']['Row'], 'clippers_count' | 'remaining'>;

/** One item of a campaign's content, a stored file or a link — the eleven columns of `campaign_content()`. */
export interface ContentItem {
  id: string;
  kind: AssetKind;
  title: string | null;
  /** Set for a link, null for a file. */
  url: string | null;
  /** Set for a stored file, null for a link. Opened only through /api/files/<id>. */
  file_id: string | null;
  mime: string | null;
  size_bytes: number | null;
  visible_to_clippers: boolean;
  created_at: string;
  /** Null when the person's account no longer exists. */
  added_by_name: string | null;
  added_by_side: Exclude<Side, 'system'> | null;
}

/** One version of the instructions clippers accept. */
export interface TermsVersion {
  version: number;
  body_ar: string;
  body_en: string | null;
  requirements: Requirements;
  change_note: string | null;
  published_at: string;
}

/**
 * One step of a campaign's history — the thirteen columns of `campaign_timeline()`. Which
 * of them a step fills depends on its kind; `amount` is null for a reader who may not see
 * the funding, and the `subject` of a removal is null for the client.
 */
export interface TimelineEntry {
  at: string;
  kind: TimelineKind;
  from_status: CampaignStatus | null;
  to_status: CampaignStatus | null;
  reason: string | null;
  actor_name: string | null;
  actor_side: Side | null;
  on_behalf: boolean | null;
  subject: string | null;
  content_kind: AssetKind | null;
  terms_version: number | null;
  amount: number | null;
  simulated: boolean | null;
}

/** What the client owes for a campaign, line by line, in halalas. */
export interface FundingDue {
  rewards: number;
  fee: number;
  vat: number;
  total: number;
  vat_base: VatBase;
  /** Percent, as the setting holds it. */
  vat_rate: number;
}

/**
 * Where a campaign's funding stands — the answer of `campaign_funding()`. `client_balance`
 * and `refundable` are balances of the client across all its campaigns, not of this one.
 */
export interface Funding {
  /** Null until the commercial terms are set. */
  due: FundingDue | null;
  funded: boolean;
  received: number;
  client_balance: number;
  budget_balance: number;
  refundable: number;
  simulated: boolean;
}

/** One payment recorded for a campaign. Never the provider's reference, the key or who recorded it. */
export type FundingRecord = Pick<
  Tables['funding_records']['Row'],
  'id' | 'amount' | 'method' | 'status' | 'is_simulated' | 'created_at' | 'confirmed_at'
>;

/** A clipper in a campaign, for the agency — the six columns of `campaign_participants_list()`. */
export interface Participant {
  clipper_id: string;
  display_name: string;
  status: ParticipantStatus;
  accepted_terms_version: number;
  joined_at: string;
  clipper_status: ClipperStatus;
}

/** What an upload must respect — the answer of `upload_rules()`. A megabyte is 1024 × 1024 bytes. */
export interface UploadRules {
  types: string[];
  limits_mb: { video: number; image: number; document: number };
  max_items: number;
}

/** The agency's current defaults for three terms, shown as hints beside their fields. */
export interface TermsDefaults {
  close_submissions_pct: number;
  earning_window_days: number;
  hold_days: number;
}

/** A client organisation, for the agency. */
export type ClientRow = Pick<
  Tables['organizations']['Row'],
  'id' | 'name_ar' | 'name_en' | 'commercial_reg' | 'vat_number' | 'billing_email' | 'status' | 'is_demo' | 'created_at'
>;

/** A clipper, for the agency. */
export type ClipperRow = Pick<
  Tables['clipper_profiles']['Row'],
  'user_id' | 'display_name' | 'status' | 'country' | 'city' | 'suspension_reason' | 'approved_at' | 'created_at'
>;

/** What an applicant told us beyond the profile fields. */
export interface ApplicationAnswers {
  accounts: { platform: Platform; handle: string }[];
}

/** A clipper's application, for whoever decides it — the fourteen columns of `clipper_applications_list()`. */
export interface Application {
  id: string;
  user_id: string;
  display_name: string;
  full_name: string;
  email: string;
  country: string | null;
  city: string | null;
  bio: string | null;
  answers: ApplicationAnswers;
  sample_links: string[];
  status: ApplicationStatus;
  decision_note: string | null;
  created_at: string;
  decided_at: string | null;
}

/**
 * A campaign as a clipper reads it — the columns of the view `clipper_campaigns`, which
 * leaves out every budget amount, the fee and the client's request (S3).
 */
export type ClipperCampaign = Omit<Views['clipper_campaigns']['Row'], 'audience_rule'> & {
  audience_rule: string | null;
};

/** One version of the instructions, as a clipper reads it. */
export interface ClipperTerms {
  campaign_id: string;
  version: number;
  body_ar: string;
  body_en: string | null;
  requirements: Requirements;
  change_note: string | null;
  published_at: string;
}

/** A content item a joined clipper may download. */
export interface ClipperContentItem {
  id: string;
  kind: AssetKind;
  title: string | null;
  url: string | null;
  file_id: string | null;
  mime: string | null;
  size_bytes: number | null;
}

/** One page of a list. Loaders ask for one row more than a page holds to know `hasNext`. */
export interface Page<T> {
  rows: T[];
  page: number;
  hasPrevious: boolean;
  hasNext: boolean;
}
