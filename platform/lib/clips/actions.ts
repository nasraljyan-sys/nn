'use server';

import { fail, fieldsOf, parse, typed } from '@/lib/action-helpers';
import { getSessionContext } from '@/lib/auth/context';
import { localeOf, plain, runCommand, settled } from '@/lib/campaigns/command';
import type { FormState } from '@/lib/errors';
import { redirect } from '@/lib/i18n/navigation';
import { createClient } from '@/lib/supabase/server';
import { countAttempt } from '@/lib/supabase/system';
import * as v from '@/lib/validation/clips';
import { submittedOf } from './narrow';

/**
 * What people do with clips. Same path as every campaign action (lib/campaigns/command.ts):
 * the form is checked, one command runs under the person's own session, and its outcome
 * becomes a stable code. Who may do what, and in which state, is decided by the command.
 *
 * A submitted address is text and stays text: it goes to the database as it was typed. The
 * database reads the platform and the clip's id out of it, and nothing here opens it.
 */

/**
 * Attempts are counted here because the database cannot: a refused command takes its own
 * count back with everything else, so it limits accepted clips only.
 */
export async function submitClipAction(_previous: FormState, form: FormData): Promise<FormState> {
  const parsed = parse(v.clipSubmitInput, form, fieldsOf(form, v.submitFields));
  if ('failure' in parsed) return parsed.failure;
  const me = await getSessionContext();
  if (!me) return fail('UNAUTHENTICATED', { values: typed(form) });
  const attempt = await countAttempt('clip_submit_attempt', me.user_id);
  if (!attempt.allowed) return fail('RATE_LIMITED', { retryAfterSeconds: attempt.retryAfterSeconds, values: typed(form) });
  const person = await createClient();
  const { campaignId, accountId, url } = parsed.data;
  const outcome = settled(form, await person.rpc('cmd_clip_submit', { p_campaign: campaignId, p_social_account: accountId, p_url: url }));
  if ('failure' in outcome) return outcome.failure;
  const submitted = submittedOf(outcome.answer);
  if (!submitted) throw new Error('cmd_clip_submit did not answer with a clip');
  // The id is the database's own; nothing the form carried reaches the address.
  return redirect({ href: `/clipper/clips/${submitted.clip_id}?done=submitted`, locale: await localeOf(form) });
}

export async function resubmitClipAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.clipResubmitInput, v.resubmitFields, (person, d) =>
      person.rpc('cmd_clip_resubmit', { p_clip: d.clipId, p_note: d.note as string }),
    ),
  );
}

// ── The agency ───────────────────────────────────────────────────────────────

export async function startReviewAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.clipIdInput, ['clip_id'], (person, d) => person.rpc('cmd_clip_start_review', { p_clip: d.clipId })));
}

export async function reviewClipAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.clipDecisionInput, v.decisionFields, (person, d) =>
      person.rpc('cmd_clip_review', { p_clip: d.clipId, p_decision: d.decision, p_reason_code: d.reasonCode as string, p_note: d.note as string }),
    ),
  );
}

// ── The client ───────────────────────────────────────────────────────────────

/** An opinion, not a decision: the clip's state does not change (BR-3.7). */
export async function clientOpinionAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.clientOpinionInput, v.decisionFields, (person, d) =>
      person.rpc('cmd_clip_client_review', { p_clip: d.clipId, p_decision: d.decision, p_reason_code: d.reasonCode as string, p_note: d.note as string }),
    ),
  );
}
