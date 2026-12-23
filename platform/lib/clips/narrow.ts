import { clipperTermsOf, oneOf } from '@/lib/campaigns/narrow';
import type { ClipperTerms, Platform } from '@/lib/campaigns/types';
import { campaignStatuses, clipperStatuses, platforms, sides } from '@/lib/campaigns/vocabulary';
import type {
  AgencyClipDetail,
  BrandClip,
  ClipCounts,
  ClipDetail,
  ClipperClipDetail,
  MyAccount,
  MyClip,
  QueueItem,
  QueuedAccount,
  ReasonCode,
  Round,
  Submitted,
} from './types';
import { accountStates, clipStatuses, opinionDecisions, reasonKinds, reviewDecisions } from './vocabulary';

/**
 * Small checks that turn what the database answers about clips into the shapes of types.ts,
 * as lib/campaigns/narrow.ts does for campaigns: every value is looked at, none is trusted
 * to a cast. An answer without something its shape cannot do without reads as null; a value
 * that may be missing, and is not what was expected, reads as null in its place.
 *
 * Pure: the loaders of lib/clips use them, and so may a test.
 */

/** Thrown by `Fields` for a value that must be there; caught by `shaped`, and seen by nobody else. */
const unreadable = Symbol('unreadable');

/** The named values of one answer. The plain readers insist on a value; the others answer null. */
class Fields {
  constructor(private readonly source: Record<string, unknown>) {}

  private need<T>(value: T | null): T {
    if (value === null) throw unreadable;
    return value;
  }
  textOrNull(name: string): string | null {
    const value = this.source[name];
    return typeof value === 'string' && value !== '' ? value : null;
  }
  text(name: string): string {
    return this.need(this.textOrNull(name));
  }
  /** A whole number from 0: a count, a version, a position. */
  count(name: string): number {
    const value = this.source[name];
    return this.need(typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null);
  }
  flag(name: string): boolean {
    const value = this.source[name];
    return this.need(typeof value === 'boolean' ? value : null);
  }
  oneOrNull<const L extends readonly string[]>(name: string, list: L): L[number] | null {
    return oneOf(list, this.source[name]);
  }
  one<const L extends readonly string[]>(name: string, list: L): L[number] {
    return this.need(oneOf(list, this.source[name]));
  }
  /** The values the reader understands; any other entry is left out. */
  list<T>(name: string, read: (value: unknown) => T | null): T[] {
    const value = this.source[name];
    return this.need(Array.isArray(value) ? value : null).flatMap((entry: unknown) => {
      const item = read(entry);
      return item === null ? [] : [item];
    });
  }
  part<T>(name: string, read: (value: unknown) => T | null): T {
    return this.need(read(this.source[name]));
  }
}

/** A function that reads one shape, and answers null for anything else. */
const shaped =
  <T>(read: (from: Fields) => T) =>
  (value: unknown): T | null => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
    try {
      return read(new Fields(value as Record<string, unknown>));
    } catch (error) {
      if (error === unreadable) return null;
      throw error;
    }
  };

const platformOf = (value: unknown): Platform | null => oneOf(platforms, value);

/** A row of `clip_review_queue()`. */
export const queueItemOf = shaped(
  (from): QueueItem => ({
    clip_id: from.text('clip_id'),
    status: from.one('status', clipStatuses),
    platform: from.one('platform', platforms),
    url: from.text('url'),
    campaign_id: from.text('campaign_id'),
    campaign_code: from.text('campaign_code'),
    campaign_title_ar: from.text('campaign_title_ar'),
    campaign_title_en: from.textOrNull('campaign_title_en'),
    clipper_name: from.text('clipper_name'),
    handle: from.text('handle'),
    submitted_at: from.text('submitted_at'),
    waiting_since: from.text('waiting_since'),
    resubmission_count: from.count('resubmission_count'),
    review_started_at: from.textOrNull('review_started_at'),
    review_started_by_name: from.textOrNull('review_started_by_name'),
    review_started_by_me: from.flag('review_started_by_me'),
    fix_deadline: from.textOrNull('fix_deadline'),
    decided_at: from.textOrNull('decided_at'),
    client_can_review: from.flag('client_can_review'),
    opinion: from.oneOrNull('opinion', opinionDecisions),
    reason_code: from.textOrNull('reason_code'),
  }),
);

/** A row of `clipper_clips()`. */
export const myClipOf = shaped(
  (from): MyClip => ({
    clip_id: from.text('clip_id'),
    status: from.one('status', clipStatuses),
    platform: from.one('platform', platforms),
    url: from.text('url'),
    handle: from.text('handle'),
    campaign_id: from.text('campaign_id'),
    campaign_title_ar: from.text('campaign_title_ar'),
    campaign_title_en: from.textOrNull('campaign_title_en'),
    submitted_at: from.text('submitted_at'),
    waiting_since: from.text('waiting_since'),
    fix_deadline: from.textOrNull('fix_deadline'),
    decided_at: from.textOrNull('decided_at'),
    reason_code: from.textOrNull('reason_code'),
  }),
);

/** A row of `brand_clips()`. */
export const brandClipOf = shaped(
  (from): BrandClip => ({
    clip_id: from.text('clip_id'),
    status: from.one('status', clipStatuses),
    platform: from.one('platform', platforms),
    url: from.text('url'),
    handle: from.text('handle'),
    campaign_id: from.text('campaign_id'),
    campaign_title_ar: from.text('campaign_title_ar'),
    campaign_title_en: from.textOrNull('campaign_title_en'),
    client_can_review: from.flag('client_can_review'),
    submitted_at: from.text('submitted_at'),
    waiting_since: from.text('waiting_since'),
    decided_at: from.textOrNull('decided_at'),
    reason_code: from.textOrNull('reason_code'),
    opinion: from.oneOrNull('opinion', opinionDecisions),
    awaiting_opinion: from.flag('awaiting_opinion'),
  }),
);

/** A row of `social_accounts_queue()`. */
export const queuedAccountOf = shaped(
  (from): QueuedAccount => ({
    account_id: from.text('account_id'),
    clipper_name: from.text('clipper_name'),
    platform: from.one('platform', platforms),
    handle: from.text('handle'),
    profile_url: from.text('profile_url'),
    verification_code: from.textOrNull('verification_code'),
    check_requested_at: from.text('check_requested_at'),
    clipper_accounts: from.count('clipper_accounts'),
  }),
);

/** A row of `my_social_accounts()`. */
export const myAccountOf = shaped(
  (from): MyAccount => ({
    account_id: from.text('account_id'),
    platform: from.one('platform', platforms),
    handle: from.text('handle'),
    profile_url: from.text('profile_url'),
    state: from.one('state', accountStates),
    verification_code: from.textOrNull('verification_code'),
    check_note: from.textOrNull('check_note'),
    check_requested_at: from.textOrNull('check_requested_at'),
    checked_at: from.textOrNull('checked_at'),
    verified_at: from.textOrNull('verified_at'),
    in_use: from.flag('in_use'),
    created_at: from.text('created_at'),
  }),
);

/** A row of `rejection_reasons`. */
export const reasonCodeOf = shaped(
  (from): ReasonCode => ({
    code: from.text('code'),
    kind: from.one('kind', reasonKinds),
    label_ar: from.text('label_ar'),
    label_en: from.text('label_en'),
    active: from.flag('active'),
    sort: from.count('sort'),
  }),
);

/** The answer of `clip_counts()`: null for someone who is not on the side they asked about. */
export const clipCountsOf = shaped(
  (from): ClipCounts => ({
    total: from.count('total'),
    waiting: from.count('waiting'),
    needs_changes: from.count('needs_changes'),
    approved: from.count('approved'),
    rejected: from.count('rejected'),
    awaiting_opinion: from.count('awaiting_opinion'),
  }),
);

/** The answer of `cmd_clip_submit()`. */
export const submittedOf = shaped(
  (from): Submitted => ({ clip_id: from.text('clip_id'), platform: from.one('platform', platforms), url: from.text('url') }),
);

// ── One clip ─────────────────────────────────────────────────────────────────

const roundOf = shaped(
  (from): Round => ({
    at: from.text('at'),
    side: from.one('side', sides),
    decision: from.one('decision', reviewDecisions),
    reason_code: from.textOrNull('reason_code'),
    reason_label_ar: from.textOrNull('reason_label_ar'),
    reason_label_en: from.textOrNull('reason_label_en'),
    note: from.textOrNull('note'),
    by_name: from.textOrNull('by_name'),
    by_system: from.flag('by_system'),
  }),
);

/** The instructions a clip was submitted under: the same shape as Module 4's, from inside a JSON answer. */
const instructionsOf = (value: unknown): ClipperTerms | null =>
  shaped((from) =>
    clipperTermsOf({
      campaign_id: from.text('campaign_id'),
      version: from.count('version'),
      body_ar: from.text('body_ar'),
      body_en: from.textOrNull('body_en'),
      // Read by `clipperTermsOf`, which looks at every value of it.
      requirements: (value as { requirements?: unknown }).requirements as Parameters<typeof clipperTermsOf>[0]['requirements'],
      change_note: from.textOrNull('change_note'),
      published_at: from.text('published_at'),
    }),
  )(value);

const clipOf = shaped(
  (from): ClipDetail['clip'] => ({
    id: from.text('id'),
    status: from.one('status', clipStatuses),
    platform: from.one('platform', platforms),
    url: from.text('url'),
    submitted_at: from.text('submitted_at'),
    resubmitted_at: from.textOrNull('resubmitted_at'),
    resubmission_count: from.count('resubmission_count'),
    fix_deadline: from.textOrNull('fix_deadline'),
    decided_at: from.textOrNull('decided_at'),
    terms_version: from.count('terms_version'),
    is_demo: from.flag('is_demo'),
  }),
);

const campaignFields = (from: Fields): ClipperClipDetail['campaign'] => ({
  id: from.text('id'),
  title_ar: from.text('title_ar'),
  title_en: from.textOrNull('title_en'),
  status: from.one('status', campaignStatuses),
  platforms: from.list('platforms', platformOf),
});
const accountFields = (from: Fields): ClipperClipDetail['account'] => ({
  id: from.text('id'),
  platform: from.one('platform', platforms),
  handle: from.text('handle'),
  profile_url: from.text('profile_url'),
});
const commonFields = (from: Fields) => ({
  clip: from.part('clip', clipOf),
  instructions: from.part('instructions', instructionsOf),
  resubmit_note: from.textOrNull('resubmit_note'),
  rounds: from.list('rounds', roundOf),
});

const agencyDetailOf = shaped(
  (from): AgencyClipDetail => ({
    audience: 'agency',
    ...commonFields(from),
    campaign: from.part(
      'campaign',
      shaped((campaign) => ({ ...campaignFields(campaign), code: campaign.text('code'), client_can_review: campaign.flag('client_can_review') })),
    ),
    account: from.part(
      'account',
      shaped((account) => ({ ...accountFields(account), verified_at: account.textOrNull('verified_at') })),
    ),
    clipper: from.part(
      'clipper',
      shaped((clipper) => ({ id: clipper.text('id'), display_name: clipper.text('display_name'), status: clipper.one('status', clipperStatuses) })),
    ),
    link_named_account: from.flag('link_named_account'),
    review_started_at: from.textOrNull('review_started_at'),
    review_started_by_name: from.textOrNull('review_started_by_name'),
    review_started_by_me: from.flag('review_started_by_me'),
    opinion: from.oneOrNull('opinion', opinionDecisions),
  }),
);

const clipperDetailOf = shaped(
  (from): ClipperClipDetail => ({
    audience: 'clipper',
    ...commonFields(from),
    campaign: from.part('campaign', shaped(campaignFields)),
    account: from.part('account', shaped(accountFields)),
    fix_window_hours: from.count('fix_window_hours'),
    can_resubmit: from.flag('can_resubmit'),
  }),
);

/** The answer of `clip_detail()`: one of two shapes, by who asked. Null for everybody else. */
export function clipDetailOf(value: unknown): ClipDetail | null {
  const audience = shaped((from) => from.oneOrNull('audience', ['agency', 'clipper']))(value);
  if (audience === 'agency') return agencyDetailOf(value);
  return audience === 'clipper' ? clipperDetailOf(value) : null;
}
