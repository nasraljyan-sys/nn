/**
 * Stable error codes (API-SPECIFICATION §2.2 and the codes raised by the database
 * commands). The interface translates the code; nothing from the database is shown as-is.
 */
export const errorCodes = [
  'VALIDATION_FAILED',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'RATE_LIMITED',
  'INTERNAL',
  'INVALID_CREDENTIALS',
  'WEAK_PASSWORD',
  'SAME_PASSWORD',
  'EMAIL_NOT_CONFIRMED',
  'SIGNUP_CLOSED',
  'INVALID_CODE',
  'TRIAL_CODE_WRONG',
  'LINK_INVALID',
  'REAUTH_REQUIRED',
  'INVITE_INVALID',
  'INVITE_EMAIL_MISMATCH',
  'ALREADY_MEMBER',
  'LAST_OWNER',
  'ROLE_ORG_MISMATCH',
  'CLIPPER_CANNOT_BE_STAFF',
  'STAFF_CANNOT_BE_CLIPPER',
  // Campaigns, content, clippers and funding (Module 4).
  'INVALID_STATE',
  'REASON_REQUIRED',
  'CAMPAIGN_INCOMPLETE',
  'TERMS_INCOMPLETE',
  'CAMPAIGN_ENDED',
  'CAMPAIGN_NOT_FUNDED',
  'CAMPAIGN_NOT_STARTED',
  'CAMPAIGN_CLOSED',
  'TERMS_OUTDATED',
  'CLIPPER_NOT_APPROVED',
  'SETTLE_BLOCKED',
  'FILE_TYPE_NOT_ALLOWED',
  'FILE_TOO_LARGE',
  'COVER_TOO_LARGE',
  'TOO_MANY_FILES',
  'UPLOAD_NOT_FOUND',
  'ALREADY_DECIDED',
  'ALREADY_FUNDED',
  'FUNDING_INSUFFICIENT',
  'SIMULATION_ONLY',
  'VAT_BASE_UNSET',
  'IDEMPOTENCY_KEY_REUSED',
  'CAMPAIGN_LOCKED',
  'INVALID_TRANSITION',
  'TERMS_FROZEN',
  // Clips and social accounts (Module 5).
  'CLIP_DUPLICATE',
  'CLIP_LINK_INVALID',
  'CLIP_LINK_SHORT',
  'CLIP_LINK_UNSUPPORTED',
  'PLATFORM_NOT_IN_CAMPAIGN',
  'NOT_JOINED',
  'SUBMISSIONS_CLOSED',
  'ACCOUNT_NOT_VERIFIED',
  'ACCOUNT_MISMATCH',
  'FIX_WINDOW_CLOSED',
  'REASON_INVALID',
  'CLIENT_REVIEW_OFF',
  'ACCOUNT_TAKEN',
  'TOO_MANY_ACCOUNTS',
  'ACCOUNT_IN_USE',
  // View readings, flags and rewards (Module 6).
  'DUAL_CONTROL_REQUIRED',
  'CLIP_SUSPENDED',
  'FLAG_REQUIRED',
  'FLAGS_OPEN',
  // Appeals (Module 7).
  'APPEAL_WINDOW_CLOSED',
  'APPEAL_EXISTS',
  // Withdrawals, refunds and the ledger (Module 9).
  'PAYOUTS_FROZEN',
  'PAYOUTS_UNAVAILABLE',
  'PAYOUT_BLOCKED',
  'PAYOUT_METHOD_UNVERIFIED',
  'PAYOUT_METHOD_WAITING',
  'WITHDRAWAL_OPEN',
  'WITHDRAWAL_BELOW_MINIMUM',
  'BALANCE_INSUFFICIENT',
  'REFUND_OPEN',
  'NOTHING_DUE',
  // The agency's administration (Module 8).
  'SETTING_LOCKED',
  // Erasing an account (Module 12).
  'ERASURE_BLOCKED',
] as const;
export type ErrorCode = (typeof errorCodes)[number];

/** Maps whatever a database command raised to a known code. Unknown text becomes INTERNAL. */
export function errorCodeOf(message: string | null | undefined): ErrorCode {
  const code = (message ?? '').trim().split(/\s/)[0] ?? '';
  return (errorCodes as readonly string[]).includes(code) ? (code as ErrorCode) : 'INTERNAL';
}

export interface ActionFailure {
  ok: false;
  code: ErrorCode;
  /** Field name → problem code (TOO_SHORT, INVALID, ...). */
  fields?: Record<string, string>;
  retryAfterSeconds?: number;
  /** What the person typed, so the form is not emptied by an error. Never contains a password. */
  values?: Record<string, string>;
  /** What is missing, comma-separated, or the one word that chooses a more exact sentence (see `detailOf`). */
  detail?: string;
}
export type ActionResult<T = undefined> = ({ ok: true } & (T extends undefined ? { data?: undefined } : { data: T })) | ActionFailure;
export type FormState<T = undefined> = ActionResult<T> | null;

/**
 * The only words of a database refusal that reach the interface: what a campaign still
 * lacks before it can be sent for review, approved or settled. Each has a text of its own
 * (`campaigns.missing.<word>`); the database's sentence is never shown.
 */
export const missingWords = [
  'objective',
  'requested_budget',
  'raw_content',
  'commercial_terms',
  'instructions',
  'clips_in_review',
  'open_appeals',
  'reserved_balance',
  'earning_window',
  'readings_waiting',
  'suspended_clips',
] as const;
export type MissingWord = (typeof missingWords)[number];

const codesWithDetail: readonly ErrorCode[] = ['CAMPAIGN_INCOMPLETE', 'TERMS_INCOMPLETE', 'SETTLE_BLOCKED'];

/** The known words in a comma-separated list, in its order. Anything else is dropped. */
export function missingWordsOf(detail: string | null | undefined): MissingWord[] {
  return (detail ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter((item): item is MissingWord => (missingWords as readonly string[]).includes(item));
}

/**
 * Codes whose detail is one word that says which case it was. Each case has a sentence of
 * its own, `errors.<CODE>_<detail>`; without a known word the code's general sentence stands.
 */
export const detailChoices: Partial<Record<ErrorCode, readonly string[]>> = {
  CLIP_DUPLICATE: ['own'],
  SUBMISSIONS_CLOSED: ['paused', 'ended', 'closed'],
  ACCOUNT_MISMATCH: ['platform', 'handle'],
  ACCOUNT_TAKEN: ['own'],
  INVALID_STATE: ['not_suspended', 'kind', 'active'],
  PAYOUT_BLOCKED: ['flag', 'clipper', 'suspended_clip'],
};

const isChoice = (code: ErrorCode, detail: string): boolean => detailChoices[code]?.includes(detail) === true;

/** The key in the `errors` texts of a refusal's sentence. `RATE_LIMITED` also needs its minutes. */
export function sentenceKeyOf({ code, detail }: { code: ErrorCode; detail?: string }): string {
  return detail !== undefined && isChoice(code, detail) ? `${code}_${detail}` : code;
}

/**
 * The detail of a refusal, kept only when it is one of its code's choices, or a list of
 * known words under one of the three codes that carry one. Any other detail (a constraint
 * name, a sentence) is dropped.
 */
export function detailOf(code: ErrorCode, details: string | null | undefined): string | undefined {
  if (typeof details !== 'string') return undefined;
  if (isChoice(code, details)) return details;
  if (!codesWithDetail.includes(code)) return undefined;
  const items = details.split(',').map((item) => item.trim());
  if (items.length === 0 || items.some((item) => !(missingWords as readonly string[]).includes(item))) return undefined;
  return items.join(',');
}

/** Seconds to wait, as the database writes them: a whole number, at most a day. */
function secondsOf(details: string | null | undefined): number | undefined {
  const seconds = /^[1-9]\d{0,4}$/.test(details ?? '') ? Number(details) : 0;
  return seconds >= 1 && seconds <= 86_400 ? seconds : undefined;
}

/** The fields only the database can judge, and names when it refuses them: whether a pasted address is a profile, whether a reading's moment fits its clip. */
const judgedFields: readonly string[] = ['platform', 'handle', 'views', 'captured_at', 'body', 'value', 'manager', 'code', 'label_ar', 'label_en', 'holder_name', 'reference', 'kind', 'category', 'subject', 'words', 'member', 'heading_ar', 'text_ar', 'sort', 'subject_ar', 'subject_en', 'body_ar', 'body_en'];

/** The part of a refusal that comes from the command itself. */
export type Refusal = Pick<ActionFailure, 'code' | 'detail' | 'retryAfterSeconds' | 'fields'>;

/**
 * What an action may say about a refused command: its code and, where the detail is known,
 * the words, the seconds to wait or the field that is wrong. Never the database's text.
 */
export function failureOf(error: { message?: string | null; details?: string | null } | null | undefined): Refusal {
  const code = errorCodeOf(error?.message);
  if (code === 'RATE_LIMITED') {
    const retryAfterSeconds = secondsOf(error?.details);
    return retryAfterSeconds === undefined ? { code } : { code, retryAfterSeconds };
  }
  if (code === 'VALIDATION_FAILED' && judgedFields.includes(error?.details ?? '')) return { code, fields: { [error?.details ?? '']: 'INVALID' } };
  const detail = detailOf(code, error?.details);
  return detail === undefined ? { code } : { code, detail };
}
