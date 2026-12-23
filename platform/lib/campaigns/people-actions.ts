'use server';

import type { FormState } from '@/lib/errors';
import { redirect } from '@/lib/i18n/navigation';
import * as v from '@/lib/validation/campaigns';
import { localeOf, plain, runCommand } from './command';

/**
 * The agency's clients and clippers. Same path as every campaign action (command.ts). A
 * client's team is invited and changed with the actions of lib/auth.
 */

// ── Clients ──────────────────────────────────────────────────────────────────

export async function createClientAction(_previous: FormState, form: FormData): Promise<FormState> {
  const created = await runCommand(form, v.clientInput, v.clientFields, (person, d) =>
    person.rpc('cmd_client_create', {
      p_name_ar: d.name_ar,
      p_name_en: d.name_en as string,
      p_commercial_reg: d.commercial_reg as string,
      p_vat_number: d.vat_number as string,
      p_billing_email: d.billing_email as string,
    }),
  );
  if ('failure' in created) return created.failure;
  return redirect({ href: `/admin/clients/${created.answer}?done=created`, locale: await localeOf(form) });
}

export async function updateClientAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.clientUpdateInput, [...v.clientFields, 'org_id'], (person, d) =>
      person.rpc('cmd_client_update', {
        p_org_id: d.org_id,
        p_name_ar: d.name_ar,
        p_name_en: d.name_en as string,
        p_commercial_reg: d.commercial_reg as string,
        p_vat_number: d.vat_number as string,
        p_billing_email: d.billing_email as string,
      }),
    ),
  );
}

/** Puts a client on hold, with the reason, or lifts the hold. */
export async function setClientStatusAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.clientStatusInput, ['org_id', 'status', 'reason'], (person, d) =>
      person.rpc('cmd_client_set_status', { p_org_id: d.org_id, p_status: d.status, p_reason: d.reason as string }),
    ),
  );
}

// ── Clippers ─────────────────────────────────────────────────────────────────

export async function decideApplicationAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.applicationDecisionInput, ['application_id', 'decision', 'reason'], (person, d) =>
      person.rpc('cmd_clipper_decide_application', { p_application: d.application_id, p_decision: d.decision, p_note: d.reason ?? undefined }),
    ),
  );
}

export async function suspendClipperAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.clipperSuspendInput, ['clipper_id', 'reason'], (person, d) =>
      person.rpc('cmd_clipper_suspend', { p_clipper: d.clipper_id, p_reason: d.reason }),
    ),
  );
}

export async function reinstateClipperAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.clipperIdInput, ['clipper_id'], (person, d) => person.rpc('cmd_clipper_reinstate', { p_clipper: d.clipper_id })));
}
