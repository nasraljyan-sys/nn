import { z } from 'zod';
import { appealOutcomes } from '@/lib/results/vocabulary';
import { isUuid } from './campaigns';

/** Input rules for appeals, read from a form as lib/validation/rewards.ts reads it. */

const posted = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const uuid = z.preprocess(posted, z.string().refine(isUuid));

export const appealInput = z.object({ clip_id: uuid, body: z.preprocess(posted, z.string().min(10).max(2000)) }).transform((d) => ({ clipId: d.clip_id, body: d.body }));
export const appealIdInput = z.object({ appeal_id: uuid }).transform((d) => ({ appealId: d.appeal_id }));
export const appealDecisionInput = z
  .object({ appeal_id: uuid, outcome: z.preprocess(posted, z.enum(appealOutcomes)), reason: z.preprocess(posted, z.string().min(3).max(1000)) })
  .transform((d) => ({ appealId: d.appeal_id, outcome: d.outcome, reason: d.reason }));
