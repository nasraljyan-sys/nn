'use server';

import { fail, fieldsOf, parse, typed } from '@/lib/action-helpers';
import type { FormState } from '@/lib/errors';
import { redirect } from '@/lib/i18n/navigation';
import { createClient } from '@/lib/supabase/server';
import * as v from '@/lib/validation/campaigns';
import { figureOf, localeOf, plain, runCommand, settled } from './command';

/**
 * The life of a campaign: drafts, review, terms, funding, running it, joining it. Each
 * action checks its form, runs one database command with the person's own session and
 * translates the outcome (`runCommand`). Who may do what, and in which state, is decided by
 * the command; what a page offers is lib/campaigns/offers.ts.
 *
 * No request limit applies here: each command needs a signed-in person, and is refused once
 * the campaign has moved on.
 */

// ── Drafts and review ────────────────────────────────────────────────────────

export async function createDraftAction(_previous: FormState, form: FormData): Promise<FormState> {
  const created = await runCommand(form, v.campaignDraftInput, [...v.draftFields, 'org_id', 'panel'], (person, d) =>
    person.rpc('cmd_campaign_create_draft', {
      p_org_id: d.org_id,
      p_title_ar: d.title_ar,
      p_title_en: d.title_en as string,
      p_objective: d.objective as string,
      p_audience_note: d.audience_note as string,
      p_category: d.category as string,
      p_platforms: d.platforms,
      p_requested_budget: d.requested_budget as number,
    }),
  );
  if ('failure' in created) return created.failure;
  // `panel` is one of two words, checked by the schema: the dashboard the person came from.
  return redirect({ href: `/${created.input.panel}/campaigns/${created.answer}?done=created`, locale: await localeOf(form) });
}

export async function updateDraftAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.campaignDraftUpdateInput, [...v.draftFields, 'campaign_id'], (person, d) =>
      person.rpc('cmd_campaign_update_draft', {
        p_campaign: d.campaign_id,
        p_title_ar: d.title_ar,
        p_title_en: d.title_en as string,
        p_objective: d.objective as string,
        p_audience_note: d.audience_note as string,
        p_category: d.category as string,
        p_platforms: d.platforms,
        p_requested_budget: d.requested_budget as number,
      }),
    ),
  );
}

export async function submitCampaignAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.campaignIdInput, ['campaign_id'], (person, d) => person.rpc('cmd_campaign_submit', { p_campaign: d.campaign_id })));
}

export async function returnCampaignAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.reasonInput, ['campaign_id', 'reason'], (person, d) =>
      person.rpc('cmd_campaign_return', { p_campaign: d.campaign_id, p_note: d.reason }),
    ),
  );
}

// ── Terms, instructions, approval ────────────────────────────────────────────

export async function setTermsAction(_previous: FormState<{ fee_amount: number }>, form: FormData): Promise<FormState<{ fee_amount: number }>> {
  const set = await runCommand(form, v.termsInput, v.termsFields, (person, d) =>
    person.rpc('cmd_campaign_set_terms', { p_campaign: d.campaign_id, p_terms: v.termsPayload(d) }),
  );
  return 'failure' in set ? set.failure : { ok: true, data: { fee_amount: figureOf(set.answer, 'fee_amount') } };
}

/**
 * A new version of the instructions. What the form may carry depends on where the campaign
 * stands: the text alone during review; afterwards a note is required and the version may
 * change the prices its pricing model uses. Both are read from the database, never posted.
 */
export async function publishInstructionsAction(_previous: FormState<{ version: number }>, form: FormData): Promise<FormState<{ version: number }>> {
  const which = parse(v.campaignIdInput, form, fieldsOf(form, ['campaign_id']));
  if ('failure' in which) return which.failure;
  const supabase = await createClient();
  const { data: campaign, error } = await supabase.from('campaigns').select('status, pricing_model').eq('id', which.data.campaign_id).maybeSingle();
  if (error) {
    console.error('campaign not readable', error.message);
    return fail('INTERNAL', { values: typed(form) });
  }
  if (!campaign) return fail('NOT_FOUND', { values: typed(form) });

  const input = fieldsOf(form, v.instructionsFields);
  const publish = (d: { campaign_id: string; body_ar: string; body_en: string | null; hashtags: string[]; disclosure: boolean; change_note: string | null }, changes: object) =>
    supabase.rpc('cmd_campaign_publish_terms', {
      p_campaign: d.campaign_id,
      p_body_ar: d.body_ar,
      p_body_en: d.body_en as string,
      p_requirements: v.requirementsPayload(d),
      p_change_note: d.change_note ?? undefined,
      p_changes: { ...changes },
    });

  let published;
  if (campaign.status === 'in_review') {
    const parsed = parse(v.instructionsFirstInput, form, input);
    if ('failure' in parsed) return parsed.failure;
    published = settled(form, await publish(parsed.data, {}));
  } else {
    // A campaign that has left review has its pricing model; a draft may have none.
    if (campaign.status === 'draft' || campaign.pricing_model === null) return fail('INVALID_STATE', { values: typed(form) });
    const parsed = parse(v.instructionsNextInput(campaign.pricing_model), form, input);
    if ('failure' in parsed) return parsed.failure;
    published = settled(form, await publish(parsed.data, v.changesPayload(parsed.data, campaign.pricing_model)));
  }
  return 'failure' in published ? published.failure : { ok: true, data: { version: published.answer } };
}

export async function approveCampaignAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.campaignIdInput, ['campaign_id'], (person, d) => person.rpc('cmd_campaign_approve', { p_campaign: d.campaign_id })));
}

// ── Funding ──────────────────────────────────────────────────────────────────

/**
 * Records a simulated payment: the only method the screens offer (D7), whatever the form
 * says. The key was made by the page, so sending the form twice records one payment.
 */
export async function recordFundingAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.fundingRecordInput, ['campaign_id', 'amount', 'idempotency_key'], (person, d) =>
      person.rpc('cmd_funding_record', {
        p_campaign: d.campaign_id,
        p_amount: d.amount,
        p_method: 'simulated',
        p_provider_ref: null as unknown as string,
        p_idempotency_key: d.idempotency_key,
      }),
    ),
  );
}

/** Confirming twice is answered like confirming once: the campaign is funded a single time. */
export async function confirmFundingAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.campaignIdInput, ['campaign_id'], (person, d) => person.rpc('cmd_funding_confirm', { p_campaign: d.campaign_id })));
}

export async function settleCampaignAction(_previous: FormState<{ returned_to_client: number }>, form: FormData): Promise<FormState<{ returned_to_client: number }>> {
  const done = await runCommand(form, v.campaignIdInput, ['campaign_id'], (person, d) => person.rpc('cmd_campaign_settle', { p_campaign: d.campaign_id }));
  return 'failure' in done ? done.failure : { ok: true, data: { returned_to_client: figureOf(done.answer, 'returned_to_client') } };
}

// ── Running a campaign ───────────────────────────────────────────────────────

export async function activateCampaignAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.campaignIdInput, ['campaign_id'], (person, d) => person.rpc('cmd_campaign_activate', { p_campaign: d.campaign_id })));
}

export async function pauseCampaignAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.reasonInput, ['campaign_id', 'reason'], (person, d) =>
      person.rpc('cmd_campaign_pause', { p_campaign: d.campaign_id, p_reason: d.reason }),
    ),
  );
}

export async function resumeCampaignAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.campaignIdInput, ['campaign_id'], (person, d) => person.rpc('cmd_campaign_resume', { p_campaign: d.campaign_id })));
}

/** The client asks; the agency answers by pausing, or by dismissing the request. */
export async function requestPauseAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.reasonInput, ['campaign_id', 'reason'], (person, d) =>
      person.rpc('cmd_campaign_request_pause', { p_campaign: d.campaign_id, p_reason: d.reason }),
    ),
  );
}

export async function dismissPauseRequestAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.campaignIdInput, ['campaign_id'], (person, d) => person.rpc('cmd_campaign_dismiss_pause_request', { p_campaign: d.campaign_id })),
  );
}

export async function completeCampaignAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.campaignIdInput, ['campaign_id'], (person, d) => person.rpc('cmd_campaign_complete', { p_campaign: d.campaign_id })));
}

export async function cancelCampaignAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.reasonInput, ['campaign_id', 'reason'], (person, d) =>
      person.rpc('cmd_campaign_cancel', { p_campaign: d.campaign_id, p_reason: d.reason }),
    ),
  );
}

// ── Clippers in a campaign ───────────────────────────────────────────────────

/** Joining, and accepting a newer version: the version accepted is the one the page showed (BR-8.2). */
export async function joinCampaignAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.joinInput, ['campaign_id', 'terms_version', 'accept_terms'], (person, d) =>
      person.rpc('cmd_campaign_join', { p_campaign: d.campaign_id, p_terms_version: d.terms_version }),
    ),
  );
}

export async function leaveCampaignAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(await runCommand(form, v.campaignIdInput, ['campaign_id'], (person, d) => person.rpc('cmd_campaign_leave', { p_campaign: d.campaign_id })));
}

export async function removeParticipantAction(_previous: FormState, form: FormData): Promise<FormState> {
  return plain(
    await runCommand(form, v.participantRemovalInput, ['campaign_id', 'clipper_id', 'reason'], (person, d) =>
      person.rpc('cmd_campaign_remove_participant', { p_campaign: d.campaign_id, p_clipper: d.clipper_id, p_reason: d.reason }),
    ),
  );
}
