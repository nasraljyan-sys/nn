import { z } from 'zod';
import { dayStartIso, isDay } from '@/lib/dates';
import { refundKinds } from '@/lib/finance/vocabulary';
import { parseAmountToHalalas } from '@/lib/money';
import { isUuid } from './campaigns';

/**
 * Input rules for withdrawals, refunds, corrections and the ledger, read from a form as
 * lib/validation/rewards.ts reads it. Limits and balances are the database's to judge.
 */

const posted = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const uuid = z.preprocess(posted, z.string().refine(isUuid));
const reason = z.preprocess(posted, z.string().min(3).max(1000));
const reference = z.preprocess(posted, z.string().min(3).max(120));
/** Made by the page and kept by the form: a retry repeats it, so nothing is done twice. */
const key = z.preprocess(posted, z.string().regex(/^[A-Za-z0-9-]{8,120}$/));
/** One billion riyals in halalas: the database's ceiling for every amount. */
const MOST = 100_000_000_000;
/** Typed in riyals, whole halalas out. */
const amount = z.preprocess((value) => parseAmountToHalalas(posted(value)), z.number().int().min(1).max(MOST));

export const methodInput = z.object({ holder_name: z.preprocess(posted, z.string().min(3).max(120)) });
export const withdrawalInput = z.object({ amount, method_id: uuid, idempotency_key: key });
export const withdrawalIdInput = z.object({ withdrawal_id: uuid });
export const payInput = z.object({ withdrawal_id: uuid, reference });
export const refuseInput = z.object({ withdrawal_id: uuid, reason });
export const methodIdInput = z.object({ method_id: uuid });
export const methodRefusalInput = z.object({ method_id: uuid, reason });

export const refundInput = z.object({ org_id: uuid, kind: z.preprocess(posted, z.enum(refundKinds)), amount, reason, idempotency_key: key });
export const refundDoneInput = z.object({ refund_id: uuid, reference: z.preprocess((value) => posted(value) || null, z.string().min(3).max(120).nullable()) });
export const refundCancelInput = z.object({ refund_id: uuid, reason });

export const fundingVoidInput = z.object({ record_id: uuid, reason });
export const appealIdInput = z.object({ appeal_id: uuid });
export const adjustInput = z.object({ account: uuid, direction: z.preprocess(posted, z.enum(['add', 'take'])), amount, reason, idempotency_key: key });

const DAY_MS = 24 * 60 * 60 * 1000;
/** Riyadh keeps the same offset all year, so a day later is always 24 hours later. */
export const dayAfterIso = (day: string) => new Date(new Date(dayStartIso(day)).getTime() + DAY_MS).toISOString();

/** Two days as typed, both included, as the moments a query takes; null when either is not a day or they are the wrong way round. */
export function spanOf(from: string | null | undefined, to: string | null | undefined): { from: string; to: string } | null {
  if (!isDay(from) || !isDay(to) || from > to) return null;
  return { from: dayStartIso(from), to: dayAfterIso(to) };
}

/** A command that takes nothing. */
export const nothing = z.object({});
