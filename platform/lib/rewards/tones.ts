import type { ChipTone } from '@/components/ui/status-chip';
import type { Flag, Hold, Reading } from './narrow';

/** The colour family of each chip, as in lib/clips/tones.ts: the word carries the state, the tone only groups it. */

export const readingTone: Record<Reading['status'], ChipTone> = { recorded: 'wait', approved: 'ok', rejected: 'no' };
export const flagTone: Record<Flag['status'], ChipTone> = { open: 'wait', cleared: 'mute', confirmed: 'no' };
export const severityTone: Record<Flag['severity'], ChipTone> = { low: 'mute', medium: 'wait', high: 'no' };
export const holdTone: Record<Hold['status'], ChipTone> = { held: 'wait', released: 'ok', reversed: 'no' };
