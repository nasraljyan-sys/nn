import { z } from 'zod';
import { isUploadPath } from '@/lib/campaigns/file-type';
import { isUuid } from './campaigns';

/** Input rules for a proof of audience, read from a form. */

const posted = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const uuid = z.preprocess(posted, z.string().refine(isUuid));

export const audienceInput = z
  .object({ clip_id: uuid, proof: z.preprocess(posted, z.string().refine(isUploadPath)), note: z.preprocess((value) => posted(value) || null, z.string().max(500).nullable()) })
  .refine((d) => d.proof.startsWith(`${d.clip_id}/`), { path: ['proof'] });
export const audienceAcceptInput = z.object({ proof_id: uuid });
export const audienceRefuseInput = z.object({ proof_id: uuid, reason: z.preprocess(posted, z.string().min(3).max(1000)) });
