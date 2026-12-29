import { createHmac, timingSafeEqual } from 'node:crypto';
import { normaliseDigits } from './money';

/**
 * The door of the closed trial (decision D16). Until the site opens to everybody, its pages answer
 * only somebody who gave the trial's code, which is the variable TRIAL_CODE. Their browser then keeps
 * a pass worked out from the code, so a new code shuts out everyone who came in with the old one.
 *
 * It keeps strangers and search engines out of a site that is still being tried. It protects no data:
 * who may read or do what is decided by the database, whatever happens here (SECURITY-PLAN §3.3).
 */
export const TRIAL_COOKIE = 'laqta-trial';
/** The header in which the proxy tells the door's page what was asked for. Never taken from the visitor. */
export const TRIAL_NEXT = 'x-trial-next';
/** How long a browser is let in before it is asked again. */
export const TRIAL_DAYS = 30;
/** Shorter codes are refused: somebody could try them all. */
export const TRIAL_CODE_MIN = 8;

/** Written in capitals or with Arabic digits, as a phone's keyboard may do, it is the same code. */
const plain = (code: string): string => normaliseDigits(code).trim().toLowerCase();

/**
 * `open`: no trial, everybody comes in. `asks`: with the code. `shut`: nobody comes in, because the
 * hosted test copy has no code yet, or one that is too short. It never stands open by mistake.
 */
export type Door = 'open' | 'asks' | 'shut';
export function doorOf({ code, appEnv }: { code: string | undefined; appEnv: string | undefined }): Door {
  const length = plain(code ?? '').length;
  if (length >= TRIAL_CODE_MIN) return 'asks';
  return length > 0 || appEnv === 'staging' ? 'shut' : 'open';
}

const passOf = (code: string): string => createHmac('sha256', plain(code)).update('laqta closed trial').digest('hex');

/** The pass of whoever gives this code, or null when it is not the trial's code. */
export function passFor(typed: string, code: string | undefined): string | null {
  if (doorOf({ code, appEnv: undefined }) !== 'asks') return null;
  const [given, right] = [passOf(typed), passOf(code!)];
  return timingSafeEqual(Buffer.from(given), Buffer.from(right)) ? right : null;
}

/** Whether a browser's cookie is the pass of the code in force. */
export function isPass(cookie: string | undefined, code: string | undefined): boolean {
  if (!cookie || doorOf({ code, appEnv: undefined }) !== 'asks') return false;
  const [given, right] = [Buffer.from(cookie), Buffer.from(passOf(code!))];
  return given.length === right.length && timingSafeEqual(given, right);
}
