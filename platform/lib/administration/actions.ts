'use server';

import { plain, runCommand } from '@/lib/campaigns/command';
import type { FormState } from '@/lib/errors';
import * as v from '@/lib/validation/administration';

/**
 * The agency's administration. Same path as every other action (lib/campaigns/command.ts):
 * who may do it, and whether a value is inside its limits, is decided by the command.
 */

export async function saveSettingAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.settingInput, v.settingFields, (person, d) => person.rpc('cmd_setting_update', { p_key: d.key, p_value: d.value })));
}

export async function saveReasonAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.reasonSaveInput, v.reasonFields, (person, d) =>
      person.rpc('cmd_rejection_reason_save', { p_code: d.code, p_kind: d.kind, p_label_ar: d.label_ar, p_label_en: d.label_en, p_active: d.active, p_sort: d.sort }),
    ),
  );
}

export async function banClipperAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.clipperReasonInput, ['clipper_id', 'reason'], (person, d) => person.rpc('cmd_clipper_ban', { p_clipper: d.clipper_id, p_reason: d.reason })));
}

export async function unbanClipperAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.clipperReasonInput, ['clipper_id', 'reason'], (person, d) => person.rpc('cmd_clipper_unban', { p_clipper: d.clipper_id, p_reason: d.reason })));
}

export async function assignManagerAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.managerInput, ['campaign_id', 'manager'], (person, d) => person.rpc('cmd_campaign_assign_manager', { p_campaign: d.campaign_id, p_manager: d.manager })),
  );
}
