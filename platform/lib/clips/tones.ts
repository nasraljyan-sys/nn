import type { ChipTone } from '@/components/ui/status-chip';
import type { AccountState, ClipStatus, OpinionDecision } from './types';

/**
 * The colour family of each chip of the clip screens, as in lib/campaigns/tones.ts: the word
 * carries the state, the tone only groups it. Every map names every value.
 */

export const clipTone: Record<ClipStatus, ChipTone> = {
  submitted: 'wait',
  in_review: 'info',
  needs_changes: 'wait',
  approved: 'ok',
  rejected: 'no',
  suspended: 'wait',
  reversed: 'no',
};

export const accountTone: Record<AccountState, ChipTone> = {
  unverified: 'mute',
  waiting: 'wait',
  refused: 'no',
  verified: 'ok',
};

/** `none`: the client has not said anything yet. */
export const opinionTone: Record<OpinionDecision | 'none', ChipTone> = {
  approve: 'ok',
  reject: 'no',
  none: 'mute',
};
