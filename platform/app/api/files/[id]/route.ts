import { NextResponse, type NextRequest } from 'next/server';
import { openFile } from '@/lib/campaigns/uploads';
import { createClient } from '@/lib/supabase/server';

/**
 * Opens a stored file: `/api/files/<id>`. The database decides whether this person may have
 * it and records that they opened it; the answer is a redirect to an address in private
 * storage that is good for one minute. The bytes never pass through this server.
 *
 * Linked with a plain anchor, never with `Link`: a prefetch would count as opening the file.
 */
const headers = { 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' };

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  const { id } = await params;
  const opened = await openFile(await createClient(), id);
  if (opened.ok) return NextResponse.redirect(opened.data.url, { status: 303, headers });
  if (opened.code === 'UNAUTHENTICATED') {
    // One of two fixed pages. Where to go next is not taken from the request.
    const login = request.nextUrl.searchParams.get('l') === 'en' ? '/en/login' : '/login';
    return NextResponse.redirect(new URL(login, request.url), { status: 303, headers });
  }
  // The same answer for a file that does not exist and one that is somebody else's.
  return new NextResponse(null, { status: 404, headers });
}
