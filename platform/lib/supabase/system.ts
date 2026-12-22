import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { serverEnv } from '@/lib/env.server';
import type { Database } from './database.types';

/**
 * The one place that uses the secret key, which bypasses Row Level Security.
 *
 * It is deliberately NOT exported as a general-purpose client. Each use is a named
 * function below, so adding one is a visible, reviewable change:
 *   - countAttempt: request limits, which must be counted before anyone is signed in.
 * Scheduled jobs and payment webhooks will be added here in their modules.
 */
function systemClient() {
  const env = serverEnv();
  return createClient<Database>(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export interface AttemptResult {
  allowed: boolean;
  retryAfterSeconds?: number;
}

export async function countAttempt(bucket: string, subject: string): Promise<AttemptResult> {
  const { data, error } = await systemClient().rpc('cmd_rate_limit', { p_bucket: bucket, p_subject: subject });
  if (error || !data) {
    // If attempts cannot be counted, they are not allowed.
    console.error('rate limit check failed', error?.message);
    return { allowed: false, retryAfterSeconds: 60 };
  }
  const result = data as { allowed: boolean; retry_after_seconds?: number };
  return { allowed: result.allowed, retryAfterSeconds: result.retry_after_seconds };
}
