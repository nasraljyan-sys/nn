import 'server-only';
import { PROOF_BUCKET, isUploadPath, recogniseFileType } from '@/lib/campaigns/file-type';
import type { PersonClient } from '@/lib/campaigns/uploads';
import { failureOf, type ActionResult, type ErrorCode } from '@/lib/errors';
import { attestUpload, discardUpload, readUploadHead } from '@/lib/supabase/system';
import { isUuid } from '@/lib/validation/campaigns';
import { clipRewardDetailOf } from './narrow';
import { isProofType, type ProofType } from './vocabulary';

/**
 * The way in of a reading's proof: the same three steps as a campaign's file
 * (lib/campaigns/uploads.ts), into a bucket of its own. The database gives a place, the
 * browser sends the file there, the server looks inside it; `cmd_view_reading_record` then
 * registers the proof together with its reading, and accepts each place once.
 */

/** A place for the proof, and the address the browser sends it to. Good for one file. */
export async function prepareProof(person: PersonClient, input: { clipId: string; mime: ProofType; size: number }): Promise<ActionResult<{ path: string; uploadUrl: string }>> {
  const { data, error } = await person.rpc('cmd_view_proof_prepare', { p_clip: input.clipId, p_mime: input.mime, p_size: input.size });
  if (error) return { ok: false, ...failureOf(error) };
  const { bucket, path } = (data ?? {}) as { bucket?: unknown; path?: unknown };
  if (bucket !== PROOF_BUCKET || typeof path !== 'string' || !isUploadPath(path)) return { ok: false, code: 'INTERNAL' };
  const { data: signed, error: unsigned } = await person.storage.from(PROOF_BUCKET).createSignedUploadUrl(path);
  if (unsigned || !signed) {
    console.error('proof address not signed', unsigned?.message);
    return { ok: false, code: 'INTERNAL' };
  }
  return { ok: true, data: { path, uploadUrl: signed.signedUrl } };
}

/** Whether this person enters readings of the clip. */
async function mayRecord(person: PersonClient, clipId: string): Promise<ErrorCode | null> {
  const { data, error } = await person.rpc('clip_reward_detail', { p_clip: clipId });
  if (error) {
    console.error('clip not readable', error.message);
    return 'INTERNAL';
  }
  const detail = clipRewardDetailOf(data);
  if (!detail) return 'NOT_FOUND';
  return detail.can.record ? null : 'FORBIDDEN';
}

/**
 * Looks inside a proof that was sent, and says what it is. Null when it may be registered.
 *
 * The path comes back from the browser, so the secret key is used only for someone who may
 * send a proof for this clip (`may`: a reading's, unless told otherwise), and only at a path of this clip. Pointed at another
 * reviewer's upload it records a true statement about it, and the database then refuses the
 * reading. The object is deleted only for a fault of its own — not an accepted type, stored
 * under another, too large — with which nobody could ever register it.
 */
export async function checkProof(person: PersonClient, clipId: string, path: string, may: (person: PersonClient, clipId: string) => Promise<ErrorCode | null> = mayRecord): Promise<ErrorCode | null> {
  if (!isUuid(clipId) || !isUploadPath(path) || !path.startsWith(`${clipId}/`)) return 'UPLOAD_NOT_FOUND';
  const refused = await may(person, clipId);
  if (refused !== null) return refused;
  const upload = await readUploadHead(PROOF_BUCKET, path);
  if (!upload) return 'UPLOAD_NOT_FOUND';
  const type = recogniseFileType(upload.head);
  if (!isProofType(type) || type !== upload.storedType) {
    await discardUpload(PROOF_BUCKET, path);
    return 'FILE_TYPE_NOT_ALLOWED';
  }
  const objection = await attestUpload(PROOF_BUCKET, path, type, upload.size);
  if (objection === 'FILE_TYPE_NOT_ALLOWED' || objection === 'FILE_TOO_LARGE') await discardUpload(PROOF_BUCKET, path);
  return objection;
}
