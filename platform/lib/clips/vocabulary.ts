import type { ErrorCode } from '@/lib/errors';
import type { Database } from '@/lib/supabase/database.types';

/**
 * The fixed words of the clip screens, as lists: the values the database stores and the few
 * its readers derive. Every value has a text in both languages under the same key in the
 * `clips` section (tests/unit/clip-texts.test.ts), a tone where a chip shows it (tones.ts),
 * and the forms accept exactly these (lib/validation/clips.ts).
 *
 * Pure, and imports nothing at run time: client components may use it.
 */

type Enums = Database['public']['Enums'];

/** A list holding every value of a database enum: one missing, or one too many, is a compile error. */
const every =
  <T extends string>() =>
  <const L extends readonly T[]>(list: L & ([T] extends [L[number]] ? unknown : never)): L =>
    list;

/** `clips.status` — in the order a clip lives through them. The last two are produced by the rewards module. */
export const clipStatuses = every<Enums['clip_status']>()([
  'submitted',
  'in_review',
  'needs_changes',
  'approved',
  'rejected',
  'suspended',
  'reversed',
]);

/** `clips.accountState` — the `state` the account readers answer. Never worked out in the application. */
export const accountStates = ['unverified', 'waiting', 'refused', 'verified'] as const;

/** `clips.decision`, `clips.decided` — what the agency decides on a clip. The database's enum has two more, for the rewards module. */
export const reviewDecisions = ['approve', 'request_changes', 'reject'] as const satisfies readonly Enums['review_decision'][];

/** `clips.opinion` — what the client may say of a clip. An opinion, never a decision. */
export const opinionDecisions = ['approve', 'reject'] as const satisfies readonly Enums['review_decision'][];

/** `clips.show` — the filters of the lists of clips: the words the readers take. */
export const clipShows = ['all', 'waiting', 'needs_changes', 'approved', 'rejected'] as const;

/** The client's list has one more: the clips still without its opinion. */
export const brandShows = [...clipShows, 'awaiting'] as const;

/** `rejection_reasons.kind` — which decision a reason may be given for. */
export const reasonKinds = every<Enums['reason_kind']>()(['fixable', 'reject', 'fraud']);

/** Why an address is not a clip's. */
export const linkProblems = ['CLIP_LINK_INVALID', 'CLIP_LINK_SHORT', 'CLIP_LINK_UNSUPPORTED'] as const satisfies readonly ErrorCode[];

/** The version of the consent text a clipper ticks when linking an account (`clips.consent.label`, a legal draft). */
export const SOCIAL_CONSENT_VERSION = 'draft-2026-12';

/** The field of the submit form a refusal of `cmd_clip_submit` is about, or null when it is about none. */
export function fieldOfCode(code: ErrorCode): 'url' | 'social_account_id' | 'campaign_id' | null {
  switch (code) {
    case 'CLIP_LINK_INVALID':
    case 'CLIP_LINK_SHORT':
    case 'CLIP_LINK_UNSUPPORTED':
    case 'CLIP_DUPLICATE':
    case 'PLATFORM_NOT_IN_CAMPAIGN':
      return 'url';
    case 'ACCOUNT_NOT_VERIFIED':
    case 'ACCOUNT_MISMATCH':
      return 'social_account_id';
    case 'NOT_JOINED':
    case 'SUBMISSIONS_CLOSED':
    case 'TERMS_OUTDATED':
      return 'campaign_id';
    default:
      return null;
  }
}
