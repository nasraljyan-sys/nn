import { campaignStatuses, clipperStatuses, platforms, pricingModels } from '@/lib/campaigns/vocabulary';
import { clipStatuses } from '@/lib/clips/vocabulary';
import { shaped, type Fields } from '@/lib/shape';
import { flagSeverities, flagSignals, flagStatuses, holdBlocks, holdStatuses, readingSources, readingStatuses } from './vocabulary';

/**
 * What the database answers about readings, flags and rewards, looked at value by value
 * (lib/shape.ts). Amounts are halalas and are passed on as they came: nothing in the
 * application adds, multiplies or divides one.
 *
 * Pure: the loaders of lib/rewards use them, and so may a test.
 */

type Shape<F extends (value: unknown) => unknown> = NonNullable<ReturnType<F>>;

const clipFields = (from: Fields) => ({
  clip_id: from.text('clip_id'),
  platform: from.one('platform', platforms),
  url: from.text('url'),
  handle: from.text('handle'),
  clipper_name: from.text('clipper_name'),
  campaign_id: from.text('campaign_id'),
  campaign_code: from.text('campaign_code'),
  campaign_title_ar: from.text('campaign_title_ar'),
  campaign_title_en: from.textOrNull('campaign_title_en'),
});
/** Which clip a row is about: the same in every list. */
export type ListedClip = ReturnType<typeof clipFields>;

const proofOf = shaped((from) => ({ file_id: from.text('file_id'), mime: from.text('mime'), size_bytes: from.count('size_bytes') }));

const readingFields = (from: Fields) => ({
  snapshot_id: from.text('snapshot_id'),
  status: from.one('status', readingStatuses),
  /** Null until it is decided; false for an approved one that came too late to count. */
  counted: from.flagOrNull('counted'),
  views: from.count('views'),
  source: from.one('source', readingSources),
  captured_at: from.text('captured_at'),
  recorded_at: from.text('recorded_at'),
  recorded_by_name: from.textOrNull('recorded_by_name'),
  recorded_by_me: from.flag('recorded_by_me'),
  in_window: from.flag('in_window'),
  can_decide: from.flag('can_decide'),
  decided_at: from.textOrNull('decided_at'),
  decided_by_name: from.textOrNull('decided_by_name'),
  note: from.textOrNull('note'),
});

const readingOf = shaped((from) => ({ ...readingFields(from), proof: from.partOrNull('proof', proofOf) }));
/** One reading of a clip's views. */
export type Reading = Shape<typeof readingOf>;

/** A row of `view_readings_queue()`. */
export const queuedReadingOf = shaped((from) => {
  const file = from.textOrNull('proof_file_id');
  return {
    ...clipFields(from),
    ...readingFields(from),
    proof: file === null ? null : { file_id: file, mime: from.text('proof_mime'), size_bytes: from.count('proof_size') },
    clip_status: from.one('clip_status', clipStatuses),
    approved_views: from.count('approved_views'),
    window_ends_at: from.textOrNull('window_ends_at'),
  };
});
export type QueuedReading = Shape<typeof queuedReadingOf>;

/** A row of `clips_due_reading()`. */
export const dueClipOf = shaped((from) => ({
  ...clipFields(from),
  status: from.one('status', clipStatuses),
  submitted_at: from.text('submitted_at'),
  window_ends_at: from.text('window_ends_at'),
  approved_views: from.count('approved_views'),
  approved_reading_at: from.textOrNull('approved_reading_at'),
  last_recorded_at: from.textOrNull('last_recorded_at'),
  waiting_readings: from.count('waiting_readings'),
}));
export type DueClip = Shape<typeof dueClipOf>;

/** The answer of `view_reading_counts()`. */
export const readingCountsOf = shaped((from) => ({ waiting: from.count('waiting'), due: from.count('due') }));
export type ReadingCounts = Shape<typeof readingCountsOf>;

/** One row of `platform_sync_status()`: whether a platform is read automatically, and how that goes. */
export const platformSyncOf = shaped((from) => ({
  platform: from.one('platform', platforms),
  automatic: from.flag('automatic'),
  clips: from.count('clips'),
  failing: from.count('failing'),
  last_ok_at: from.textOrNull('last_ok_at'),
}));
export type PlatformSync = Shape<typeof platformSyncOf>;

/** What a flag was raised with. Only these are ever shown, and only as plain text. */
const flagDetailsOf = shaped((from) => ({ note: from.textOrNull('note'), previous_views: from.countOrNull('previous_views'), views: from.countOrNull('views') }));

const flagFields = (from: Fields) => ({
  flag_id: from.text('flag_id'),
  signal: from.one('signal', flagSignals),
  severity: from.one('severity', flagSeverities),
  status: from.one('status', flagStatuses),
  created_at: from.text('created_at'),
  /** Null when the system raised it. */
  raised_by_name: from.textOrNull('raised_by_name'),
  raised_by_me: from.flag('raised_by_me'),
  details: from.partOrNull('details', flagDetailsOf),
  resolved_at: from.textOrNull('resolved_at'),
  resolved_by_name: from.textOrNull('resolved_by_name'),
  resolution_note: from.textOrNull('resolution_note'),
});

const flagOf = shaped((from) => ({ ...flagFields(from), reversal_id: from.textOrNull('reversal_id') }));
export type Flag = Shape<typeof flagOf>;

/** A row of `fraud_flags_queue()`. */
export const queuedFlagOf = shaped((from) => ({
  ...clipFields(from),
  ...flagFields(from),
  clip_status: from.one('clip_status', clipStatuses),
  at_stake: from.count('at_stake'),
  is_simulated: from.flag('is_simulated'),
}));
export type QueuedFlag = Shape<typeof queuedFlagOf>;

const holdFields = (from: Fields) => ({
  hold_id: from.text('hold_id'),
  amount: from.count('amount'),
  status: from.one('status', holdStatuses),
  release_at: from.text('release_at'),
  released_at: from.textOrNull('released_at'),
  blocked: from.oneOrNull('blocked', holdBlocks),
  /** The reading behind it; null for a fixed reward, which no reading earned. */
  views: from.countOrNull('views'),
  captured_at: from.textOrNull('captured_at'),
});
const holdOf = shaped(holdFields);
export type Hold = Shape<typeof holdOf>;

/** A row of `reward_holds_list()`. */
export const listedHoldOf = shaped((from) => ({ ...clipFields(from), ...holdFields(from), is_simulated: from.flag('is_simulated') }));
export type ListedHold = Shape<typeof listedHoldOf>;

/** The answer of `reward_totals()`. */
export const rewardTotalsOf = shaped((from) => ({
  reserved: from.count('reserved'),
  held: from.count('held'),
  released: from.count('released'),
  reversed: from.count('reversed'),
  uncovered: from.count('uncovered'),
  is_simulated: from.flag('is_simulated'),
}));
export type RewardTotals = Shape<typeof rewardTotalsOf>;

/** The answer of `clip_reward_detail()`: everything the agency knows of one clip's views and money. */
export const clipRewardDetailOf = shaped((from) => ({
  clip: from.part(
    'clip',
    shaped((clip) => ({
      id: clip.text('id'),
      status: clip.one('status', clipStatuses),
      platform: clip.one('platform', platforms),
      url: clip.text('url'),
      submitted_at: clip.text('submitted_at'),
      window_ends_at: clip.textOrNull('window_ends_at'),
      window_open: clip.flagOrNull('window_open') ?? false,
    })),
  ),
  campaign: from.part(
    'campaign',
    shaped((campaign) => ({
      id: campaign.text('id'),
      code: campaign.text('code'),
      title_ar: campaign.text('title_ar'),
      title_en: campaign.textOrNull('title_en'),
      status: campaign.one('status', campaignStatuses),
      settled_at: campaign.textOrNull('settled_at'),
    })),
  ),
  clipper: from.part(
    'clipper',
    shaped((clipper) => ({ id: clipper.text('id'), display_name: clipper.text('display_name'), status: clipper.one('status', clipperStatuses) })),
  ),
  account: from.part(
    'account',
    shaped((account) => ({ handle: account.text('handle'), profile_url: account.textOrNull('profile_url') })),
  ),
  /** The terms of the version the clip was submitted under. */
  terms: from.partOrNull(
    'terms',
    shaped((terms) => ({
      pricing_model: terms.one('pricing_model', pricingModels),
      rate_per_1000: terms.countOrNull('rate_per_1000'),
      fixed_reward: terms.countOrNull('fixed_reward'),
      min_views: terms.count('min_views'),
      clip_cap: terms.countOrNull('clip_cap'),
      clipper_cap: terms.countOrNull('clipper_cap'),
    })),
  ),
  approved_views: from.count('approved_views'),
  reward: from.part(
    'reward',
    shaped((reward) => ({
      target: reward.countOrNull('target'),
      reserved: reward.count('reserved'),
      held: reward.count('held'),
      released: reward.count('released'),
      unrecovered: reward.count('unrecovered'),
      reversed: reward.count('reversed'),
      uncovered: reward.count('uncovered'),
      is_simulated: reward.flag('is_simulated'),
    })),
  ),
  readings: from.list('readings', readingOf),
  holds: from.list('holds', holdOf),
  flags: from.list('flags', flagOf),
  can: from.part(
    'can',
    shaped((can) => ({ record: can.flag('record'), raise: can.flag('raise'), manage: can.flag('manage'), dual_control: can.flag('dual_control') })),
  ),
}));
export type ClipRewardDetail = Shape<typeof clipRewardDetailOf>;
