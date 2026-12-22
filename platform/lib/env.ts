import { z } from 'zod';

/**
 * Public (browser-visible) configuration. Anything secret must never get a NEXT_PUBLIC_
 * prefix and must never be read here — see docs/specs/SECURITY-PLAN.md §3.6.
 */
const publicEnvSchema = z.object({
  NEXT_PUBLIC_APP_ENV: z.enum(['development', 'staging', 'production']).default('development'),
});

export const publicEnv = publicEnvSchema.parse({
  NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
});

export type AppEnv = (typeof publicEnv)['NEXT_PUBLIC_APP_ENV'];

/** Outside production every screen carries the "demo data" banner (CLAUDE.md rule 10). */
export const isProduction = publicEnv.NEXT_PUBLIC_APP_ENV === 'production';
