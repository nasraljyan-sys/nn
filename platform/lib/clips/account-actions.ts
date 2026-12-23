'use server';

import { plain, runCommand } from '@/lib/campaigns/command';
import type { FormState } from '@/lib/errors';
import * as v from '@/lib/validation/clips';
import { SOCIAL_CONSENT_VERSION } from './vocabulary';

/**
 * A clipper's social accounts, and the agency's manual check of who owns them. Same path as
 * every campaign action (lib/campaigns/command.ts). The profile's address is made by the
 * database from the account's name; nothing here opens it.
 */

// ── The clipper ──────────────────────────────────────────────────────────────

/** Without the ticked consent the form is refused; its moment and the version of its text are kept in the audit log. */
export async function addAccountAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.accountAddInput, v.accountFields, (person, d) =>
      person.rpc('cmd_social_account_add', { p_platform: d.platform, p_handle: d.handle, p_consent_version: SOCIAL_CONSENT_VERSION }),
    ),
  );
}

export async function requestCheckAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.accountIdInput, ['account_id'], (person, d) => person.rpc('cmd_social_account_request_check', { p_account: d.accountId })));
}

export async function removeAccountAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.accountIdInput, ['account_id'], (person, d) => person.rpc('cmd_social_account_remove', { p_account: d.accountId })));
}

// ── The agency ───────────────────────────────────────────────────────────────

export async function checkAccountAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.accountCheckInput, v.checkFields, (person, d) =>
      person.rpc('cmd_social_account_verify', { p_account: d.accountId, p_verified: d.verified, p_note: d.note as string }),
    ),
  );
}
