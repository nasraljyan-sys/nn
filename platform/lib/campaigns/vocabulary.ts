import type { Database } from '@/lib/supabase/database.types';

/**
 * The fixed words of the campaign screens, as lists: the values the database stores and the
 * few the application derives. Every value has a text in both languages under the same key
 * in the `campaigns` section (tests/unit/campaign-texts.test.ts), a tone where a chip shows
 * it (tones.ts), and the forms accept exactly these (lib/validation/campaigns.ts).
 *
 * Pure, and imports nothing at run time: client components may use it.
 */

type Enums = Database['public']['Enums'];

/**
 * A list holding every value of a database enum, in the order written here. A value the
 * database has and the list lacks, or the other way round, is a compile error — so a new
 * state cannot arrive without its text and its tone.
 */
const every =
  <T extends string>() =>
  <const L extends readonly T[]>(list: L & ([T] extends [L[number]] ? unknown : never)): L =>
    list;

/** `campaigns.status` — in the order a campaign lives through them. */
export const campaignStatuses = every<Enums['campaign_status']>()([
  'draft',
  'in_review',
  'approved',
  'active',
  'paused',
  'completed',
  'cancelled',
  'settled',
]);

/** The same five as `platforms` in lib/validation/site.ts; their names are in the `platforms` section. */
export const platforms = every<Enums['platform_t']>()(['tiktok', 'instagram', 'youtube', 'snapchat', 'x']);

/** `campaigns.pricing` */
export const pricingModels = every<Enums['pricing_t']>()(['cpm', 'fixed', 'hybrid']);

/** `campaigns.fee` — the `type` of the fee model, a JSON object the database checks itself. */
export const feeTypes = ['percent', 'fixed', 'percent_min'] as const;

/** `campaigns.kind` */
export const assetKinds = every<Enums['asset_kind']>()(['raw', 'brief', 'brand', 'other']);

/** `campaigns.min_views_mode` — how views below the minimum count (BR-5.3). */
export const viewsModes = ['threshold', 'excess'] as const;

/** `campaigns.participant` */
export const participantStatuses = every<Enums['participant_status']>()(['joined', 'left', 'removed']);

/** `campaigns.clipperStatus` */
export const clipperStatuses = every<Enums['clipper_status']>()(['applied', 'approved', 'suspended', 'banned']);

/** `campaigns.clientStatus` */
export const clientStatuses = every<Enums['org_status']>()(['active', 'suspended']);

/** The decision on a clipper's application; its words are `status.pending`, `status.approved` and `status.rejected`. */
export const applicationStatuses = every<Enums['application_status']>()(['pending', 'approved', 'rejected']);

/** `campaigns.completion` — why a campaign was completed (`campaigns.completion_reason`, plain text in the database). */
export const completionReasons = ['manual', 'ended', 'budget_exhausted'] as const;

/** `campaigns.funding` — derived by `fundingStateOf` (offers.ts); the database has no such column. */
export const fundingStates = ['none', 'awaiting', 'partial', 'ready', 'funded'] as const;

/** `campaigns.record` */
export const recordStatuses = every<Enums['funding_status']>()(['pending', 'confirmed', 'failed']);

/** `campaigns.method` — the screens record `simulated` only (D7). */
export const fundingMethods = every<Enums['funding_method']>()(['simulated', 'bank_transfer', 'provider']);

/** `campaigns.vatBase` — `undecided` while the setting is unset and money is simulated. */
export const vatBases = ['fee_only', 'full', 'undecided'] as const;

/** `campaigns.side` — on whose side someone acted. */
export const sides = ['agency', 'brand', 'system'] as const;

/** What `campaign_timeline()` calls a step. Anything else it may answer one day is read as `other`. */
export const timelineKinds = [
  'created',
  'state',
  'draft_updated',
  'content_added',
  'content_removed',
  'content_shown',
  'content_hidden',
  'terms_set',
  'instructions_published',
  'pause_requested',
  'pause_request_dismissed',
  'submissions_closed',
  'submissions_reopened',
  'funding_recorded',
  'funding_confirmed',
  'funding_refunded',
  'participant_removed',
  'settled',
  'other',
] as const;

/** `campaigns.activity` — one sentence per step; a draft the agency opened for the client has its own. */
export const activityKeys = [...timelineKinds, 'created_on_behalf'] as const;

/** The file types a campaign's content accepts (`internal.upload_types()` in the database, which decides). */
export const acceptedTypes = ['video/mp4', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const;
