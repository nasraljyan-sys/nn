import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { runPeriodicWork } from '@/lib/campaigns/upkeep';
import { serverEnv } from '@/lib/env.server';

/**
 * The periodic work, for the host's scheduler (API-SPECIFICATION §5). The schedule is in vercel.json.
 *
 * Only whoever holds `CRON_SECRET` may start it; to everybody else there is nothing here. It takes no
 * instruction from the request, so the worst a stolen secret could do is have the work done early.
 */
export const maxDuration = 120;

const digest = (text: string) => createHash('sha256').update(text).digest();

async function work(request: NextRequest): Promise<NextResponse> {
  const headers = { 'cache-control': 'no-store' };
  const secret = serverEnv().CRON_SECRET;
  const shown = request.headers.get('authorization') ?? '';
  // Both sides have the same length once digested, so the comparison says nothing about the secret.
  if (!secret || !timingSafeEqual(digest(shown), digest(`Bearer ${secret}`))) return new NextResponse(null, { status: 404, headers });
  const failed = await runPeriodicWork();
  return NextResponse.json({ ok: failed.length === 0, failed }, { status: failed.length === 0 ? 200 : 500, headers });
}

// The host's scheduler asks with GET; another one may be set to POST.
export { work as GET, work as POST };
