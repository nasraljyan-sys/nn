import type { ChipTone } from '@/components/ui/status-chip';
import { shaped } from '@/lib/shape';

/** The answer of `clip_audience()` (0031), read value by value. Pure: no server import. */

export const audienceStatuses = ['waiting', 'accepted', 'refused'] as const;
export const audienceTone: Record<(typeof audienceStatuses)[number], ChipTone> = { waiting: 'wait', accepted: 'ok', refused: 'no' };

const fileOf = shaped((from) => ({ file_id: from.text('file_id'), mime: from.text('mime'), size_bytes: from.count('size_bytes') }));
const audienceProofOf = shaped((from) => ({
  id: from.text('id'),
  status: from.one('status', audienceStatuses),
  note: from.textOrNull('note'),
  submitted_at: from.text('submitted_at'),
  decided_at: from.textOrNull('decided_at'),
  decision_note: from.textOrNull('decision_note'),
  decided_by_name: from.textOrNull('decided_by_name'),
  /** For the agency alone, and until the file is deleted. */
  file: from.partOrNull('file', fileOf),
}));
export type AudienceProof = NonNullable<ReturnType<typeof audienceProofOf>>;

export const audienceOf = shaped((from) => ({
  rule: from.textOrNull('rule'),
  can_send: from.flag('can_send'),
  proofs: from.list('proofs', audienceProofOf),
}));
export type Audience = NonNullable<ReturnType<typeof audienceOf>>;
