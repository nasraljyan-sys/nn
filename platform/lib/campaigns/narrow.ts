import type { Database } from '@/lib/supabase/database.types';
import type {
  ActivityKey,
  Application,
  ApplicationAnswers,
  CampaignRow,
  ClipperCampaign,
  ClipperTerms,
  ContentItem,
  FeeModel,
  Funding,
  FundingDue,
  Requirements,
  TermsVersion,
  TimelineEntry,
  TimelineKind,
  UploadRules,
} from './types';
import {
  applicationStatuses,
  assetKinds,
  campaignStatuses,
  completionReasons,
  platforms,
  sides,
  timelineKinds,
  vatBases,
} from './vocabulary';

/**
 * Small checks that turn what the database answers into the shapes of types.ts. A `jsonb`
 * column and a JSON answer arrive untyped, and the generated types call every column of a
 * reader function non-null: these functions look at the value instead of trusting a cast.
 * A value that is not what was expected reads as null (or as the neutral word given).
 *
 * Pure: the loaders of lib/campaigns use them, and so may a test.
 */

type Tables = Database['public']['Tables'];
type Views = Database['public']['Views'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const textOrNull = (value: unknown): string | null => (typeof value === 'string' && value !== '' ? value : null);
const booleanOrNull = (value: unknown): boolean | null => (typeof value === 'boolean' ? value : null);

/** A whole number. The database writes amounts and counts as JSON numbers. */
const wholeOrNull = (value: unknown): number | null => (typeof value === 'number' && Number.isSafeInteger(value) ? value : null);

/** A number, also when it was stored as text: the fee model is kept exactly as it was sent. */
function numberOrNull(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && /^\d{1,15}(\.\d{1,6})?$/.test(value)) return Number(value);
  return null;
}

/** The value when it is one of the list, otherwise null. */
export function oneOf<const L extends readonly string[]>(list: L, value: unknown): L[number] | null {
  return typeof value === 'string' && list.includes(value) ? (value as L[number]) : null;
}

/** `campaigns.fee_model`: one of the three shapes, or null. */
export function feeModelOf(value: unknown): FeeModel | null {
  if (!isRecord(value)) return null;
  const percent = numberOrNull(value.percent);
  const amount = numberOrNull(value.amount);
  const minimum = numberOrNull(value.minimum);
  const inRange = percent !== null && percent >= 0 && percent <= 100;
  const whole = (figure: number | null): figure is number => figure !== null && Number.isSafeInteger(figure) && figure >= 0;
  if (value.type === 'percent') return inRange ? { type: 'percent', percent } : null;
  if (value.type === 'fixed') return whole(amount) ? { type: 'fixed', amount } : null;
  if (value.type === 'percent_min') return inRange && whole(minimum) ? { type: 'percent_min', percent, minimum } : null;
  return null;
}

/** `audience_rule`: a JSON string in a `jsonb` column. Anything that is not a string reads as null. */
export function audienceRuleOf(value: unknown): string | null {
  return textOrNull(value);
}

/** `campaign_terms_versions.requirements`: only what is certainly there is kept. */
export function requirementsOf(value: unknown): Requirements {
  const source = isRecord(value) ? value : {};
  const hashtags = Array.isArray(source.hashtags) ? source.hashtags.filter((tag): tag is string => typeof tag === 'string' && tag !== '') : [];
  return { hashtags, disclosure: source.disclosure === true };
}

/** A row of `campaigns` as the screens use it. */
export function campaignRowOf(row: Tables['campaigns']['Row']): CampaignRow {
  return {
    ...row,
    fee_model: feeModelOf(row.fee_model),
    audience_rule: audienceRuleOf(row.audience_rule),
    completion_reason: oneOf(completionReasons, row.completion_reason),
  };
}

/** A row of the view `clipper_campaigns` as the screens use it. */
export function clipperCampaignOf(row: Views['clipper_campaigns']['Row']): ClipperCampaign {
  return { ...row, audience_rule: audienceRuleOf(row.audience_rule) };
}

/** A row of `campaign_terms_versions`, for the agency and the client. */
export function termsVersionOf(row: {
  version: number;
  body_ar: string;
  body_en: string | null;
  requirements: unknown;
  change_note: string | null;
  published_at: string;
}): TermsVersion {
  return {
    version: row.version,
    body_ar: row.body_ar,
    body_en: row.body_en,
    requirements: requirementsOf(row.requirements),
    change_note: row.change_note,
    published_at: row.published_at,
  };
}

/** A row of the view `clipper_campaign_terms`, for a clipper. */
export function clipperTermsOf(row: Views['clipper_campaign_terms']['Row']): ClipperTerms {
  return { ...termsVersionOf(row), campaign_id: row.campaign_id };
}

/** A row of `campaign_content()`. A row without an id or a known kind is not an item at all. */
export function contentItemOf(row: unknown): ContentItem | null {
  if (!isRecord(row)) return null;
  const id = textOrNull(row.id);
  const kind = oneOf(assetKinds, row.kind);
  const createdAt = textOrNull(row.created_at);
  if (id === null || kind === null || createdAt === null) return null;
  const side = oneOf(sides, row.added_by_side);
  return {
    id,
    kind,
    title: textOrNull(row.title),
    url: textOrNull(row.url),
    file_id: textOrNull(row.file_id),
    mime: textOrNull(row.mime),
    size_bytes: wholeOrNull(row.size_bytes),
    visible_to_clippers: row.visible_to_clippers === true,
    created_at: createdAt,
    added_by_name: textOrNull(row.added_by_name),
    added_by_side: side === 'system' ? null : side,
  };
}

/** A step the application has a sentence for; any other reads as `other`. */
export function timelineKindOf(value: unknown): TimelineKind {
  return oneOf(timelineKinds, value) ?? 'other';
}

/** A row of `campaign_timeline()`. A row without its moment is not a step at all. */
export function timelineEntryOf(row: unknown): TimelineEntry | null {
  if (!isRecord(row)) return null;
  const at = textOrNull(row.at);
  if (at === null) return null;
  return {
    at,
    kind: timelineKindOf(row.kind),
    from_status: oneOf(campaignStatuses, row.from_status),
    to_status: oneOf(campaignStatuses, row.to_status),
    reason: textOrNull(row.reason),
    actor_name: textOrNull(row.actor_name),
    actor_side: oneOf(sides, row.actor_side),
    on_behalf: booleanOrNull(row.on_behalf),
    subject: textOrNull(row.subject),
    content_kind: oneOf(assetKinds, row.content_kind),
    terms_version: wholeOrNull(row.terms_version),
    amount: wholeOrNull(row.amount),
    simulated: booleanOrNull(row.simulated),
  };
}

/** The sentence of a step: a draft the agency opened for the client has its own. */
export function activityKeyOf(entry: Pick<TimelineEntry, 'kind' | 'on_behalf'>): ActivityKey {
  return entry.kind === 'created' && entry.on_behalf === true ? 'created_on_behalf' : entry.kind;
}

export const activityDetails = ['both', 'subject', 'kind', 'version', 'none'] as const;
export type ActivityDetail = (typeof activityDetails)[number];

/**
 * Which details a step carries. Every sentence of `campaigns.activity` is given this as
 * `has` and words itself by it, so it stands with a name, a kind or a version number and
 * equally without them: a content item may have no title, and the client is not told the
 * name of a clipper who was removed.
 */
export function activityHas(entry: Pick<TimelineEntry, 'subject' | 'content_kind' | 'terms_version'>): ActivityDetail {
  if (entry.subject !== null) return entry.content_kind !== null ? 'both' : 'subject';
  if (entry.content_kind !== null) return 'kind';
  return entry.terms_version !== null ? 'version' : 'none';
}

function fundingDueOf(value: unknown): FundingDue | null {
  if (!isRecord(value)) return null;
  const rewards = wholeOrNull(value.rewards);
  const fee = wholeOrNull(value.fee);
  const vat = wholeOrNull(value.vat);
  const total = wholeOrNull(value.total);
  const base = oneOf(vatBases, value.vat_base);
  const rate = numberOrNull(value.vat_rate);
  if (rewards === null || fee === null || vat === null || total === null || base === null || rate === null) return null;
  return { rewards, fee, vat, total, vat_base: base, vat_rate: rate };
}

/**
 * The answer of `campaign_funding()`. Null when the answer is not the object expected —
 * which is also what the database answers to someone who may not see the funding.
 */
export function fundingOf(value: unknown): Funding | null {
  if (!isRecord(value)) return null;
  const received = wholeOrNull(value.received);
  const clientBalance = wholeOrNull(value.client_balance);
  const budgetBalance = wholeOrNull(value.budget_balance);
  const refundable = wholeOrNull(value.refundable);
  if (typeof value.funded !== 'boolean' || typeof value.simulated !== 'boolean') return null;
  if (received === null || clientBalance === null || budgetBalance === null || refundable === null) return null;
  // No terms yet means no amount due; an amount due that cannot be read is not a funding answer.
  const due = value.due === null || value.due === undefined ? null : fundingDueOf(value.due);
  if (due === null && value.due !== null && value.due !== undefined) return null;
  return {
    due,
    funded: value.funded,
    received,
    client_balance: clientBalance,
    budget_balance: budgetBalance,
    refundable,
    simulated: value.simulated,
  };
}

/** The answer of `upload_rules()`, or null without a valid session. */
export function uploadRulesOf(value: unknown): UploadRules | null {
  if (!isRecord(value) || !isRecord(value.limits_mb) || !Array.isArray(value.types)) return null;
  const video = wholeOrNull(value.limits_mb.video);
  const image = wholeOrNull(value.limits_mb.image);
  const document = wholeOrNull(value.limits_mb.document);
  const maxItems = wholeOrNull(value.max_items);
  if (video === null || image === null || document === null || maxItems === null) return null;
  return {
    types: value.types.filter((type): type is string => typeof type === 'string'),
    limits_mb: { video, image, document },
    max_items: maxItems,
  };
}

/** `clipper_applications.answers`: the accounts the applicant named, on platforms we know. */
export function applicationAnswersOf(value: unknown): ApplicationAnswers {
  const accounts = isRecord(value) && Array.isArray(value.accounts) ? value.accounts : [];
  return {
    accounts: accounts.flatMap((account) => {
      if (!isRecord(account)) return [];
      const platform = oneOf(platforms, account.platform);
      const handle = textOrNull(account.handle);
      return platform !== null && handle !== null ? [{ platform, handle }] : [];
    }),
  };
}

/** A row of `clipper_applications_list()`. A row without its id, owner or a known status is not an application. */
export function applicationOf(row: unknown): Application | null {
  if (!isRecord(row)) return null;
  const id = textOrNull(row.id);
  const userId = textOrNull(row.user_id);
  const status = oneOf(applicationStatuses, row.status);
  const createdAt = textOrNull(row.created_at);
  if (id === null || userId === null || status === null || createdAt === null) return null;
  return {
    id,
    user_id: userId,
    display_name: textOrNull(row.display_name) ?? '',
    full_name: textOrNull(row.full_name) ?? '',
    email: textOrNull(row.email) ?? '',
    country: textOrNull(row.country),
    city: textOrNull(row.city),
    bio: textOrNull(row.bio),
    answers: applicationAnswersOf(row.answers),
    sample_links: Array.isArray(row.sample_links) ? row.sample_links.filter((link): link is string => typeof link === 'string') : [],
    status,
    decision_note: textOrNull(row.decision_note),
    created_at: createdAt,
    decided_at: textOrNull(row.decided_at),
  };
}
