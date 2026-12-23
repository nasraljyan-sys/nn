import type { ClipStatus } from '@/lib/clips/types';
import type { ClipRewardDetail, Flag, Reading } from './narrow';

/**
 * What a person is offered on a reading, a flag or a clip's reward. Pages ask these
 * functions; the database decides in the end, whatever a page shows.
 *
 * Pure: no server import.
 */

const over = (status: ClipStatus): boolean => status === 'rejected' || status === 'reversed';

export interface ReadingOffer {
  approve: boolean;
  reject: boolean;
  /** Why a reading that waits cannot be approved by this person now. */
  why: 'own_entry' | 'suspended' | 'clip_over' | null;
}

/** Whoever holds the reviewer's role may reject a waiting reading, their own too: a typing mistake is corrected so. */
export function readingOffer(reading: Pick<Reading, 'status' | 'can_decide' | 'recorded_by_me'>, clipStatus: ClipStatus, reviewer: boolean): ReadingOffer {
  if (reading.status !== 'recorded' || !reviewer) return { approve: false, reject: false, why: null };
  const why = over(clipStatus) ? 'clip_over' : clipStatus === 'suspended' ? 'suspended' : reading.can_decide ? null : reading.recorded_by_me ? 'own_entry' : null;
  return { approve: why === null && reading.can_decide, reject: true, why };
}

export interface CaseOffer {
  record: boolean;
  raise: boolean;
  suspend: boolean;
  reinstate: boolean;
}

type Case = Pick<ClipRewardDetail, 'clip' | 'flags' | 'can'>;
const anyOpen = (flags: Case['flags']): boolean => flags.some(({ status }) => status === 'open');

/** What can be done with the clip itself. */
export function caseOffer({ clip, flags, can }: Case): CaseOffer {
  return {
    record: can.record && !over(clip.status),
    raise: can.raise && !over(clip.status),
    suspend: can.manage && clip.status === 'approved' && anyOpen(flags),
    reinstate: can.manage && clip.status === 'suspended' && !anyOpen(flags),
  };
}

export interface FlagOffer {
  /** Changing its severity, and closing it without a violation. */
  decide: boolean;
  confirm: boolean;
  /** Why an open flag cannot be confirmed by this person now. */
  why: 'own_flag' | 'not_suspended' | null;
  reverse: boolean;
}

/** What can be done with one flag of the clip. Confirming and reversing belong to someone other than who raised it. */
export function flagOffer(flag: Pick<Flag, 'status' | 'raised_by_me' | 'reversal_id'>, { clip, flags, can }: Case): FlagOffer {
  const own = flag.raised_by_me && can.dual_control;
  if (flag.status === 'open') {
    const why = !can.manage ? null : clip.status !== 'suspended' ? 'not_suspended' : own ? 'own_flag' : null;
    return { decide: can.manage, confirm: can.manage && why === null, why, reverse: false };
  }
  const reverse = can.manage && flag.status === 'confirmed' && flag.reversal_id === null && clip.status === 'suspended' && !anyOpen(flags) && !own;
  return { decide: false, confirm: false, why: null, reverse };
}
