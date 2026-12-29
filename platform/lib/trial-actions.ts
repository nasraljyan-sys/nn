'use server';

import { cookies } from 'next/headers';
import { getLocale } from 'next-intl/server';
import { clientAddress } from '@/lib/auth/request';
import { safeNextPath } from '@/lib/auth/safe-next';
import type { FormState } from '@/lib/errors';
import { redirect } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { sessionCookieOptions } from '@/lib/supabase/cookies';
import { countAttempt } from '@/lib/supabase/system';
import { passFor, TRIAL_COOKIE, TRIAL_DAYS } from '@/lib/trial';

/**
 * Lets a browser into the closed trial. Every attempt is counted for its address, the right ones too,
 * under a limit that leaves room for a team that shares one connection. The limit is borrowed: one of
 * its own would be a change to the database, for a door that goes away.
 */
export async function enterTrialAction(_previous: FormState, form: FormData): Promise<FormState> {
  const typed = form.get('trial_code');
  if (typeof typed !== 'string' || typed.trim() === '') return { ok: false, code: 'VALIDATION_FAILED', fields: { trial_code: 'TOO_SHORT' } };
  const attempt = await countAttempt('clip_submit_attempt', `trial|${await clientAddress()}`);
  if (!attempt.allowed) return { ok: false, code: 'RATE_LIMITED', retryAfterSeconds: attempt.retryAfterSeconds };
  const pass = passFor(typed.slice(0, 200), process.env.TRIAL_CODE);
  if (pass === null) return { ok: false, code: 'TRIAL_CODE_WRONG' };
  (await cookies()).set(TRIAL_COOKIE, pass, { ...sessionCookieOptions, maxAge: TRIAL_DAYS * 24 * 60 * 60 });
  return redirect({ href: safeNextPath(form.get('next') as string | null) ?? '/', locale: (await getLocale()) as Locale });
}
