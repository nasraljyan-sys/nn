import { z } from 'zod';
import { platforms } from '@/lib/campaigns/vocabulary';
import type { ReviewDecision } from '@/lib/clips/types';
import { opinionDecisions, reviewDecisions } from '@/lib/clips/vocabulary';
import { choiceParam, isUuid } from './campaigns';

/**
 * Input rules for clips and social accounts, read from a form as lib/validation/campaigns.ts
 * reads it: each field takes what `form.get(name)` gives, text is trimmed, and an empty
 * optional text becomes null. The keys are the form's field names; what comes out is named
 * for the command.
 *
 * What a link or an account name means is not judged here: the database reads both, and a
 * second opinion could only differ from it.
 */

/** Text as posted. A control that is not in the form, or a file, reads as empty. */
const posted = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

const uuid = z.preprocess(posted, z.string().refine(isUuid));
const text = (min: number, max: number) => z.preprocess(posted, z.string().min(min).max(max));
const optionalText = (max: number) => z.preprocess(posted, z.string().max(max)).transform((value) => (value === '' ? null : value));

/** Rules that depend on the decision are read together, by one function. */
const wholeForm = z.record(z.string(), z.unknown());

// ── Clips ────────────────────────────────────────────────────────────────────

export const submitFields = ['campaign_id', 'social_account_id', 'url'] as const;

export const clipSubmitInput = z
  .object({ campaign_id: uuid, social_account_id: uuid, url: text(1, 500) })
  .transform(({ campaign_id, social_account_id, url }) => ({ campaignId: campaign_id, accountId: social_account_id, url }));

export const clipIdInput = z.object({ clip_id: uuid }).transform(({ clip_id }) => ({ clipId: clip_id }));

export const resubmitFields = ['clip_id', 'resubmit_note'] as const;

export const clipResubmitInput = z
  .object({ clip_id: uuid, resubmit_note: optionalText(1000) })
  .transform(({ clip_id, resubmit_note }) => ({ clipId: clip_id, note: resubmit_note }));

export const decisionFields = ['clip_id', 'decision', 'reason_code', 'review_note'] as const;

/**
 * A decision, or the client's opinion. Anything but an acceptance needs a reason from the
 * list and an explanation; an acceptance may carry a note, and its reason is ignored. The
 * reason's code goes to the database as the option holds it: it is checked, never tidied.
 */
const decisionOf = <const L extends readonly ReviewDecision[]>(decisions: L) =>
  wholeForm.transform((form, ctx) => {
    const wrong = (name: (typeof decisionFields)[number]) => {
      ctx.issues.push({ code: 'custom', message: 'INVALID', input: form[name], path: [name] });
    };
    const clipId = posted(form.clip_id);
    const decision = decisions.find((value): value is L[number] => value === posted(form.decision));
    const reasonCode = typeof form.reason_code === 'string' && /^[A-Z][0-9]{1,2}$/.test(form.reason_code) ? form.reason_code : null;
    const note = posted(form.review_note);
    const explained = decision !== undefined && decision !== 'approve';
    if (!isUuid(clipId)) wrong('clip_id');
    if (decision === undefined) wrong('decision');
    if (explained && reasonCode === null) wrong('reason_code');
    if (note.length > 1000 || (explained && note.length < 3)) wrong('review_note');
    if (ctx.issues.length > 0 || decision === undefined) return z.NEVER;
    return { clipId, decision, reasonCode: explained ? reasonCode : null, note: note === '' ? null : note };
  });

export const clipDecisionInput = decisionOf(reviewDecisions);
export const clientOpinionInput = decisionOf(opinionDecisions);

// ── Social accounts ──────────────────────────────────────────────────────────

export const accountFields = ['platform', 'handle', 'account_consent'] as const;

export const accountAddInput = z
  .object({
    platform: z.preprocess(posted, z.enum(platforms)),
    handle: z.preprocess(posted, z.string().min(1).max(200).regex(/^\S*$/)),
    account_consent: z.preprocess(posted, z.literal('on')),
  })
  .transform(({ platform, handle }) => ({ platform, handle }));

export const accountIdInput = z.object({ account_id: uuid }).transform(({ account_id }) => ({ accountId: account_id }));

export const checkFields = ['account_id', 'verdict', 'reason'] as const;

/** The outcome of a manual check. Not passing it needs a note: the clipper reads what to put right. */
export const accountCheckInput = wholeForm.transform((form, ctx) => {
  const wrong = (name: (typeof checkFields)[number]) => {
    ctx.issues.push({ code: 'custom', message: 'INVALID', input: form[name], path: [name] });
  };
  const accountId = posted(form.account_id);
  const verdict = (['verified', 'refused'] as const).find((value) => value === posted(form.verdict));
  const note = posted(form.reason);
  if (!isUuid(accountId)) wrong('account_id');
  if (verdict === undefined) wrong('verdict');
  if (note.length > 500 || (verdict === 'refused' && note.length < 3)) wrong('reason');
  if (ctx.issues.length > 0 || verdict === undefined) return z.NEVER;
  return { accountId, verified: verdict === 'verified', note: note === '' ? null : note };
});

// ── What a page reads from its address ───────────────────────────────────────

/** The filter of a list of clips: one of `allowed` (`clipShows`, or `brandShows` for the client), otherwise undefined. */
export const clipShowParam = choiceParam;
