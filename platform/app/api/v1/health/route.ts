import { NextResponse } from 'next/server';
import { databaseAnswers } from '@/lib/site/open-campaigns';

/**
 * Whether the site works, for whoever watches it from outside: 200 when the database answers too, 503
 * when it does not. It says no more than that, to anybody: the reason is in the server's log.
 */
export const dynamic = 'force-dynamic';

export async function GET(): Promise<NextResponse> {
  const ok = await databaseAnswers();
  return NextResponse.json({ ok }, { status: ok ? 200 : 503, headers: { 'cache-control': 'no-store' } });
}
