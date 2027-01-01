'use server';

import { revalidatePath } from 'next/cache';
import type { z } from 'zod';
import { fail } from '@/lib/action-helpers';
import type { ActionFailure, ActionResult, FormState } from '@/lib/errors';
import { createClient } from '@/lib/supabase/server';
import { countAttempt, discardUpload } from '@/lib/supabase/system';
import { fieldErrors } from '@/lib/validation/auth';
import * as v from '@/lib/validation/campaigns';
import { plain, runCommand } from './command';
import { CAMPAIGN_BUCKET, isUploadPath } from './file-type';
import { attachUpload, prepareUpload } from './uploads';

/**
 * A campaign's content: files, links, and what clippers see of them. The two upload actions
 * are called by the uploader and answer plainly; the others are forms.
 *
 * There is deliberately no action that deletes an uploaded file by its path: a path named by
 * a browser could be anybody's. What a failed upload leaves behind is swept (upkeep.ts).
 */

/** The uploader's words arrive as whatever a browser sent; the types say only what it should send. */
function check<S extends z.ZodType>(schema: S, input: unknown): { data: z.infer<S> } | { failure: ActionFailure } {
  const result = schema.safeParse(input);
  return result.success ? { data: result.data } : { failure: fail('VALIDATION_FAILED', { fields: fieldErrors(result.error) }) };
}

/**
 * Before a file leaves the browser: a place for it, and the address to send it to. Each
 * file counts against the person's hourly limit, whether or not it then arrives.
 */
export async function prepareUploadAction(input: {
  campaignId: string;
  mime: string;
  size: number;
  kind: string;
  title: string;
}): Promise<ActionResult<{ path: string; uploadUrl: string }>> {
  const parsed = check(v.uploadPrepareInput, input);
  if ('failure' in parsed) return parsed.failure;
  const person = await createClient();
  const { data: session } = await person.auth.getClaims();
  if (!session?.claims.sub) return fail('UNAUTHENTICATED');
  const attempt = await countAttempt('file_upload', session.claims.sub);
  if (!attempt.allowed) return fail('RATE_LIMITED', { retryAfterSeconds: attempt.retryAfterSeconds });
  return prepareUpload(person, parsed.data);
}

/** Once the file is stored: the server looks inside it and, when it is what it should be, adds it to the campaign. */
export async function attachUploadAction(input: { campaignId: string; path: string; kind: string; title: string }): Promise<ActionResult<{ assetId: string }>> {
  const parsed = check(v.uploadAttachInput, input);
  if ('failure' in parsed) return parsed.failure;
  const attached = await attachUpload(await createClient(), parsed.data);
  if (attached.ok) revalidatePath('/[locale]/(panel)', 'layout');
  return attached;
}

export async function addLinkAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.assetLinkInput, ['campaign_id', 'asset_url', 'asset_kind', 'asset_title'], (person, d) =>
      person.rpc('cmd_campaign_add_link', { p_campaign: d.campaign_id, p_url: d.asset_url, p_kind: d.asset_kind, p_title: d.asset_title as string }),
    ),
  );
}

export async function removeAssetAction(_previous: FormState, form: FormData): Promise<FormState> {
  const removed = await runCommand(form, v.assetIdInput, ['asset_id'], (person, d) => person.rpc('cmd_campaign_remove_asset', { p_asset: d.asset_id }));
  if ('failure' in removed) return removed.failure;
  // Where the file was comes from the database's answer, and nothing for a link. The item is
  // gone either way: when its object cannot be deleted now, the sweep finds it later.
  const file = removed.answer as { bucket?: unknown; path?: unknown } | null;
  if (file && file.bucket === CAMPAIGN_BUCKET && typeof file.path === 'string' && isUploadPath(file.path)) await discardUpload(CAMPAIGN_BUCKET, file.path);
  return { ok: true };
}

export async function setAssetVisibilityAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.assetVisibilityInput, ['asset_id', 'visible'], (person, d) =>
      person.rpc('cmd_campaign_set_asset_visibility', { p_asset: d.asset_id, p_visible: d.visible }),
    ),
  );
}

export async function setCoverAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.coverInput, ['campaign_id', 'asset_id', 'cover_allowed_by'], (person, d) =>
      person.rpc('cmd_campaign_set_cover', { p_campaign: d.campaign_id, p_asset: d.asset_id, p_allowed_by: d.cover_allowed_by }),
    ),
  );
}

/** The picture stays in the content; only the public stops seeing it. */
export async function removeCoverAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.coverRemoveInput, ['campaign_id'], (person, d) =>
      // The generated types do not know that these two may be null.
      person.rpc('cmd_campaign_set_cover', { p_campaign: d.campaign_id, p_asset: null as unknown as string, p_allowed_by: null as unknown as string }),
    ),
  );
}
