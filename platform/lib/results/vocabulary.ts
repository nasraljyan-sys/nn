import type { ChipTone } from '@/components/ui/status-chip';
import type { Database } from '@/lib/supabase/database.types';

/**
 * The fixed words of results and appeals. Every value has a text in both languages in the
 * `results` or `appeals` section.
 *
 * Pure, and imports nothing at run time: client components may use it.
 */

export const appealStatuses = ['open', 'upheld', 'overturned', 'withdrawn'] as const satisfies readonly Database['public']['Enums']['appeal_status'][];
export type AppealStatus = (typeof appealStatuses)[number];
export const appealTone: Record<AppealStatus, ChipTone> = { open: 'wait', upheld: 'no', overturned: 'ok', withdrawn: 'mute' };

/** Which decision an appeal is against. */
export const appealAgainst = ['rejected', 'reversed'] as const;
export const appealOutcomes = ['overturned', 'upheld'] as const;

/** The filters of the lists, first the one shown when nothing was chosen. */
export const appealShows = ['open', 'decided', 'withdrawn', 'all'] as const;
export const rewardShows = ['all', 'held', 'released', 'reversed'] as const;

/** Where the views of many clips together came from. */
export const mixedSources = ['manual', 'api', 'mixed'] as const;
