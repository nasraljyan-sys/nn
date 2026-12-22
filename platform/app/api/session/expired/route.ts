import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * Ends a session that has been idle for too long (12 hours for agency staff, 30 days for
 * everyone else) and sends the person to sign in again. Pages cannot clear cookies while
 * rendering, so the guards redirect here.
 *
 * It signs out only when the database confirms the session is idle or gone, so a link to
 * this address cannot be used to sign somebody out.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const prefix = request.nextUrl.searchParams.get('l') === 'en' ? '/en' : '';
  const supabase = await createClient();
  const { data } = await supabase.rpc('session_context');
  const context = data as { session_expired?: boolean } | null;
  if (context && !context.session_expired) {
    return NextResponse.redirect(new URL(`${prefix}/`, request.url));
  }
  await supabase.auth.signOut({ scope: 'local' });
  return NextResponse.redirect(new URL(`${prefix}/login?reason=expired`, request.url));
}
