import { z } from 'zod';
import type { CampaignStatus, FeeModel, FeeType, Platform, PricingModel } from '@/lib/campaigns/types';
import {
  acceptedTypes,
  assetKinds,
  campaignStatuses,
  clientStatuses,
  feeTypes,
  platforms,
  pricingModels,
} from '@/lib/campaigns/vocabulary';
import { dayEndIso, dayStartIso, isDay, todayInRiyadh } from '@/lib/dates';
import { parseAmountToHalalas } from '@/lib/money';
import { email } from './auth';
import { httpUrl } from './site';

/**
 * Input rules for the campaign screens. The database commands check the same things again
 * and answer VALIDATION_FAILED without saying which field: the form repeats the limits here
 * so that the person learns which field is wrong (its sentence is `fieldErrors.<name>`).
 *
 * How the schemas read a form:
 * - every field takes what `form.get(name)` gives — text, or null when the control is not in
 *   the form (`fieldsOf` in lib/action-helpers.ts collects them by name);
 * - text is trimmed, and an empty optional text becomes null;
 * - an amount is typed in riyals and comes out in whole halalas; a day is `YYYY-MM-DD`;
 * - a checkbox is true when it was ticked, false when the form does not carry it.
 * The keys are the form's field names and nothing else: a failure names the field by its key.
 */

// ── Reading one field ────────────────────────────────────────────────────────

/** Text as posted. A control that is not in the form, or a file, reads as empty. */
const posted = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

/** A checkbox posts its value ("on" unless the control says otherwise) only when ticked. */
const ticked = (value: unknown): boolean => !['', '0', 'false', 'off'].includes(posted(value));

/** One billion riyals in halalas: the database's ceiling for every amount. */
export const MAX_AMOUNT = 100_000_000_000;

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** An id as the database writes one. A page checks it before any loader, so a made-up address is a plain "not found". */
export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && uuidPattern.test(value);
}

/** Riyals as typed → halalas between `min` and the ceiling, or null. Never rounds. */
function amountOf(text: string, min: number): number | null {
  const halalas = parseAmountToHalalas(text);
  return halalas !== null && halalas >= min && halalas <= MAX_AMOUNT ? halalas : null;
}

/**
 * A number with at most two decimals, in hundredths (`12.5` → 1250). It is read the way
 * amounts are, so the same digits and separators are understood in every numeric field.
 */
const hundredthsOf = (text: string): number | null => parseAmountToHalalas(text);

/** A percentage from 0 to 100 with at most two decimals, or null. With `aboveZero`, 0 is refused too. */
function percentOf(text: string, aboveZero = false): number | null {
  const hundredths = hundredthsOf(text);
  if (hundredths === null || hundredths > 100 * 100 || (aboveZero && hundredths === 0)) return null;
  return hundredths / 100;
}

/** A whole number between `min` and `max`, or null. */
function wholeOf(text: string, min: number, max: number = Number.MAX_SAFE_INTEGER): number | null {
  const hundredths = hundredthsOf(text);
  if (hundredths === null || hundredths % 100 !== 0) return null;
  const value = hundredths / 100;
  return value >= min && value <= max ? value : null;
}

const uuid = z.preprocess(posted, z.string().regex(uuidPattern));
const text = (min: number, max: number) => z.preprocess(posted, z.string().min(min).max(max));
const optionalText = (max: number) => z.preprocess(posted, z.string().max(max)).transform((value) => (value === '' ? null : value));
const reason = text(3, 1000);
const checkbox = z.preprocess(ticked, z.boolean());

/** A field whose text is turned into something else, or refused. */
const read = <T>(convert: (text: string) => T | null) =>
  z.preprocess(posted, z.string()).transform((value, ctx) => {
    const result = convert(value);
    if (result === null) {
      ctx.issues.push({ code: 'custom', message: 'INVALID', input: value });
      return z.NEVER;
    }
    return result;
  });

/** The same, where an empty field is allowed and reads as null. */
const readOptional = <T>(convert: (text: string) => T | null) =>
  z.preprocess(posted, z.string()).transform((value, ctx) => {
    if (value === '') return null;
    const result = convert(value);
    if (result === null) {
      ctx.issues.push({ code: 'custom', message: 'INVALID', input: value });
      return z.NEVER;
    }
    return result;
  });

const amount = read((value) => amountOf(value, 1));
const optionalAmount = readOptional((value) => amountOf(value, 1));
const assetKind = z.preprocess(posted, z.enum(assetKinds));
const assetTitle = optionalText(160);

/** A form whose rules reach across fields is read whole, by one function (see `termsInput`). */
const wholeForm = z.record(z.string(), z.unknown());

/** Several values posted under one name, one value posted alone, or a list joined with commas. */
const listOf = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value.map((item) => (typeof item === 'string' ? item.trim() : item));
  return posted(value) === '' ? [] : posted(value).split(',').map((item) => item.trim());
};
const platformList = z
  .preprocess(listOf, z.array(z.enum(platforms)).min(1))
  .transform((list): Platform[] => platforms.filter((platform) => list.includes(platform)));

// ── Drafts ───────────────────────────────────────────────────────────────────

/** The seven fields a draft holds; an update replaces all seven. */
export const draftFields = ['title_ar', 'title_en', 'objective', 'audience_note', 'category', 'platforms', 'requested_budget'] as const;

const draftRules = {
  title_ar: text(1, 160),
  title_en: optionalText(160),
  objective: optionalText(2000),
  audience_note: optionalText(1000),
  category: optionalText(60),
  platforms: platformList,
  requested_budget: optionalAmount,
};

/** A new campaign. `panel` is the dashboard the person came from, and so where they go next. */
export const campaignDraftInput = z.object({
  org_id: uuid,
  ...draftRules,
  panel: z.preprocess(posted, z.enum(['brand', 'admin'])),
});

export const campaignDraftUpdateInput = z.object({ campaign_id: uuid, ...draftRules });

// ── One campaign, with or without a reason ───────────────────────────────────

export const campaignIdInput = z.object({ campaign_id: uuid });

/** Returning, pausing, asking for a pause, cancelling: each needs its reason in words. */
export const reasonInput = z.object({ campaign_id: uuid, reason });

// ── Content ──────────────────────────────────────────────────────────────────

export const assetLinkInput = z.object({
  campaign_id: uuid,
  asset_url: z.preprocess(posted, httpUrl),
  asset_kind: assetKind,
  asset_title: assetTitle,
});

/** The uploader calls with `kind` and `title`; a failure names them as the link form does. */
const uploaderInput = (value: unknown): Record<string, unknown> => {
  const { kind, title, ...rest } = typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  return { ...rest, asset_kind: kind, asset_title: title };
};

/**
 * What the uploader sends before a file leaves the browser. The kind and the title are
 * checked here already, so that nothing is uploaded for a kind or a title that would be
 * refused afterwards.
 */
export const uploadPrepareInput = z
  .preprocess(
    uploaderInput,
    z.object({
      campaignId: uuid,
      mime: z.enum(acceptedTypes),
      size: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
      asset_kind: assetKind,
      asset_title: assetTitle,
    }),
  )
  .transform(({ asset_kind, asset_title, ...rest }) => ({ ...rest, kind: asset_kind, title: asset_title }));

/**
 * What the uploader sends once the file is stored. No type and no size: the server reads
 * both from the stored object. The path must be one the campaign's own uploads can have:
 * `<campaign id>/<id>`, in lower case.
 */
export const uploadAttachInput = z
  .preprocess(
    uploaderInput,
    z
      .object({ campaignId: uuid, path: z.string().max(80), asset_kind: assetKind, asset_title: assetTitle })
      // A campaign id that is wrong is named on its own: there is no path to compare with it.
      .refine(({ campaignId, path }) => !uuidPattern.test(campaignId) || (path.startsWith(`${campaignId}/`) && uuidPattern.test(path.slice(campaignId.length + 1))), {
        path: ['path'],
      }),
  )
  .transform(({ asset_kind, asset_title, ...rest }) => ({ ...rest, kind: asset_kind, title: asset_title }));

export const assetIdInput = z.object({ asset_id: uuid });

export const assetVisibilityInput = z.object({
  asset_id: uuid,
  visible: z.preprocess(posted, z.enum(['1', '0'])).transform((value) => value === '1'),
});

/** A picture of the content as the campaign's cover in public, with the name of who allowed it. */
export const coverInput = z.object({ campaign_id: uuid, asset_id: uuid, cover_allowed_by: text(1, 120) });
export const coverRemoveInput = z.object({ campaign_id: uuid });

// ── Commercial terms ─────────────────────────────────────────────────────────

export const termsFields = [
  'campaign_id',
  'pricing_model',
  'rate_per_1000',
  'fixed_reward',
  'rewards_budget',
  'fee_type',
  'fee_percent',
  'fee_fixed',
  'fee_minimum',
  'min_views',
  'clip_cap',
  'clipper_cap',
  'starts_on',
  'ends_on',
  'review_reserve_pct',
  'close_submissions_pct',
  'earning_window_days',
  'hold_days',
  'client_can_review',
  'audience_rule',
] as const;
type TermsField = (typeof termsFields)[number];

/** The commercial terms as the form gives them, checked. Amounts are halalas, days are Riyadh days. */
export interface TermsInput {
  campaign_id: string;
  pricing_model: PricingModel;
  /** Null when the pricing model does not use it. */
  rate_per_1000: number | null;
  fixed_reward: number | null;
  rewards_budget: number;
  fee_type: FeeType;
  /** Null when the fee type does not use it. */
  fee_percent: number | null;
  fee_fixed: number | null;
  fee_minimum: number | null;
  min_views: number;
  /** Null: no cap. */
  clip_cap: number | null;
  clipper_cap: number | null;
  starts_on: string;
  ends_on: string;
  review_reserve_pct: number;
  close_submissions_pct: number;
  earning_window_days: number;
  hold_days: number;
  client_can_review: boolean;
  audience_rule: string | null;
}

/**
 * The commercial terms. Several rules reach across fields — a price is needed only by the
 * pricing models that use it, the fee's figures depend on its type, the end day on the
 * start day — so the form is read whole and every wrong field is named in one pass.
 * A field the chosen model or fee type does not use is not read at all, whatever it holds.
 */
export const termsInput = wholeForm.transform((form, ctx): TermsInput => {
  const wrong = (name: TermsField) => {
    ctx.issues.push({ code: 'custom', message: 'INVALID', input: form[name], path: [name] });
  };
  /** Reads one field; a refusal names the field and answers null. */
  const take = <T>(name: TermsField, convert: (text: string) => T | null): T | null => {
    const value = convert(posted(form[name]));
    if (value === null) wrong(name);
    return value;
  };
  const optional = <T>(name: TermsField, convert: (text: string) => T | null): T | null =>
    posted(form[name]) === '' ? null : take(name, convert);
  const choice = <const L extends readonly string[]>(name: TermsField, list: L): L[number] | null =>
    take(name, (value) => (list.includes(value) ? (value as L[number]) : null));

  const campaignId = take('campaign_id', (value) => (isUuid(value) ? value : null));
  const pricingModel = choice('pricing_model', pricingModels);
  const rate = pricingModel === 'cpm' || pricingModel === 'hybrid' ? take('rate_per_1000', (value) => amountOf(value, 1)) : null;
  const fixed = pricingModel === 'fixed' || pricingModel === 'hybrid' ? take('fixed_reward', (value) => amountOf(value, 1)) : null;
  const budget = take('rewards_budget', (value) => amountOf(value, 1));

  const feeType = choice('fee_type', feeTypes);
  const feePercent = feeType === 'percent' || feeType === 'percent_min' ? take('fee_percent', (value) => percentOf(value)) : null;
  const feeFixed = feeType === 'fixed' ? take('fee_fixed', (value) => amountOf(value, 0)) : null;
  const feeMinimum = feeType === 'percent_min' ? take('fee_minimum', (value) => amountOf(value, 0)) : null;

  const minViews = take('min_views', (value) => wholeOf(value, 0));
  const clipCap = optional('clip_cap', (value) => amountOf(value, 1));
  const clipperCap = optional('clipper_cap', (value) => amountOf(value, 1));

  const startsOn = take('starts_on', (value) => (isDay(value) ? value : null));
  const endsOn = take('ends_on', (value) => (isDay(value) ? value : null));
  // Days compare as text. The end day may be the start day, and may be today, but not earlier.
  if (endsOn !== null && ((startsOn !== null && endsOn < startsOn) || endsOn < todayInRiyadh())) wrong('ends_on');

  const reserve = take('review_reserve_pct', (value) => percentOf(value));
  const close = take('close_submissions_pct', (value) => percentOf(value, true));
  const earningWindow = take('earning_window_days', (value) => wholeOf(value, 1, 365));
  const hold = take('hold_days', (value) => wholeOf(value, 0, 90));
  const audienceRule = optional('audience_rule', (value) => (value.length <= 500 ? value : null));

  if (
    ctx.issues.length > 0 ||
    campaignId === null ||
    pricingModel === null ||
    budget === null ||
    feeType === null ||
    minViews === null ||
    startsOn === null ||
    endsOn === null ||
    reserve === null ||
    close === null ||
    earningWindow === null ||
    hold === null
  ) {
    return z.NEVER;
  }
  return {
    campaign_id: campaignId,
    pricing_model: pricingModel,
    rate_per_1000: rate,
    fixed_reward: fixed,
    rewards_budget: budget,
    fee_type: feeType,
    fee_percent: feePercent,
    fee_fixed: feeFixed,
    fee_minimum: feeMinimum,
    min_views: minViews,
    clip_cap: clipCap,
    clipper_cap: clipperCap,
    starts_on: startsOn,
    ends_on: endsOn,
    review_reserve_pct: reserve,
    close_submissions_pct: close,
    earning_window_days: earningWindow,
    hold_days: hold,
    client_can_review: ticked(form.client_can_review),
    audience_rule: audienceRule,
  };
});

/** The fee model as the database stores it, from the fee fields of the form. */
function feeModelFrom(terms: Pick<TermsInput, 'fee_type' | 'fee_percent' | 'fee_fixed' | 'fee_minimum'>): FeeModel {
  if (terms.fee_type === 'fixed') return { type: 'fixed', amount: terms.fee_fixed ?? 0 };
  if (terms.fee_type === 'percent_min') return { type: 'percent_min', percent: terms.fee_percent ?? 0, minimum: terms.fee_minimum ?? 0 };
  return { type: 'percent', percent: terms.fee_percent ?? 0 };
}

/**
 * The object `cmd_campaign_set_terms` takes, with every key present. A chosen day is a
 * Riyadh day: the campaign starts at its first moment and ends at its last second.
 */
export function termsPayload(terms: TermsInput) {
  return {
    pricing_model: terms.pricing_model,
    rate_per_1000: terms.rate_per_1000,
    fixed_reward: terms.fixed_reward,
    rewards_budget: terms.rewards_budget,
    fee_model: feeModelFrom(terms),
    min_views: terms.min_views,
    clip_cap: terms.clip_cap,
    clipper_cap: terms.clipper_cap,
    starts_at: dayStartIso(terms.starts_on),
    ends_at: dayEndIso(terms.ends_on),
    review_reserve_pct: terms.review_reserve_pct,
    close_submissions_pct: terms.close_submissions_pct,
    earning_window_days: terms.earning_window_days,
    hold_days: terms.hold_days,
    client_can_review: terms.client_can_review,
    audience_rule: terms.audience_rule ?? '',
  };
}

// ── Instructions ─────────────────────────────────────────────────────────────

export const instructionsFields = [
  'campaign_id',
  'body_ar',
  'body_en',
  'hashtags',
  'disclosure',
  'change_note',
  'rate_per_1000',
  'fixed_reward',
  'min_views',
  'clip_cap',
  'clipper_cap',
] as const;

/**
 * Hashtags typed in one field, separated by spaces or commas (the Arabic comma too, written
 * as an escape so that this file holds no Arabic text). A leading # is dropped: the
 * database keeps the words as given. At most 10, each 1 to 60 characters.
 */
function hashtagsOf(value: string): string[] | null {
  const tags = [...new Set(value.split(/[\s,\u060c]+/).map((tag) => tag.replace(/^#+/, '')).filter((tag) => tag !== ''))];
  return tags.length <= 10 && tags.every((tag) => tag.length <= 60) ? tags : null;
}

const instructionRules = {
  campaign_id: uuid,
  body_ar: text(10, 8000),
  body_en: optionalText(8000),
  hashtags: read(hashtagsOf),
  disclosure: checkbox,
};

/** A version published while the campaign is in review: the text only. Prices are set with the terms. */
export const instructionsFirstInput = z.object({ ...instructionRules, change_note: optionalText(1000) });

/**
 * A version published after approval: the note is required, and the version may change the
 * prices and limits. Called with the campaign's pricing model — read from the database,
 * never from the form. The price that model does not use is not read at all; the one it
 * uses must hold an amount when the form posts it, and stays as it is (undefined) when the
 * form does not carry the field. An empty cap removes the cap.
 */
export function instructionsNextInput(pricingModel: PricingModel) {
  const price = (used: boolean) =>
    z
      .unknown()
      .transform((value, ctx): number | undefined => {
        if (!used || typeof value !== 'string') return undefined;
        const halalas = amountOf(value.trim(), 1);
        if (halalas === null) {
          ctx.issues.push({ code: 'custom', message: 'INVALID', input: value });
          return z.NEVER;
        }
        return halalas;
      })
      .optional();
  return z.object({
    ...instructionRules,
    change_note: reason,
    rate_per_1000: price(pricingModel !== 'fixed'),
    fixed_reward: price(pricingModel !== 'cpm'),
    min_views: read((value) => wholeOf(value, 0)),
    clip_cap: optionalAmount,
    clipper_cap: optionalAmount,
  });
}

/** `p_requirements` of `cmd_campaign_publish_terms`. */
export function requirementsPayload(parsed: { hashtags: string[]; disclosure: boolean }) {
  return { hashtags: parsed.hashtags, disclosure: parsed.disclosure };
}

/**
 * `p_changes` of `cmd_campaign_publish_terms` after approval: only the keys the pricing
 * model allows. A price that was not posted is left out and keeps its value; a cap of null
 * removes the cap.
 */
export function changesPayload(
  parsed: { rate_per_1000?: number | undefined; fixed_reward?: number | undefined; min_views: number; clip_cap: number | null; clipper_cap: number | null },
  pricingModel: PricingModel,
) {
  const changes: { rate_per_1000?: number; fixed_reward?: number; min_views: number; clip_cap: number | null; clipper_cap: number | null } = {
    min_views: parsed.min_views,
    clip_cap: parsed.clip_cap,
    clipper_cap: parsed.clipper_cap,
  };
  if (pricingModel !== 'fixed' && parsed.rate_per_1000 !== undefined) changes.rate_per_1000 = parsed.rate_per_1000;
  if (pricingModel !== 'cpm' && parsed.fixed_reward !== undefined) changes.fixed_reward = parsed.fixed_reward;
  return changes;
}

// ── Funding, participants, joining ───────────────────────────────────────────

export const fundingRecordInput = z.object({
  campaign_id: uuid,
  amount,
  // Made by the page and kept by the form: a retry after a refusal repeats it, so nothing is recorded twice.
  idempotency_key: z.preprocess(posted, z.string().regex(/^[A-Za-z0-9-]{8,120}$/)),
});

export const participantRemovalInput = z.object({ campaign_id: uuid, clipper_id: uuid, reason });

/** Joining, or accepting a new version: the version is the one the page showed, and the box must be ticked. */
export const joinInput = z.object({
  campaign_id: uuid,
  terms_version: read((value) => wholeOf(value, 1, 2_147_483_647)),
  accept_terms: z.preprocess(ticked, z.literal(true)),
});

// ── Clients and clippers ─────────────────────────────────────────────────────

export const clientFields = ['name_ar', 'name_en', 'commercial_reg', 'vat_number', 'billing_email'] as const;

const clientRules = {
  name_ar: text(1, 160),
  name_en: optionalText(160),
  commercial_reg: optionalText(40),
  vat_number: optionalText(40),
  billing_email: z.preprocess(posted, z.union([z.literal(''), email])).transform((value) => (value === '' ? null : value)),
};

export const clientInput = z.object(clientRules);
export const clientUpdateInput = z.object({ org_id: uuid, ...clientRules });

/** A reason that is needed on one side of a decision only; on the other it may be given, and is kept. */
const reasonFits = (why: string, required: boolean): boolean => why.length <= 1000 && (!required || why.length >= 3);

/** Putting a client on hold needs the reason in words; lifting the hold does not. */
export const clientStatusInput = wholeForm.transform((form, ctx) => {
  const wrong = (name: 'org_id' | 'status' | 'reason') => {
    ctx.issues.push({ code: 'custom', message: 'INVALID', input: form[name], path: [name] });
  };
  const orgId = posted(form.org_id);
  const status = clientStatuses.find((value) => value === posted(form.status));
  const why = posted(form.reason);
  if (!isUuid(orgId)) wrong('org_id');
  if (status === undefined) wrong('status');
  if (!reasonFits(why, status === 'suspended')) wrong('reason');
  if (ctx.issues.length > 0 || status === undefined) return z.NEVER;
  return { org_id: orgId, status, reason: why === '' ? null : why };
});

const applicationDecisions = ['approved', 'rejected'] as const;

/** Not accepting an application needs the reason in words: the applicant reads it. */
export const applicationDecisionInput = wholeForm.transform((form, ctx) => {
  const wrong = (name: 'application_id' | 'decision' | 'reason') => {
    ctx.issues.push({ code: 'custom', message: 'INVALID', input: form[name], path: [name] });
  };
  const applicationId = posted(form.application_id);
  const decision = applicationDecisions.find((value) => value === posted(form.decision));
  const why = posted(form.reason);
  if (!isUuid(applicationId)) wrong('application_id');
  if (decision === undefined) wrong('decision');
  if (!reasonFits(why, decision === 'rejected')) wrong('reason');
  if (ctx.issues.length > 0 || decision === undefined) return z.NEVER;
  return { application_id: applicationId, decision, reason: why === '' ? null : why };
});

export const clipperSuspendInput = z.object({ clipper_id: uuid, reason });
export const clipperIdInput = z.object({ clipper_id: uuid });

// ── What a page reads from its address ───────────────────────────────────────

type Param = string | string[] | undefined;
const single = (value: Param): string => (Array.isArray(value) ? (value[0] ?? '') : (value ?? ''));

/** The page of a list: a whole number from 1, and 1 for anything else. */
export function pageParam(value: Param): number {
  const page = single(value);
  return /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1;
}

/** The value when it is one of `allowed`; otherwise undefined, which a page reads as "no filter". */
export function choiceParam<const L extends readonly string[]>(value: Param, allowed: L): L[number] | undefined {
  const chosen = single(value);
  return allowed.includes(chosen) ? (chosen as L[number]) : undefined;
}

export const statusParam = (value: Param): CampaignStatus | undefined => choiceParam(value, campaignStatuses);
export const platformParam = (value: Param): Platform | undefined => choiceParam(value, platforms);
