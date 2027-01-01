'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { fail } from '@/lib/action-helpers';
import { plain, runCommand } from '@/lib/campaigns/command';
import type { FormState } from '@/lib/errors';
import { closeLogin } from '@/lib/supabase/system';
import { isUuid } from '@/lib/validation/campaigns';
import { erasureRequests } from './data';

/** Asking to be erased, and carrying it out (BR §10). What stands in the way is the command's to say. */

const nothing = z.object({});
const requestInput = z.object({ request_id: z.string().refine(isUuid) });

export async function requestErasureAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, nothing, [], (person) => person.rpc('cmd_erasure_request')));
}

export async function cancelErasureAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, nothing, [], (person) => person.rpc('cmd_erasure_cancel')));
}

/** The owner's. The sign-in goes last: if that fails the account is already off, and the list offers it again. */
export async function eraseAccountAction(_previous: FormState, form: FormData): Promise<FormState> {
  const erased = await runCommand(form, requestInput, ['request_id'], (person, d) => person.rpc('cmd_account_erase', { p_request: d.request_id }));
  if ('failure' in erased) return erased.failure;
  await closeLogin(erased.answer);
  return { ok: true };
}

/** Which person it is comes from the owner's own list, never from the form. */
export async function closeLoginAction(_previous: FormState, form: FormData): Promise<FormState> {
  const id = form.get('request_id');
  const request = (await erasureRequests()).find((row) => row.request_id === id && row.status === 'done' && !row.login_closed);
  if (!request) return fail('NOT_FOUND');
  if (!(await closeLogin(request.user_id))) return fail('INTERNAL');
  revalidatePath('/[locale]/(panel)', 'layout');
  return { ok: true };
}
