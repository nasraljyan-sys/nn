import { z } from 'zod';
import { isUploadPath } from '@/lib/campaigns/file-type';
import { isDay, isTime, riyadhMomentIso } from '@/lib/dates';
import { normaliseDigits } from '@/lib/money';
import { flagOutcomes, flagSeverities, flagSignals, proofTypes } from '@/lib/rewards/vocabulary';
import { isUuid } from './campaigns';

/**
 * Input rules for readings, flags and reversals, read from a form as lib/validation/clips.ts
 * reads it. What cannot be read as it was typed is refused, never repaired.
 */

/** Text as posted. A control that is not in the form, or a file, reads as empty. */
const posted = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

const uuid = z.preprocess(posted, z.string().refine(isUuid));
const choice = <const L extends readonly [string, ...string[]]>(list: L) => z.preprocess(posted, z.enum(list));
/** Why something is done, in words: always asked for, and kept with the record. */
const reason = z.preprocess(posted, z.string().min(3).max(1000));

const MOST_VIEWS = 1_000_000_000_000;
// Plain digits, or digits in groups of three. A dot is refused: "12.500" is twelve thousand
// to one person and twelve and a half to another.
const typedCount = /^(\d{1,13}|[1-9]\d{0,2}(?:,\d{3})+)$/;

/** A view count as typed, or null for anything that is not plainly one whole number. */
export function parseViewCount(input: string): number | null {
  const text = normaliseDigits(input.trim());
  if (!typedCount.test(text)) return null;
  const count = Number(text.replaceAll(',', ''));
  return count <= MOST_VIEWS ? count : null;
}

export const proofRequestInput = z.object({ clipId: z.string().refine(isUuid), mime: z.enum(proofTypes), size: z.number().int().min(1) });

export const readingFields = ['clip_id', 'views', 'captured_day', 'captured_time', 'proof'] as const;

/** A reading: the number seen, the moment it was seen (Riyadh time), and the proof already sent. */
export const readingInput = z.record(z.string(), z.unknown()).transform((form, ctx) => {
  const wrong = (name: (typeof readingFields)[number]) => {
    ctx.issues.push({ code: 'custom', message: 'INVALID', input: form[name], path: [name] });
  };
  const clipId = posted(form.clip_id);
  const views = parseViewCount(posted(form.views));
  const day = posted(form.captured_day);
  const time = normaliseDigits(posted(form.captured_time));
  const path = posted(form.proof);
  if (!isUuid(clipId)) wrong('clip_id');
  if (views === null) wrong('views');
  if (!isDay(day)) wrong('captured_day');
  if (!isTime(time)) wrong('captured_time');
  if (!isUploadPath(path) || !path.startsWith(`${clipId}/`)) wrong('proof');
  if (ctx.issues.length > 0 || views === null) return z.NEVER;
  const capturedAt = riyadhMomentIso(day, time);
  if (new Date(capturedAt).getTime() > Date.now()) {
    wrong('captured_day');
    return z.NEVER;
  }
  return { clipId, views, capturedAt, path };
});

export const readingIdInput = z.object({ snapshot_id: uuid }).transform(({ snapshot_id }) => ({ snapshotId: snapshot_id }));
export const readingRejectInput = z.object({ snapshot_id: uuid, reason }).transform((d) => ({ snapshotId: d.snapshot_id, reason: d.reason }));

export const flagRaiseFields = ['clip_id', 'signal', 'severity', 'reason'] as const;
export const flagRaiseInput = z
  .object({ clip_id: uuid, signal: choice(flagSignals), severity: choice(flagSeverities), reason })
  .transform(({ clip_id, ...rest }) => ({ clipId: clip_id, ...rest }));
export const flagEscalateInput = z.object({ flag_id: uuid, severity: choice(flagSeverities), reason }).transform(({ flag_id, ...rest }) => ({ flagId: flag_id, ...rest }));
export const flagResolveInput = z.object({ flag_id: uuid, outcome: choice(flagOutcomes), reason }).transform(({ flag_id, ...rest }) => ({ flagId: flag_id, ...rest }));

export const clipReasonInput = z.object({ clip_id: uuid, reason }).transform((d) => ({ clipId: d.clip_id, reason: d.reason }));

export const reverseFields = ['flag_id', 'reason_code', 'review_note'] as const;
export const reverseInput = z
  .object({ flag_id: uuid, reason_code: z.string().regex(/^[A-Z][0-9]{1,2}$/), review_note: reason })
  .transform((d) => ({ flagId: d.flag_id, reasonCode: d.reason_code, note: d.review_note }));
