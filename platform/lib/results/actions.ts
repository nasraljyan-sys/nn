'use server';

import { plain, runCommand } from '@/lib/campaigns/command';
import type { FormState } from '@/lib/errors';
import * as v from '@/lib/validation/appeals';

/**
 * Appeals. Same path as every other action (lib/campaigns/command.ts). Whether the time to
 * appeal is over, who may judge, and what an accepted appeal pays is decided by the command.
 */

export async function openAppealAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.appealInput, ['clip_id', 'body'], (person, d) => person.rpc('cmd_appeal_open', { p_clip: d.clipId, p_body: d.body })));
}

export async function withdrawAppealAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.appealIdInput, ['appeal_id'], (person, d) => person.rpc('cmd_appeal_withdraw', { p_appeal: d.appealId })));
}

export async function decideAppealAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.appealDecisionInput, ['appeal_id', 'outcome', 'reason'], (person, d) =>
      person.rpc('cmd_appeal_decide', { p_appeal: d.appealId, p_outcome: d.outcome, p_note: d.reason }),
    ),
  );
}
