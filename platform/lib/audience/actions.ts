'use server';

import { fail, fieldsOf, parse, typed } from '@/lib/action-helpers';
import { plain, runCommand, settled } from '@/lib/campaigns/command';
import type { PersonClient } from '@/lib/campaigns/uploads';
import type { ErrorCode, FormState } from '@/lib/errors';
import { checkProof } from '@/lib/rewards/proof';
import { proofRefusals } from '@/lib/rewards/vocabulary';
import { createClient } from '@/lib/supabase/server';
import * as v from '@/lib/validation/audience';
import { audienceOf } from './narrow';

/**
 * The proof of a clip's audience (BR-4.7). The file takes the way of a reading's proof
 * (`prepareProofAction`, `checkProof`); who may send and who may judge is the command's to decide.
 */

async function maySend(person: PersonClient, clipId: string): Promise<ErrorCode | null> {
  const { data, error } = await person.rpc('clip_audience', { p_clip: clipId });
  if (error) {
    console.error('audience not readable', error.message);
    return 'INTERNAL';
  }
  const audience = audienceOf(data);
  if (!audience) return 'NOT_FOUND';
  return audience.can_send ? null : 'INVALID_STATE';
}

export async function sendAudienceAction(_previous: FormState, form: FormData): Promise<FormState> {
  const parsed = parse(v.audienceInput, form, fieldsOf(form, ['clip_id', 'proof', 'note']));
  if ('failure' in parsed) return parsed.failure;
  const { clip_id: clipId, proof: path, note } = parsed.data;
  const person = await createClient();
  const objection = await checkProof(person, clipId, path, maySend);
  if (objection !== null) return fail(objection, { values: typed(form) });
  const outcome = settled(form, await person.rpc('cmd_audience_proof_submit', { p_clip: clipId, p_path: path, p_note: note as string }));
  if (!('failure' in outcome)) return { ok: true };
  const { failure } = outcome;
  if (proofRefusals.includes(failure.code) && failure.values) delete failure.values.proof;
  return failure;
}

export async function acceptAudienceAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.audienceAcceptInput, ['proof_id'], (person, d) => person.rpc('cmd_audience_proof_decide', { p_proof: d.proof_id, p_accepted: true, p_note: null as unknown as string })));
}

export async function refuseAudienceAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.audienceRefuseInput, ['proof_id', 'reason'], (person, d) => person.rpc('cmd_audience_proof_decide', { p_proof: d.proof_id, p_accepted: false, p_note: d.reason })));
}
