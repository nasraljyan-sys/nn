/**
 * Session cookies are HttpOnly: no script in the page can read the tokens
 * (SECURITY-PLAN §3.1). That is possible because the browser never calls Supabase itself.
 */
export const sessionCookieOptions = {
  httpOnly: true,
  // Sent over HTTPS only, wherever the application itself is served over HTTPS.
  secure: (process.env.APP_ORIGIN ?? '').startsWith('https://'),
  sameSite: 'lax',
  path: '/',
} as const;
