'use server';

import { fail, fieldsOf, parse, typed } from '@/lib/action-helpers';
import { getSessionContext } from '@/lib/auth/context';
import { plain, runCommand, settled } from '@/lib/campaigns/command';
import type { ActionResult, FormState } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';
import { countAttempt } from '@/lib/supabase/system';
import { fieldErrors } from '@/lib/validation/auth';
import * as v from '@/lib/validation/rewards';
import { checkProof, prepareProof } from './proof';
import { proofRefusals } from './vocabulary';

/**
 * What the agency does with readings, flags and rewards. Same path as every other action
 * (lib/campaigns/command.ts): the form is checked, one command runs under the person's own
 * session, and its outcome becomes a stable code. Who may do what, in which state, and that
 * two people take part, is decided by the command. No amount is worked out here.
 */

/** Before a proof leaves the browser. Each one counts against the person's hourly limit, whether or not it arrives. */
export async function prepareProofAction(input: { clipId: string; mime: string; size: number }): Promise<ActionResult<{ path: string; uploadUrl: string }>> {
  const parsed = v.proofRequestInput.safeParse(input);
  if (!parsed.success) {
    const fields = fieldErrors(parsed.error);
    return fields.mime ? fail('FILE_TYPE_NOT_ALLOWED') : fail('VALIDATION_FAILED', { fields });
  }
  const me = await getSessionContext();
  if (!me) return fail('UNAUTHENTICATED');
  const attempt = await countAttempt('proof_upload', me.user_id);
  if (!attempt.allowed) return fail('RATE_LIMITED', { retryAfterSeconds: attempt.retryAfterSeconds });
  return prepareProof(await createClient(), parsed.data);
}

export async function recordReadingAction(_previous: FormState, form: FormData): Promise<FormState> {
  const parsed = parse(v.readingInput, form, fieldsOf(form, v.readingFields));
  if ('failure' in parsed) return parsed.failure;
  const { clipId, views, capturedAt, path } = parsed.data;
  const person = await createClient();
  const objection = await checkProof(person, clipId, path);
  if (objection !== null) return fail(objection, { values: typed(form) });
  const outcome = settled(form, await person.rpc('cmd_view_reading_record', { p_clip: clipId, p_views: views, p_captured_at: capturedAt, p_path: path }));
  if (!('failure' in outcome)) return { ok: true };
  const { failure } = outcome;
  // The form asks for the moment in two boxes; a refusal of it belongs beside the day.
  if (failure.fields?.captured_at) return { ...failure, fields: { captured_day: 'INVALID' } };
  // A proof that cannot be used again must not be offered again.
  if (proofRefusals.includes(failure.code) && failure.values) delete failure.values.proof;
  return failure;
}

export async function approveReadingAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.readingIdInput, ['snapshot_id'], (person, d) => person.rpc('cmd_view_reading_approve', { p_snapshot: d.snapshotId })));
}

export async function rejectReadingAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.readingRejectInput, ['snapshot_id', 'reason'], (person, d) => person.rpc('cmd_view_reading_reject', { p_snapshot: d.snapshotId, p_note: d.reason })),
  );
}

// ── Flags ────────────────────────────────────────────────────────────────────

export async function raiseFlagAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.flagRaiseInput, v.flagRaiseFields, (person, d) =>
      person.rpc('cmd_fraud_flag_raise', { p_clip: d.clipId, p_signal: d.signal, p_severity: d.severity, p_note: d.reason }),
    ),
  );
}

export async function escalateFlagAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.flagEscalateInput, ['flag_id', 'severity', 'reason'], (person, d) =>
      person.rpc('cmd_fraud_flag_escalate', { p_flag: d.flagId, p_severity: d.severity, p_note: d.reason }),
    ),
  );
}

export async function resolveFlagAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.flagResolveInput, ['flag_id', 'outcome', 'reason'], (person, d) =>
      person.rpc('cmd_fraud_flag_resolve', { p_flag: d.flagId, p_outcome: d.outcome, p_note: d.reason }),
    ),
  );
}

// ── The clip and its reward ──────────────────────────────────────────────────

export async function suspendClipAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.clipReasonInput, ['clip_id', 'reason'], (person, d) => person.rpc('cmd_clip_suspend', { p_clip: d.clipId, p_note: d.reason })));
}

export async function reinstateClipAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.clipReasonInput, ['clip_id', 'reason'], (person, d) => person.rpc('cmd_clip_reinstate', { p_clip: d.clipId, p_note: d.reason })));
}

/**
 * Takes a reward back. A flag is reversed once, so its id is the key that makes a repeated
 * request the same request.
 */
export async function reverseClipAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.reverseInput, v.reverseFields, (person, d) =>
      person.rpc('cmd_clip_reverse', { p_flag: d.flagId, p_reason_code: d.reasonCode, p_note: d.note, p_idempotency_key: `reversal:${d.flagId}` }),
    ),
  );
}
