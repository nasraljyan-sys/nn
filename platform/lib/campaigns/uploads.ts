import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { errorCodeOf, failureOf, type ActionResult, type ErrorCode } from '@/lib/errors';
import type { Database } from '@/lib/supabase/database.types';
import { attestUpload, discardUpload, readUploadHead, signDownload } from '@/lib/supabase/system';
import { isUuid } from '@/lib/validation/campaigns';
import { CAMPAIGN_BUCKET, isUploadBucket, isUploadPath, recogniseFileType } from './file-type';
import { takesContent } from './offers';
import type { AcceptedType, AssetKind } from './types';

/**
 * A campaign file's way in and out (SECURITY-PLAN §3.5). The browser sends the file straight
 * to private storage, to an address signed for that one file; the server then looks inside
 * it, and only what it recognised is registered.
 *
 * Every function takes the person's own Supabase client first: what they may do is decided
 * by the database under their session. The secret key appears in four named functions of
 * lib/supabase/system.ts and nowhere else: three on the way in, one on the way out.
 */

export type PersonClient = SupabaseClient<Database>;

const refuse = (code: ErrorCode): { ok: false; code: ErrorCode } => ({ ok: false, code });

const fieldOf = (answer: unknown, name: string): string | null => {
  const value = typeof answer === 'object' && answer !== null ? (answer as Record<string, unknown>)[name] : undefined;
  return typeof value === 'string' ? value : null;
};

/**
 * Step one: a place for the file, and the address the browser sends it to. The database
 * writes the person a ticket for exactly this path; storage asks for that ticket when the
 * address is signed, so both happen in this one call. The address is good for one file.
 */
export async function prepareUpload(
  person: PersonClient,
  input: { campaignId: string; mime: AcceptedType; size: number },
): Promise<ActionResult<{ path: string; uploadUrl: string }>> {
  const { data, error } = await person.rpc('cmd_campaign_prepare_upload', { p_campaign: input.campaignId, p_mime: input.mime, p_size: input.size });
  if (error) return { ok: false, ...failureOf(error) };
  const path = fieldOf(data, 'path');
  if (fieldOf(data, 'bucket') !== CAMPAIGN_BUCKET || path === null || !isUploadPath(path)) return refuse('INTERNAL');
  const { data: signed, error: unsigned } = await person.storage.from(CAMPAIGN_BUCKET).createSignedUploadUrl(path);
  if (unsigned || !signed) {
    console.error('upload address not signed', unsigned?.message);
    return refuse('INTERNAL');
  }
  return { ok: true, data: { path, uploadUrl: signed.signedUrl } };
}

/** The refusals of `cmd_campaign_add_asset` that come after it has found the object to be the caller's own. */
const refusedAfterOwnership: readonly ErrorCode[] = ['TOO_MANY_FILES', 'VALIDATION_FAILED'];

/**
 * Step two, once the file is stored: look inside it, say what it is, register it. The path
 * comes back from the browser and could be anybody's, so the order of the steps and the rule
 * for deleting are what keeps one person from harming another's upload:
 *
 *   - before the database has confirmed whose the object is, it is deleted only for a fault
 *     of its own (no accepted type, stored under another type, larger than its class
 *     allows) — an object nobody could ever register;
 *   - afterwards only on the two refusals the database raises after that check;
 *   - on every other refusal nothing is deleted. What is left is swept later (upkeep.ts).
 *
 * Pointed at somebody else's upload this reads 32 bytes it shows to nobody, records a true
 * statement about them, and is then refused by the database with nothing changed.
 */
export async function attachUpload(
  person: PersonClient,
  input: { campaignId: string; path: string; kind: AssetKind; title: string | null },
): Promise<ActionResult<{ assetId: string }>> {
  const { campaignId, path } = input;

  // 1. A path of this campaign, in the one bucket.
  if (!isUuid(campaignId) || !isUploadPath(path) || !path.startsWith(`${campaignId}/`)) return refuse('VALIDATION_FAILED');

  // 2. Someone who can see the campaign, which still takes content: the secret key is not
  //    used for anybody else.
  const { data: campaign, error: unreadable } = await person.from('campaigns').select('id, status').eq('id', campaignId).maybeSingle();
  if (unreadable) {
    console.error('campaign not readable', unreadable.message);
    return refuse('INTERNAL');
  }
  if (!campaign) return refuse('NOT_FOUND');
  if (!takesContent(campaign.status)) return refuse('INVALID_STATE');

  // 3. What is really there.
  const upload = await readUploadHead(CAMPAIGN_BUCKET, path);
  if (!upload) return refuse('UPLOAD_NOT_FOUND');

  // 4. One of the six types, and the one it was stored as. The browser is not asked again
  //    what the file is, and would not be believed.
  const type = recogniseFileType(upload.head);
  if (type === null || type !== upload.storedType) {
    await discardUpload(CAMPAIGN_BUCKET, path);
    return refuse('FILE_TYPE_NOT_ALLOWED');
  }

  // 5. The server's word for it: the type it recognised and the size storage counted.
  const objection = await attestUpload(CAMPAIGN_BUCKET, path, type, upload.size);
  if (objection !== null) {
    if (objection === 'FILE_TYPE_NOT_ALLOWED' || objection === 'FILE_TOO_LARGE') await discardUpload(CAMPAIGN_BUCKET, path);
    return refuse(objection);
  }

  // 6. The person registers it. The database checks that the object is theirs.
  const { data: assetId, error } = await person.rpc('cmd_campaign_add_asset', {
    p_campaign: campaignId,
    p_path: path,
    p_kind: input.kind,
    p_title: input.title as string,
  });
  if (error) {
    const code = errorCodeOf(error.message);
    if (refusedAfterOwnership.includes(code)) await discardUpload(CAMPAIGN_BUCKET, path);
    return refuse(code);
  }
  return { ok: true, data: { assetId } };
}

/**
 * An address to download a stored file from, good for a minute. Two steps, in this order:
 *
 *   1. `cmd_file_open` under the person's own session: the database decides who may open
 *      the file and writes down that they did;
 *   2. only for what it answered, the server signs the address with the secret key
 *      (`signDownload`), always as a download with a name.
 *
 * Nobody signed in can read the bucket, so there is no other way to a file and no address
 * without a record. The path that is signed is the one the command answered: nothing from
 * the request reaches the secret key but the file's id, and that only through the command.
 */
export async function openFile(person: PersonClient, fileId: string): Promise<ActionResult<{ url: string }>> {
  if (!isUuid(fileId)) return refuse('NOT_FOUND');
  const { data, error } = await person.rpc('cmd_file_open', { p_file: fileId });
  // 42501: called without a session at all, so as a visitor, who may not even ask.
  if (error) return refuse(error.code === '42501' ? 'UNAUTHENTICATED' : errorCodeOf(error.message));
  const bucket = fieldOf(data, 'bucket');
  const path = fieldOf(data, 'path');
  const mime = fieldOf(data, 'mime');
  // Only files of the two upload buckets are stored; anything else is a fault of ours, not a file to hand out.
  if (bucket === null || !isUploadBucket(bucket) || path === null || !isUploadPath(path) || mime === null) return refuse('INTERNAL');
  const url = await signDownload(bucket, path, fieldOf(data, 'title'), mime);
  return url === null ? refuse('INTERNAL') : { ok: true, data: { url } };
}
