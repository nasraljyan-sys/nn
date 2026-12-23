import type { ChipTone } from '@/components/ui/status-chip';
import type { CampaignStatus, ClientStatus, ClipperStatus, FundingState, ParticipantStatus } from './types';

/**
 * The colour family of each status chip. A status is always carried by its word; the tone
 * only groups it: `ok` runs, `wait` needs someone, `info` is on its way, `mute` is over,
 * `no` was stopped. Every map names every value, so a new one cannot arrive without a tone.
 */

export const campaignTone: Record<CampaignStatus, ChipTone> = {
  draft: 'info',
  in_review: 'wait',
  approved: 'info',
  active: 'ok',
  paused: 'wait',
  completed: 'mute',
  cancelled: 'no',
  settled: 'mute',
};

export const participantTone: Record<ParticipantStatus, ChipTone> = {
  joined: 'ok',
  left: 'mute',
  removed: 'no',
};

export const clipperTone: Record<ClipperStatus, ChipTone> = {
  applied: 'wait',
  approved: 'ok',
  suspended: 'no',
  banned: 'no',
};

export const clientTone: Record<ClientStatus, ChipTone> = {
  active: 'ok',
  suspended: 'no',
};

export const fundingTone: Record<FundingState, ChipTone> = {
  none: 'mute',
  awaiting: 'wait',
  partial: 'wait',
  ready: 'info',
  funded: 'ok',
};
