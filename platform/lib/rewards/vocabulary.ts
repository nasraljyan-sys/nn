import type { ErrorCode } from '@/lib/errors';
import type { Database } from '@/lib/supabase/database.types';

/**
 * The fixed words of view readings, flags and rewards, as lists: the values the database
 * stores and the filters its readers take. Every value has a text in both languages in the
 * `rewards` section and a tone where a chip shows it (tones.ts).
 *
 * Pure, and imports nothing at run time: client components may use it.
 */

type Enums = Database['public']['Enums'];

/** A list holding every value of a database enum: one missing, or one too many, is a compile error. */
const every =
  <T extends string>() =>
  <const L extends readonly T[]>(list: L & ([T] extends [L[number]] ? unknown : never)): L =>
    list;

export const readingStatuses = every<Enums['snapshot_status']>()(['recorded', 'approved', 'rejected']);
export const readingSources = every<Enums['snapshot_source']>()(['manual', 'api']);
export const flagSeverities = every<Enums['flag_severity']>()(['low', 'medium', 'high']);
export const flagStatuses = every<Enums['flag_status']>()(['open', 'cleared', 'confirmed']);
/** What a flag is about (`internal.fraud_signals`). The first two are also raised by the system. */
export const flagSignals = ['views_dropped', 'views_jump', 'engagement_ratio', 'shared_account', 'duplicate_link', 'clip_removed', 'wrong_account', 'other'] as const;
export const flagOutcomes = ['cleared', 'confirmed'] as const satisfies readonly Enums['flag_status'][];
export const holdStatuses = ['held', 'released', 'reversed'] as const;
/** Why a hold whose time has passed still waits. */
export const holdBlocks = ['suspended', 'flag', 'clipper_flag'] as const;

/** The filters of the lists. `due` is read from the clips, the others from the readings. */
export const readingShows = ['waiting', 'due', 'approved', 'rejected'] as const;
export const flagShows = ['open', 'confirmed', 'cleared', 'all'] as const;
export const holdShows = ['held', 'due', 'released', 'reversed', 'all'] as const;

/** What a proof may be: a picture or a recording of the screen (`internal.proof_types`). */
export const proofTypes = ['image/png', 'image/jpeg', 'image/webp', 'video/mp4', 'video/quicktime'] as const;
export type ProofType = (typeof proofTypes)[number];
export const isProofType = (value: unknown): value is ProofType => (proofTypes as readonly unknown[]).includes(value);

/** Refusals that are about the proof, shown beside its box. */
export const proofRefusals: readonly ErrorCode[] = ['UPLOAD_NOT_FOUND', 'FILE_TYPE_NOT_ALLOWED', 'FILE_TOO_LARGE'];
