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
  /** For the three refusals that list what is missing: those words, comma-separated (see `detailOf`). */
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
 * The detail of a refusal, kept only when it is a list of known words under one of the
 * three codes that carry one. Any other detail (a constraint name, a sentence) is dropped.
 */
export function detailOf(code: ErrorCode, details: string | null | undefined): string | undefined {
  if (!codesWithDetail.includes(code) || typeof details !== 'string') return undefined;
  const items = details.split(',').map((item) => item.trim());
  if (items.length === 0 || items.some((item) => !(missingWords as readonly string[]).includes(item))) return undefined;
  return items.join(',');
}

/** What an action may say about a refused command: its code and, for the three lists, the words. */
export function failureOf(error: { message?: string | null; details?: string | null } | null | undefined): { code: ErrorCode; detail?: string } {
  const code = errorCodeOf(error?.message);
  const detail = detailOf(code, error?.details);
  return detail === undefined ? { code } : { code, detail };
}
