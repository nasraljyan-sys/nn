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
}
export type ActionResult<T = undefined> = ({ ok: true } & (T extends undefined ? { data?: undefined } : { data: T })) | ActionFailure;
export type FormState<T = undefined> = ActionResult<T> | null;
