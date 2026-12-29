import { platforms } from '@/lib/campaigns/vocabulary';
import { clipStatuses } from '@/lib/clips/vocabulary';
import { holdStatuses, readingSources } from '@/lib/rewards/vocabulary';
import { shaped, type Fields } from '@/lib/shape';
import { appealAgainst, appealStatuses, mixedSources } from './vocabulary';

/**
 * What the database answers a clipper and a client about their results, and the appeals,
 * looked at value by value (lib/shape.ts). Amounts are halalas and are passed on as they
 * came: nothing in the application adds, multiplies or divides one.
 *
 * Pure: the loaders of lib/results use them, and so may a test.
 */

type Shape<F extends (value: unknown) => unknown> = NonNullable<ReturnType<F>>;

/** A clip's approved views with where they came from and when they were read; null while no reading was approved. */
export const figureOf = shaped((from) => ({ views: from.count('views'), source: from.one('source', readingSources), captured_at: from.text('captured_at') }));
export type Figure = Shape<typeof figureOf>;

/** Many clips together. Without a reading behind it there is no source and no date, and the sum is 0. */
export const totalFigureOf = shaped((from) => ({
  views: from.count('views'),
  clips: from.count('clips'),
  source: from.oneOrNull('source', mixedSources),
  oldest_at: from.textOrNull('oldest_at'),
  latest_at: from.textOrNull('latest_at'),
}));
export type TotalFigure = Shape<typeof totalFigureOf>;

/** A row of `campaign_views_by_day()`: what one Riyadh day added on one platform. */
export const dayViewsOf = shaped((from) => ({ day: from.text('day'), platform: from.one('platform', platforms), views: from.count('views') }));

const campaignTitle = (from: Fields) => ({ campaign_title_ar: from.text('campaign_title_ar'), campaign_title_en: from.textOrNull('campaign_title_en') });

/** A row of `clip_figures()`. `earned` only ever comes to the clipper. */
export const clipFigureOf = shaped((from) => ({
  clip_id: from.text('clip_id'),
  figure: from.partOrNull('figure', figureOf),
  earned: from.countOrNull('earned'),
  is_simulated: from.flag('is_simulated'),
}));
export type ClipFigure = Shape<typeof clipFigureOf>;

const recentClipOf = shaped((from) => ({
  clip_id: from.text('clip_id'),
  status: from.one('status', clipStatuses),
  platform: from.one('platform', platforms),
  ...campaignTitle(from),
  submitted_at: from.text('submitted_at'),
  figure: from.partOrNull('figure', figureOf),
}));
export type RecentClip = Shape<typeof recentClipOf>;

/** The answer of `clipper_overview()`. */
export const clipperOverviewOf = shaped((from) => ({
  pending: from.count('pending'),
  available: from.count('available'),
  withdrawing: from.count('withdrawing'),
  reserved: from.count('reserved'),
  reversed: from.count('reversed'),
  paid_month: from.count('paid_month'),
  is_simulated: from.flag('is_simulated'),
  next_release_at: from.textOrNull('next_release_at'),
  views: from.part('views', totalFigureOf),
  open_appeals: from.count('open_appeals'),
  recent: from.list('recent', recentClipOf),
}));
export type ClipperOverview = Shape<typeof clipperOverviewOf>;

/** A row of `clipper_rewards()`. */
export const clipperRewardOf = shaped((from) => {
  const views = from.countOrNull('views');
  return {
    hold_id: from.text('hold_id'),
    clip_id: from.text('clip_id'),
    platform: from.one('platform', platforms),
    ...campaignTitle(from),
    amount: from.count('amount'),
    status: from.one('status', holdStatuses),
    release_at: from.text('release_at'),
    released_at: from.textOrNull('released_at'),
    created_at: from.text('created_at'),
    /** The reading it was counted from; null for a fixed reward, which no reading earned. */
    figure: views === null ? null : { views, source: from.one('source', readingSources), captured_at: from.text('captured_at') },
    is_simulated: from.flag('is_simulated'),
  };
});
export type ClipperReward = Shape<typeof clipperRewardOf>;

const appealOf = shaped((from) => ({
  appeal_id: from.text('appeal_id'),
  body: from.text('body'),
  status: from.one('status', appealStatuses),
  created_at: from.text('created_at'),
  decided_at: from.textOrNull('decided_at'),
  decision_note: from.textOrNull('decision_note'),
}));
export type Appeal = Shape<typeof appealOf>;

const approvedReadingOf = shaped((from) => ({
  snapshot_id: from.text('snapshot_id'),
  views: from.count('views'),
  source: from.one('source', readingSources),
  captured_at: from.text('captured_at'),
  counted: from.flag('counted'),
}));

/** The answer of `clipper_clip_results()`. */
export const clipResultsOf = shaped((from) => ({
  figure: from.partOrNull('figure', figureOf),
  window_ends_at: from.textOrNull('window_ends_at'),
  window_open: from.flagOrNull('window_open') ?? false,
  readings: from.list('readings', approvedReadingOf),
  reward: from.part(
    'reward',
    shaped((reward) => ({
      reserved: reward.count('reserved'),
      held: reward.count('held'),
      released: reward.count('released'),
      /** Reversed after it had been withdrawn: no longer in any balance. */
      unrecovered: reward.count('unrecovered'),
      reversed: reward.count('reversed'),
      uncovered: reward.count('uncovered'),
      is_simulated: reward.flag('is_simulated'),
    })),
  ),
  can_appeal: from.flagOrNull('can_appeal') ?? false,
  appeal_until: from.textOrNull('appeal_until'),
  appeals: from.list('appeals', appealOf),
}));
export type ClipResults = Shape<typeof clipResultsOf>;

const topClipOf = shaped((from) => ({
  clip_id: from.text('clip_id'),
  platform: from.one('platform', platforms),
  url: from.text('url'),
  handle: from.text('handle'),
  ...campaignTitle(from),
  figure: from.part('figure', figureOf),
}));
export type TopClip = Shape<typeof topClipOf>;

/** The answer of `brand_performance()`. */
export const performanceOf = shaped((from) => ({
  campaigns: from.count('campaigns'),
  views: from.part('views', totalFigureOf),
  budget: from.count('budget'),
  spent: from.count('spent'),
  reserved: from.count('reserved'),
  remaining: from.count('remaining'),
  cost_per_1000: from.countOrNull('cost_per_1000'),
  is_simulated: from.flag('is_simulated'),
  platforms: from.list(
    'platforms',
    shaped((row) => ({ platform: row.one('platform', platforms), figure: row.part('figure', totalFigureOf) })),
  ),
  top: from.list('top', topClipOf),
}));
export type Performance = Shape<typeof performanceOf>;

/** A row of `appeals_queue()`. */
export const queuedAppealOf = shaped((from) => ({
  appeal_id: from.text('appeal_id'),
  status: from.one('status', appealStatuses),
  body: from.text('body'),
  created_at: from.text('created_at'),
  clip_id: from.text('clip_id'),
  clip_status: from.one('clip_status', clipStatuses),
  platform: from.one('platform', platforms),
  url: from.text('url'),
  handle: from.text('handle'),
  clipper_name: from.text('clipper_name'),
  campaign_id: from.text('campaign_id'),
  campaign_code: from.text('campaign_code'),
  ...campaignTitle(from),
  campaign_settled: from.flag('campaign_settled'),
  against: from.one('against', appealAgainst),
  reason_label_ar: from.textOrNull('reason_label_ar'),
  reason_label_en: from.textOrNull('reason_label_en'),
  decision_note_original: from.textOrNull('decision_note_original'),
  decided_at_original: from.textOrNull('decided_at_original'),
  /** Null when the time to fix ran out and the system closed the clip. */
  decided_by_original: from.textOrNull('decided_by_original'),
  can_decide: from.flag('can_decide'),
  own_decision: from.flag('own_decision'),
  decided_at: from.textOrNull('decided_at'),
  decided_by_name: from.textOrNull('decided_by_name'),
  decision_note: from.textOrNull('decision_note'),
  owed: from.count('owed'),
  owed_paid: from.count('owed_paid'),
  /** What the owner can pay now; 0 for everybody else and until the campaign is settled. */
  owed_due: from.count('owed_due'),
  is_simulated: from.flag('is_simulated'),
}));
export type QueuedAppeal = Shape<typeof queuedAppealOf>;
