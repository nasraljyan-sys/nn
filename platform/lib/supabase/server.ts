import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { serverEnv } from '@/lib/env.server';
import { sessionCookieOptions } from './cookies';
import type { Database } from './database.types';

/**
 * A Supabase client that acts as the signed-in person. Everything it reads is filtered
 * by Row Level Security; everything it changes goes through a command function.
 */
export async function createClient() {
  const env = serverEnv();
  const store = await cookies();
  return createServerClient<Database>(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: sessionCookieOptions,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, { ...options, ...sessionCookieOptions });
        } catch {
          // Called while rendering a Server Component, where cookies are read-only.
          // The proxy refreshes the session on every request, so nothing is lost.
        }
      },
    },
  });
}
